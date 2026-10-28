# SkillOS — Backend Architecture & Complete Build Specification
## Reference Blueprint derived from `D:\cc` (CodePlatform / TechLearns Core)

> **Document Version:** 2.0.0-PROD  
> **Target Framework:** .NET 10 Web API (FastEndpoints + MediatR CQRS)  
> **Persistence Layer:** Entity Framework Core 10 + PostgreSQL 16+ (Npgsql with `snake_case`)  
> **Caching & Telemetry:** Redis 7.2+ & ASP.NET Core SignalR  
> **Execution Engine:** Judgebox (Ephemeral Docker Sandbox Containers)  
> **Reference Origin:** `D:\cc` (NestJS / Prisma Reference System)

---

## 1. Executive Translation: From `D:\cc` to Modern .NET 10 Clean Architecture

In `D:\cc`, the platform was architected in NestJS with Prisma and BullMQ. In **SkillOS**, we are implementing this system using **.NET 10 Clean Architecture** with **FastEndpoints (REPR)**, which provides 3–5x higher throughput, compile-time type safety, and zero reflection overhead.

```
┌──────────────────────────────────────────────────────────────────────────────────┐
│                          D:\cc (NestJS Reference)                                │
│   Controllers ──► Services ──► Prisma ORM ──► PostgreSQL + BullMQ / Redis        │
└─────────────────────────────────────────┬────────────────────────────────────────┘
                                          │ Architectural Translation
                                          ▼
┌──────────────────────────────────────────────────────────────────────────────────┐
│                    SkillOS .NET 10 Clean Architecture                            │
│  ┌────────────────────────────────────────────────────────────────────────────┐  │
│  │ SkillOS.Api         : FastEndpoints (REPR Slices), SignalR Hubs, Swagger   │  │
│  ├────────────────────────────────────────────────────────────────────────────┤  │
│  │ SkillOS.Services    : MediatR Commands/Queries, Cryptography, Telemetry    │  │
│  ├────────────────────────────────────────────────────────────────────────────┤  │
│  │ SkillOS.Persistance : EF Core 10 (Npgsql), snake_case Naming, Repositories │  │
│  ├────────────────────────────────────────────────────────────────────────────┤  │
│  │ SkillOS.Domain      : Pure Entities, Enums, Domain Events (Zero Deps)      │  │
│  └────────────────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Complete Module-by-Module Backend Inventory

Based on an exhaustive audit of `D:\cc/server/src` and `schema.prisma`, here is every single subsystem we have to build in the SkillOS backend:

```
SkillOS Backend Subsystems
├── 1. Auth & Identity Management (Already partially in SkillOS)
├── 2. SkillOS™ Corporate Workspace & Credentials Engine (D:\cc/server/src/skillos)
├── 3. Competitive Programming Arena & Problem Bank (D:\cc/server/src/problems)
├── 4. Judgebox Code Execution Sandbox (D:\cc/judgebox & submissions)
├── 5. Agile Sprint & Corporate Jira Simulation (D:\cc/server/src/simulations)
├── 6. Verified Skill Passport™ & Employer Discovery Engine
├── 7. Academic Cohort & Institutional Governance (D:\cc/server/src/institutions & batches)
├── 8. Contests & Real-Time Arena Leaderboard (D:\cc/server/src/contests)
└── 9. AI Coding Coach & Automated PR Critique (D:\cc/server/src/ai-coach)
```

---

## 3. Detailed Specifications per Subsystem

### Module 1: SkillOS™ Corporate Workspace & Credentials Engine
*Reference: `D:\cc/server/src/skillos` & `TECHLEARNS_SKILLOS_WORKSPACE_SPEC.md`*

This is the platform’s core differentiator: onboarding learners as **Software Engineering Associates** with automated corporate credentials.

#### What We Have to Build:
1. **Corporate ID Number Generator**:
   * Algorithmic generation format: `TL-[YEAR]-[TRACK]-[RANDOM_4_DIGITS]` (e.g., `TL-2026-DEV-8492`).
2. **Corporate Email Alias Provisioning**:
   * Generates virtual internal alias `firstname.lastname@techlearns.corp`.
   * Forwards automated system notifications to the student's personal verified email.
3. **Simulated GitHub Enterprise Environment**:
   * Webhook ingestion (`POST /api/v1/skillos/webhook/github`) tracking PR merges, code reviews, and commit velocity.
4. **Simulated Jira Sprint Board Integration**:
   * Webhook ingestion (`POST /api/v1/skillos/webhook/jira`) tracking story points burned and sprint velocity.
5. **Digital Identity Card & QR Code Generator**:
   * Generates digital vector SVG employee badge with HMAC-SHA256 tamper-evident verification seal.

#### Endpoints to Implement (`SkillOS.Api/Features/SkillOs/`):
* `GET  /api/v1/skillos/workspace` &rarr; Retrieves active corporate credentials, tools, and dock telemetry.
* `POST /api/v1/skillos/provision` &rarr; Auto-provisions corporate ID, GitHub repository, and Jira sprint tickets.
* `POST /api/v1/skillos/telemetry` &rarr; Updates student code quality score and sprint story points.
* `POST /api/v1/skillos/webhook/github` &rarr; Ingests GitHub PR merge events to award Skill Passport points.
* `POST /api/v1/skillos/webhook/jira` &rarr; Ingests Jira ticket transitions.

#### Entities (`SkillOS.Domain/SkillOs/`):
* `SkillOsWorkspace`: `Id`, `UserId`, `CorporateId`, `CorporateEmail`, `ForwardingEmail`, `OrganizationName`, `JobTitle`, `Status`, `QrSignature`, `ValidUntil`.
* `WorkspaceTelemetry`: `WorkspaceId`, `PrsMergedCount`, `StoryPointsBurned`, `CodeQualityScore`, `ConsecutiveStreakDays`.

---

### Module 2: Competitive Programming Arena & Problem Bank
*Reference: `D:\cc/server/src/problems` & `SkillOS_Assessment_Questions.csv`*

A CodeChef & LeetCode-style problem management and evaluation engine.

#### What We Have to Build:
1. **Problem Bank & Taxonomy Catalog**:
   * Problems categorized by Difficulty (`Easy`, `Medium`, `Hard`) and Tags (`Arrays`, `Two Pointers`, `Dynamic Programming`, `Graphs`, `Trees`, `System Design`).
   * Rich markdown problem descriptions and constraints (`timeLimitMs`, `memoryLimitMb`).
2. **Multi-Language Code Starter Templates**:
   * Pre-configured scaffolding for **TypeScript**, **C#**, **Python 3**, **C++20**, and **Java 21**.
3. **Problem of the Day (POTD) Scheduler**:
   * Automated midnight cron scheduling of the Daily Challenge.
   * Bonus points and streak maintenance engine.
4. **Test Case Repository**:
   * Public sample test cases (rendered in description) vs. hidden strict evaluation test cases.

#### Endpoints to Implement (`SkillOS.Api/Features/Problems/`):
* `GET  /api/v1/problems` &rarr; Paginated catalog with tag, difficulty, search, and solved status filters.
* `GET  /api/v1/problems/{slug}` &rarr; Problem details, constraints, sample test cases, and starter templates.
* `GET  /api/v1/problems/potd` &rarr; Today's Problem of the Day challenge and streak status.
* `POST /api/v1/problems` *(Admin/Faculty)* &rarr; Author new problem with markdown and test suite.
* `POST /api/v1/problems/potd/schedule` *(Admin)* &rarr; Schedule calendar dates for daily challenges.

#### Entities (`SkillOS.Domain/Problems/`):
* `Problem`: `Id`, `Slug`, `Title`, `Difficulty`, `DescriptionMarkdown`, `ConstraintsMarkdown`, `TimeLimitMs`, `MemoryLimitMb`, `Tags`, `AcceptanceRate`, `TotalSubmissions`, `AcceptedSubmissions`.
* `StarterCodeTemplate`: `ProblemId`, `LanguageId`, `StarterCode`, `SolutionWrapper`.
* `TestCase`: `ProblemId`, `InputData`, `ExpectedOutput`, `IsSample`, `IsHidden`, `Weight`.

---

### Module 3: Judgebox Code Execution Sandbox Engine
*Reference: `D:\cc/judgebox` & `D:\cc/server/src/submissions`*

The secure, isolated code execution engine that compiles and tests student code inside ephemeral Docker sandbox containers.

#### What We Have to Build:
1. **Asynchronous Execution Queue**:
   * Background queue worker processing submissions without blocking HTTP API threads.
2. **Docker Sandbox Execution Manager**:
   * Container isolation with strict security controls:
     * CPU hard limit: `2.0 seconds`
     * Memory ceiling: `256 MB`
     * Network: `unshare` (zero internet access / network isolation)
     * Syscall filter: Seccomp whitelist preventing unauthorized system calls.
3. **Multi-Test Evaluation Pipeline**:
   * Evaluates return values against hidden test cases.
   * Produces detailed verdicts: `Accepted`, `Wrong_Answer`, `Time_Limit_Exceeded`, `Memory_Limit_Exceeded`, `Compilation_Error`, `Runtime_Error`.
4. **Real-Time SignalR Hub (`/hubs/judgebox`)**:
   * Streams execution status directly to the browser UI without client polling.

#### Endpoints & Hubs to Implement (`SkillOS.Api/Features/Judgebox/`):
* `POST /api/v1/judgebox/submissions` &rarr; Submit solution for asynchronous grading (`202 Accepted`).
* `GET  /api/v1/judgebox/submissions/{id}` &rarr; Fetch execution results, runtime percentiles, and memory metrics.
* `POST /api/v1/judgebox/run-custom` &rarr; Execute custom input in real-time.
* `SignalR Hub: /hubs/judgebox` &rarr; Emits `OnStateChange`, `OnTestCaseEvaluated`, `OnSubmissionComplete`.

#### Entities (`SkillOS.Domain/Submissions/`):
* `Submission`: `Id`, `UserId`, `ProblemId`, `LanguageId`, `SourceCode`, `Verdict`, `RuntimeMs`, `MemoryKb`, `CompileOutput`, `PassedTestCases`, `TotalTestCases`.
* `SubmissionTestResult`: `SubmissionId`, `TestCaseId`, `Verdict`, `RuntimeMs`, `MemoryKb`, `ActualOutput`, `ErrorMessage`.

---

### Module 4: Agile Sprint & Corporate Jira Simulation
*Reference: `D:\cc/server/src/simulations`*

Simulates a modern tech company's sprint workflow inside the education portal.

#### What We Have to Build:
1. **Interactive Sprint Kanban Engine**:
   * Active sprints with start/end dates, sprint goals, and burndown telemetry.
2. **Ticket Progression DAG**:
   * Tickets move through strictly governed states: `Backlog` &rarr; `Todo` &rarr; `In Progress` &rarr; `In Review` &rarr; `Done`.
3. **Pull Request Linking**:
   * Moving a ticket to `In Review` requires attaching a valid GitHub pull request URL.

#### Endpoints to Implement (`SkillOS.Api/Features/Sprints/`):
* `GET   /api/v1/sprints/active` &rarr; Returns current sprint Kanban board columns and tickets.
* `GET   /api/v1/sprints/tickets/{id}` &rarr; Ticket details, acceptance criteria, and linked PRs.
* `PATCH /api/v1/sprints/tickets/{id}/transition` &rarr; Progress ticket status along the agile lifecycle.

---

### Module 5: Verified Skill Passport™ & Employer Discovery
*Reference: `D:\cc/server/src/users` & `TECHLEARNS_SKILLOS_WORKSPACE_SPEC.md`*

A cryptographic proof-of-work portfolio showcasing verified student engineering capabilities.

#### What We Have to Build:
1. **Calibrated Skill Percentiles**:
   * Bayesian rating system computing skill percentiles per topic (e.g., 96th percentile in Algorithms, 92nd percentile in Clean Architecture).
2. **Cryptographic Verification Root**:
   * HMAC-SHA256 digital signature embedded in passport QR codes to prevent tampering.
3. **Employer Talent Search**:
   * Multi-dimensional filtering for tech recruiters (filter by percentile, tech stack, college, tickets solved).

#### Endpoints to Implement (`SkillOS.Api/Features/Passports/`):
* `GET  /api/v1/passports/{handle}` &rarr; Public, tamper-evident verified skill passport.
* `POST /api/v1/passports/verify` &rarr; Cryptographically validates QR verification signature.
* `POST /api/v1/employers/candidates/search` *(Employer only)* &rarr; Advanced candidate search.

---

### Module 6: Academic Cohorts & Institutional Governance
*Reference: `D:\cc/server/src/institutions` & `D:\cc/server/src/batches`*

Campus-level administration for colleges, universities, and enterprise corporate partners.

#### What We Have to Build:
1. **Campus Onboarding & Domain Isolation**:
   * Whitelisted academic email domains (`@mit.edu`, `@nit.ac.in`).
2. **Cohort / Batch Management**:
   * Batch creation (e.g. *"Batch 2026 - Computer Science & Engineering"*), start/graduation dates.
3. **Student Roster Ingestion**:
   * Bulk CSV student onboarding and automatic invitation dispatch.
4. **Faculty & Trainer Allocation**:
   * Assigning mentors and instructors to specific cohorts.
5. **Institutional Analytics Engine**:
   * Class velocity, solve-rate heatmaps, and at-risk student detection.

#### Endpoints to Implement (`SkillOS.Api/Features/Institutions/`):
* `GET  /api/v1/institutions` &rarr; List managed campuses.
* `POST /api/v1/institutions` &rarr; Provision campus.
* `GET  /api/v1/cohorts/{id}/analytics` &rarr; Real-time student performance analytics.
* `POST /api/v1/cohorts/{id}/students/bulk-upload` &rarr; Bulk CSV student roster ingestion.

---

### Module 7: Live Competitive Contests & Leaderboards
*Reference: `D:\cc/server/src/contests`*

CodeChef-style competitive coding contests with real-time scoring.

#### What We Have to Build:
1. **Contest Lifecycle Management**:
   * States: `Upcoming`, `Ongoing`, `Completed`, `Cancelled`.
   * Strict start/end timestamps and registration windows.
2. **Real-Time Leaderboard via Redis**:
   * Redis Sorted Sets (`ZADD` / `ZREVRANGE`) ensuring sub-millisecond leaderboard calculation for thousands of concurrent participants.
3. **ICPC Penalty Scoring System**:
   * Score = Problems solved + submission time penalties for wrong attempts.

---

## 4. Phased Implementation Roadmap

Here is the recommended, risk-free sequence for building these modules into your backend:

| Phase | Subsystem | Key Milestone / Deliverable | Status |
|---|---|---|---|
| **Phase 1** | **SkillOS Corporate Workspace & Credentials** | `SkillOsWorkspace` entity, ID generation (`TL-2026-DEV-XXXX`), Command Dock endpoint | **NEXT UP** |
| **Phase 2** | **Competitive Problem Bank** | Problem catalog, markdown viewer, starter code templates, test cases | Queued |
| **Phase 3** | **Judgebox Code Execution Sandbox** | Docker runner, test case runner, SignalR execution streaming | Queued |
| **Phase 4** | **Corporate Agile Sprint & Jira** | Simulated Kanban board, ticket state transitions, GitHub PR linking | Queued |
| **Phase 5** | **Verified Skill Passport™** | Public verified profile, calibrated percentiles, employer talent query | Queued |
| **Phase 6** | **Academic Cohorts & Institutions** | Campus provisioning, batch management, CSV bulk roster ingestion | Queued |
| **Phase 7** | **Contests & Real-Time Leaderboard** | Timed contest scheduler, Redis Sorted Set live leaderboard | Queued |
| **Phase 8** | **AI Coding Coach & PR Critique** | Automated PR review comments, code smell detection | Queued |

---

## 5. Ready to Begin Phase 1

Now that the complete roadmap is documented from `D:\cc`, we can immediately start **Phase 1: SkillOS Corporate Workspace & Credentials Engine**:

1. Create `SkillOsWorkspace.cs` in `SkillOS.Domain`.
2. Add EF Core configuration in `SkillOS.Persistance` with PostgreSQL `snake_case`.
3. Create migration `AddSkillOsWorkspace`.
4. Build `GetWorkspaceProfileEndpoint` and `GetCommandDockEndpoint` in `SkillOS.Api`.
