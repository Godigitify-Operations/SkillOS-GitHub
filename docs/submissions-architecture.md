# Submission review architecture

## Decision

Coursework submissions and contest submissions keep separate write models and persistence. Their rules differ: coursework has learner attempts, counted attempts, review history, feedback, and review-version checks; contests have judged code runs, test-case results, contest scoring rules, and participant standings. Combining those records into one write aggregate would blur these invariants and make grading changes risky.

The institute review experience is a shared application surface over source-specific modules. Every review reference carries an explicit source discriminator (`LearnerWork` or `Contest`) with the source-local ID. Source selection must never depend on trying one table and falling back to another.

## Boundaries

### Source modules

Each source owns its lifecycle and implements the same review capabilities:

- Build a list projection for the common queue.
- Return source-specific detail and downloads.
- Validate and persist a grade with source-specific concurrency rules.
- Update source-owned derived data in the same transaction as a grade.
- Enforce the source's authorization scope.

`LearnerWork` owns labs and assignments. `Contest` owns judge submissions. A source may reject a capability it does not support; for example, contest submissions do not have learner file attempts.

### Shared review contract

The API and UI use a stable envelope with `source`, `submissionId`, common student/work-item fields, status, score, and timestamps. Detail and grade requests include the same source. Review history, feedback, file downloads, and test results remain source-specific extensions in detail. Queue selection, checked-row state, and cache keys use the composite identity `(source, submissionId)`.

### Queue read model

The queue is a read model, not a shared write aggregate. The first implementation may use two source queries with a bounded merge. The target is a database view (or equivalent composable read model) that unions normalized learner-work and contest rows with a composite `(source, submission_id)` key. Filtering, sorting, counting, and paging then happen in SQL over one relation. Source-specific access predicates must be applied before any rows are returned. The view is read-only and does not own grading state.

Do not load every matching submission into application memory to page it. Add indexes for source, tenant, status, and submitted time based on real filter patterns. Keep the read model rebuildable from the two source tables.

### Authorization

Resolve the actor's institute scope once per request. Each source applies that scope using its own relationships (mentor cohort/semester for coursework; university and contest assignment rules for contests). Apply authorization before filters, counts, and details. Filter-option endpoints must use the same scope service as the rows they help filter.

### Grading and concurrency

Grading routes by explicit source to a source-owned command handler. Do not put both mutation algorithms in one handler with fallback logic. Each command validates its source's version token and writes all source-owned consequences atomically. Coursework keeps its counted-attempt invariant and review history. Contest grading needs a persisted monotonically increasing review version; a timestamp-derived token is only a temporary compatibility measure. Contest score changes and participant standings refresh run in one transaction, serialized per participant.

Judge execution itself stays outside the database transaction. After a result returns, transition the submission from `Pending` conditionally and update its test results and participant standings in one transaction. A duplicate worker must not replace a result already applied by another evaluator. If standings persistence fails, the verdict transition must roll back so the judge job can retry.

Finishing a contest attempt must persist the final browser draft snapshot before producing submissions, and must only mark the participant complete after all generated submissions are saved. A retry must be able to resume without dropping the final drafts.

## Module layout

```text
Features/InstituteSubmissions/
  Contracts/          shared source-aware API contracts
  Access/             actor scope and source-specific authorization
  Queue/              filters, unified read model, paging, summaries
  Sources/
    LearnerWork/      list projection, detail, grading, downloads
    Contest/          list projection, detail, grading, judge results
```

Keep endpoints thin. They validate transport input and dispatch to application handlers. Do not put EF queries, source selection, or score mutation in endpoints or UI components.

## Migration sequence

1. Add source identity to row, detail, grade, download, and next-submission contracts; use composite client keys and cache keys. Retain a temporary default source only for existing learner-work clients.
2. Extract common actor-scope resolution and make both source modules consume it. Keep source-specific predicates inside their module.
3. Split queue, summary, detail, grading, and download code into source modules. Replace table fallback with explicit source dispatch and return a validation error for unknown sources.
4. Add a contest review-version column and use conditional updates. Keep participant score recalculation transactional and serialized.
5. Add a normalized SQL read view and move queue filters/counts/order/page into SQL. Compare view results against source tables during rollout, then remove the bounded application merge.
6. Manually verify all module boundaries against the running app (source identity collisions, tenant isolation, mentor scope, page boundaries across sources, status semantics, concurrent grading, standings consistency, hidden test data, and source-specific unsupported operations).

## Current state

The review contracts now carry `Source` for list rows, detail, grading, downloads, and next-submission results. The UI uses `(source, submissionId)` for selection, bulk-selection, and detail cache keys. Contest grade mutation is isolated in `Sources/Contest/ContestSubmissionReviewSource.cs`; unknown sources are rejected. Queue and detail reads are still partially combined in `InstituteSubmissionQueries.cs`, and learner-work grading remains in the common command handler. The remaining module extraction and SQL read model are the next architectural steps.
