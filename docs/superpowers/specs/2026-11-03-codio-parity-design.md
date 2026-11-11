# SkillOS — Codio Parity Master Plan

> **Status:** design, awaiting approval. Nothing here is built.
> **Date:** 3 November 2026.
> **Sources:** all 287 pages of the Codio instructor docs (`docs.codio.com`, read via its sitemap on
> 2026-11-03, changelog through October 2026); the Techlearns developer specification
> (`docs/skill-os-visual-map/dist/specification.pdf`, v1.0, 23 Oct 2026 — cited below as *Spec §n*);
> the Code Studio proposal (`docs/code-studio/README.md`); this repository's `CLAUDE.md`.
> Codio page references are written as `codio:<path>` (e.g. `codio:instructors/teaching/plagiarism`).

---

## 1. Intent

The product owner's direction: **build everything Codio does.** Codio is the closest existing
product to the SkillOS campus side — courses, labs, auto-graded and AI-assisted assessment, grading,
integrity tooling, collaboration and LMS integration in one place. This document lists every Codio
capability, says what SkillOS builds for each, and orders the work into phases.

Each feature is described with enough detail to plan and estimate from: what Codio does, what we
build, the data it needs, and the phase it lands in. Per-feature task breakdowns come next, in
implementation plans written phase by phase.

## 2. Goals, non-goals, anti-goals

**Goals**
- Every Codio capability has a SkillOS counterpart, a deliberate adaptation, or a recorded reason for
  leaving it out (§8).
- The SkillOS spec stays authoritative: where Codio and the spec disagree, the spec wins and the
  feature is adapted (§4).
- Everything built feeds the evidence → Skill Passport chain (Spec §12–14). Codio stops at the grade;
  SkillOS does not.

**Non-goals for this document**
- SkillOS features Codio does not have (Skill Passport, credentials, competitions, recruiter portal,
  corporate simulation, syllabus mapping). They stay governed by the spec and are referenced, not
  re-specified, here (§9).
- Copying Codio's content, wording, question banks or visual design (Spec §4.1 forbids it). We build
  equivalent *capabilities*.

**Anti-goals — outcomes that would be a failure even if every feature shipped**
- AI or integrity heuristics deciding a student's grade or credential on their own (Spec §9 F09, S10).
- A team's single grade standing in as every member's individual skill evidence (Spec S11).
- Student code executing anywhere near the API process, database or signing keys (Spec §20.1).
- One campus seeing another campus's students, work or reports (Spec A01).

## 3. How Codio is organised (the mental model to copy)

| Codio concept | What it is | SkillOS name |
|---|---|---|
| Organization | Institution account; owners, members, billing, integrations, org libraries | **Organization** (kind = Campus, Techlearns programme; Company later) |
| Owner / Teacher / Read-only teacher / TA / Student / Test student | Org- and course-level roles | Org role + course role (§5.1) |
| Course | Students + teachers + modules; archive date, time zone, LMS link | **Course** |
| Module | Ordered container of assignments | **Module** |
| Project ("box") | A persistent Ubuntu server with sudo, a workspace folder, optional Guide | **Workspace** (on the Code Studio execution levels, §6.2) |
| Assignment | A project published into a course; working copy vs published version | **Assignment** + **AssignmentVersion** |
| Stack | Versioned snapshot of the box's software outside the workspace | **Environment template** (image digest, packages, resource class) |
| Starter Pack | Stack + code + guide, shareable/certified | **Lab template** (Spec S07) |
| Guide | Paged instructional content that also drives the IDE layout | **Guide** |
| Assessment | A gradable item embedded in a Guide page | **Assessment** (+ **AssessmentVersion**) |
| Assessment library | Org-wide or Codio-global question bank | **Question bank** (org / Techlearns global) |
| Pair-programming group | 2–5 students sharing one workspace, driver/navigator | **Assignment group** (+ SkillOS team projects, Spec S11) |
| Virtual Coach / custom assistants | AI help panel + org-written JS extensions | **AI coach** + **assistant extensions** |

## 4. Rules from the spec that change how Codio features are built

These are applied throughout §7. Each row says what changes compared with Codio.

| # | Spec rule | Codio behaviour | SkillOS adaptation |
|---|---|---|---|
| R-1 | Subjective final grades require an authorised human decision (§9 F09) | *LLM Rubric Autograde* releases AI grades straight to students | LLM autograde is allowed only for **ungraded/practice** items. On graded items it produces a *preliminary* result shown as "AI feedback — awaiting review" until a grader approves |
| R-2 | Integrity signals are investigation inputs, never automatic failure (S10) | Behavior Insights flags "potential plagiarism"; *Ignore* is irreversible | Same metrics, labelled "review signals". Dismissal records reviewer + reason; decisions go through an integrity review with notice and appeal; never shown in Passport |
| R-3 | Approved versions are frozen; changes create a new version (S08, F02) | Re-publishing a started assignment may add files but not change existing ones; reset wipes student work | Publish creates an immutable **AssignmentVersion**. Students keep the version they started; teachers may *offer* a migration; completed attempts stay tied to their version |
| R-4 | A teacher cannot replace a student's submitted artifact (F04) | Teacher edits in a student project are saved into the student's work | Teachers edit only a **scratch copy** (Codio's "Writeable copy" becomes the only mode). Feedback goes through comments and revision requests |
| R-5 | Team artifact ≠ individual capability; contribution needs each member's own statement (S11) | Group grade applied to whole group or one student | Group grade is allowed, but evidence for each member needs their contribution statement + reviewed explanation before it can feed a skill claim |
| R-6 | Hidden tests, answer keys and private instructions never reach learner UI, API, logs or AI context (A04) | Secure folder `.guides/secure`, which a student with a terminal can partly bypass | Hidden tests and solutions live **server-side only** and are injected into the grading run, never into the student's workspace |
| R-7 | Regrades keep the original result, reason, old/new value, reviewer and time (S09) | Override replaces the grade | Every change is a **GradeRevision**; a release emits `assessment.result.released` (Spec §19.1) |
| R-8 | AI mode per activity: unrestricted / hints only / disabled, published before the attempt and stored with the result (S05) | Coach assistants toggled per assignment | Coach toggles + an explicit **AI policy** on every assignment and assessment, stamped on each attempt |
| R-9 | Permissions are checked server-side for every resource and export (§3.2) | Org/course roles | Global `[SkillOSAccess]` menu permission **plus** a resource-scope check (§5.1) |
| R-10 | No ERP-style tenant filter (CLAUDE.md; product decision 2026-10-24) | Organization-scoped data | Courses carry an `OrganizationId` like any foreign key; scope is enforced by membership checks in handlers, not by a global query filter |

## 5. Platform foundations every feature depends on

### 5.1 Organizations, membership and scope

- **Organization** — `Id, Name, Kind (Campus|Programme|Company), Slug, Status (Trial|Active|Suspended), TimeZone, Settings (owned type), CreatedAt`.
- **OrganizationMember** — `OrganizationId, UserId, Role (Owner|Teacher|ReadOnlyTeacher|Student), Status, ValidFrom, ValidTo`. A person can belong to several organizations (Spec §1.1); the active one is chosen with an organization switcher (Spec §3.2).
- **CourseMember** — `CourseId, UserId, Role (Teacher|ReadOnlyTeacher|TeachingAssistant|Student|TestStudent), Tags[], Status (Active|Archived|Removed), JoinedAt, LastActiveAt`.
- **Two-layer authorization.** `[SkillOSAccess(MenuTypes.X, PermissionType.Y)]` answers "may this user use this screen at all". A new `IScopeAuthorizer` answers "may they act on *this* course/assignment/submission" from membership rows, and every handler that loads a scoped resource calls it. A failure returns a non-revealing 404 (Spec §19.2). This keeps CLAUDE.md's rule that there is no tenant query filter.
- **Seed chain.** Each new `MenuTypes` member must also get a grant in `RolePermissionConfiguration.AdminGrants`, plus new `SystemRoles` for Teacher, Owner and the others, or it is unreachable (CLAUDE.md). Proposed new modules, keeping the `{ModuleType}XX` numbering: Organization **4**, Courses **5**, Authoring **6**, Assessments **7**, Grading **8**, Integrity **9**, AI **10**, Analytics **11**, Integrations **12**, Billing **13**, Workspaces **14**, Projects **15**. These numbers become primary keys; agree them once and never renumber.

### 5.2 Versioning, audit and events
- Authoring entities (Guide, Assessment, Assignment, Rubric, Environment template) have a mutable draft and immutable published versions.
- `ActivityLog` already exists. Course management actions (regroup, reset, regrade, add teacher …) write a **CourseActionEvent** that the org-level export reads (`codio:instructors/admin/organization/course-action-data`).
- **Outbox**: grade release, project review release and evidence revision commit an `OutboxEvent` in the same transaction; a Hangfire worker delivers it (Spec §19.1). The existing domain-event dispatcher in `SkillOS.Background.Executor` is the starting point.

### 5.3 Files and storage
- Uploads, exports, guide media, workspace snapshots and course shared storage all go through the existing `Services/Storage` (Azure Blob + SAS). Exports use short-lived SAS links and re-check permission at download (Spec §19.2).

### 5.4 Background jobs (Hangfire)
Scheduled course archive, assignment open/close/due actions, automated emails, export builds, plagiarism runs, behavior-metric computation, prime/warm pools, LLM usage roll-ups, outbox delivery, webhook delivery, inactive-student cleanup.

### 5.5 Notifications
Everything that emails or notifies reuses `INotificationHubService` with Liquid templates (docs/notifications.md). Codio's `<<<student name>>>` tags become template variables.

## 6. Architecture additions

### 6.1 Backend modules (inside this solution)
Vertical slices under `SkillOS.Api/Features/` following CLAUDE.md conventions (FastEndpoints, MediatR, ErrorOr, FluentValidation, error codes in `ErrorCodes.cs` + `.resx`):
`Organizations`, `Courses`, `Assignments`, `Guides`, `Assessments`, `QuestionBanks`, `Grading`,
`Integrity`, `Coach`, `Analytics`, `Exports`, `Lms`, `Billing`, `Webhooks`, `Workspaces`, `Groups`.
Entities go in `SkillOS.Domain/<Area>/`, configurations in `SkillOS.Persistance`.

### 6.2 Execution plane (outside the API process)
Codio's core is a **persistent per-student Linux server**. We reach parity in steps, using the levels already defined in the Code Studio proposal:

| Level | Gives us these Codio features | Technology (from Code Studio) |
|---|---|---|
| L0 co-edit | Cursor presence, pair programming, comments, playback events | Monaco + Yjs + Hocuspocus |
| L1 judged run | Standard/Advanced code tests, Parsons graders, free-text autograde scripts, assignment scripts | Judge service (Judge0/Piston-class) in an isolated pool, no network |
| L2 in-browser | Static/dynamic web preview for JS courses | WebContainers/Sandpack (licence check) |
| L3 real sandbox | Terminal, sudo, package installs, preview URLs, debugger, LSP, Jupyter, persistent workspaces, Gigabox tiers | Managed micro-VM provider (E2B/Daytona) |
| L4 heavy | Windows/Ubuntu VMs, GPU, AWS cloud sandboxes | Provider VMs + short-lived cloud accounts (Spec S07 R3) |

A `Workspaces` service exposes one interface (`create`, `start`, `snapshot`, `restore`, `exec`, `stop`) and a provider per level, so assignments declare a level and the platform picks the provider. Workspace files persist as snapshots in Blob between sessions; the sandbox itself is disposable (Codio "autostart / sleep" behaviour).

### 6.3 AI gateway
A single server-side `AiGateway` service (Spec §18.1 "AI gateway") handles provider selection, per-org/course/student budgets, prompt templates (versioned), context assembly that **excludes** hidden tests and keys (R-6), logging of template id, model and version (Spec F09), and up/down votes. Default provider is Anthropic; organizations can bring their own keys (§7.11).

### 6.4 Real-time
Hocuspocus (Yjs) for documents and presence. Audio/video and chat via **Azure Communication Services** Calling/Chat, the same ACS resource already used for email (CLAUDE.md, `Email:*`).

---

## 7. Feature catalogue

Columns: **ID**, **Feature**, **Codio behaviour** (what their docs say), **SkillOS build**, **Ph** (phase, §10).

### 7.1 Organization administration — `ORG`

| ID | Feature | Codio behaviour | SkillOS build | Ph |
|---|---|---|---|---|
| ORG-01 | Create organization | Creator becomes Owner | Platform staff create the org (pilot); self-serve later. Creator gets `Owner` membership | 0 |
| ORG-02 | Owners | Invite new user as owner, or promote an existing member; remove owners | Same, via `OrganizationMember.Role`. An org must always keep ≥1 owner | 0 |
| ORG-03 | Invite teachers | Email invite as Teacher / Read-only teacher / Owner; link valid **7 days**; resend/revoke; must sign up with the invited email | `OrganizationInvitation {Email, Role, TokenHash, ExpiresAt(+7d), Status}`; acceptance binds to the verified email (reuse Registration's verification flow) | 0 |
| ORG-04 | Member groups | Owners, Test Students, Teachers (read-only toggle), Students, Users without course | Members screen with the same groups and filters; read-only toggle per teacher | 0 |
| ORG-05 | Remove member | Removing a student **deletes their account** | Removal ends the membership only. The personal account and issued credentials survive (Spec §1.1, P12, A17) | 0 |
| ORG-06 | Test students | 3 demo students per org; "Login as" with a banner and "switch back" | 3 `TestStudent` accounts per org, flagged `IsTestAccount`. "Login as" issues a short-lived token carrying `act_as` + original user, audited, **only** for test accounts; excluded from analytics, leaderboards and evidence | 1 |
| ORG-07 | Education settings | Release grades automatically; hide A/V calls; show student emails; student support contact URLs | `OrganizationSettings` owned type with these flags; contact URLs list `{Label, Url, IsDefault}` | 1 |
| ORG-08 | Users dashboard defaults | Student default page (Courses / My Projects); which dashboard tiles students and teachers (full / read-only) see; season dividers on/off | `DashboardSettings` per org; skillos-web reads it to build navigation (spec §17.1: only delivered modules appear) | 2 |
| ORG-09 | Public/private objects | Toggle whether members can create public projects, stacks, packs, courses, modules | `AllowPublicObjects` flag; default private | 2 |
| ORG-10 | IP consent form | Versioned markdown/HTML form; draft/publish; pick active version; students must accept before access; CSV of acceptances | `ConsentFormVersion {Body, Status, PublishedAt}`, `ConsentAcceptance {UserId, VersionId, AcceptedAt, Ip}`; gate in the web app after sign-in; CSV export | 2 |
| ORG-11 | Show student emails | Teachers see emails on hover | Org flag; default **off** (privacy, Spec §3.2) | 1 |
| ORG-12 | Delete organization | Confirmation code emailed; permanent | Soft-delete with emailed code (reuse `VerificationCode`), a retention window, and the credential-continuity policy (Spec P12) | 4 |
| ORG-13 | Course action data | Export of all course-management actions, 1 week–12 months, kept 3 days | `CourseActionEvent` log (§5.2) + export job; file kept 3 days | 3 |
| ORG-14 | Custom script | Org injects arbitrary JS into every page with user id/email/type | **Not built as-is** (XSS and data-exfiltration risk). Replaced by webhooks (EXT-01) and sandboxed extensions (AI-06) | — |
| ORG-15 | Gigabox / VM allocation | Org buys N concurrent large boxes / VMs | Resource classes + org quotas counted by *concurrent* use (WSP-14) | 5 |

### 7.2 Identity and access — `IDN`

| ID | Feature | Codio behaviour | SkillOS build | Ph |
|---|---|---|---|---|
| IDN-01 | Email + password, username login | Login by email or username; lost-password flow | Exists (auth work merged). Add username as a login alias | 0 |
| IDN-02 | Google sign-in | Not offered at sign-up; can be linked after (Sep 2026 change) | Exists ("Continue with Google", CLAUDE.md) | — |
| IDN-03 | SAML 2.0 SSO per org | Login URL, ACS URL, IdP URL + X.509 cert; attribute map JSON (`email, firstName, lastName, role`) and role map (`student`, `teacher`) | `SsoConnection {OrganizationId, IdpEntityId, SsoUrl, Certificate, AttributeMap(json), RoleMap(json)}`; SP metadata endpoint; JIT provisioning into membership; email change handled by stable NameID | 4 |
| IDN-04 | Teacher resets student password | Temporary password generated | Teacher triggers a reset email (preferred), or issues a one-time temp password that forces the existing create-password screen on next sign-in. Audited | 1 |
| IDN-05 | Profile | Change name, email (re-verify), delete account | Settings module exists; add email change with re-verification. Account deletion follows the Spec §20.2 deletion-review process | 1 |
| IDN-06 | Preferences | User + project preferences (editor, keys, theme incl. **Dyslexic**) | `UserPreferences` json; project-level overrides on Workspace. Dyslexia theme in skillos-web | 3 |
| IDN-07 | SSH key, env vars | Auto-generated SSH keypair; user env vars injected into all projects | Only with L3 workspaces: per-user secrets in Key Vault-backed store, injected at sandbox start; never logged | 4 |
| IDN-08 | Git provider links | Connect GitHub/Bitbucket | GitHub App per Spec S11 (installation-scoped). Bitbucket later on demand | 4 |

### 7.3 Courses — `CRS`

| ID | Feature | Codio behaviour | SkillOS build | Ph |
|---|---|---|---|---|
| CRS-01 | Create course | Name, start date, **archive date**, tags, time zone | `Course {OrganizationId, Name, StartDate, ArchiveDate, TimeZone (IANA), Tags[], Status}`; all stored UTC, displayed in course TZ | 1 |
| CRS-02 | Teachers & TAs | Add by username or email invite; **read-only** teacher; teacher/TA can also join as student | `CourseMember` roles; read-only = may grade and view, not edit content. Teacher-as-student via the student invite link | 1 |
| CRS-03 | Students join | Invitation **token** (four words) and invitation URL; open for one month, can be switched off; disabled when LTI is on; blocked in trial | `CourseInvitation {Token(4 words), Url, OpensAt, ExpiresAt(+1 month), Enabled}`; join requires a verified account; blocked when org is in Trial | 1 |
| CRS-04 | Roster import | (via LMS) | CSV import with preview and **exception queue** for unknown rows, no silent duplicates (Spec §3.3). Beyond Codio, required by spec | 1 |
| CRS-05 | Remove / archive students | Remove; archive keeps record | `CourseMember.Status = Removed/Archived`; work retained | 1 |
| CRS-06 | Remove inactive students | Hide students inactive > 90 days (daily job); restored if they return | Same; nightly job sets `Hidden`, activity un-hides | 3 |
| CRS-07 | Bulk student tagging | CSV `tag, user_email, codio_user_id, lti_id`; search `#tag`; reset all | Tags on `CourseMember`; CSV import; `#tag` search on student lists | 2 |
| CRS-08 | Search & order | Season groups (Autumn/Spring/Summer), sort by name/created/start, tag search, save a search as a tab; My vs All (owners) | Course list API with filters; saved searches per user | 1 |
| CRS-09 | Archive | Manual or at archive date; read-only; students keep grades and feedback | Hangfire daily job; `Status = Archived` = read-only everywhere | 1 |
| CRS-10 | Delete | Course only, or course + students; confirmation code; export first | Soft-delete with confirmation; never deletes accounts (ORG-05); offers export | 2 |
| CRS-11 | Rename / details | Name, dates, TZ, contact URLs, custom CSS URL | Course details screen. Custom CSS limited to a vetted theme-token override (no arbitrary CSS injection) | 1 |
| CRS-12 | Clone course | Copy structure, no students | Clone creates new Course + copies of the published assignment versions, recording `ClonedFromCourseId` (lineage, Spec F02) | 2 |
| CRS-13 | Share code / parent–child | Share code creates a linked child course. Parent publishes, children see "Pull" per assignment or "Pull All", plus an optional banner notification. Revert to earlier version; disconnect an assignment or a whole course | `CourseLink {ParentCourseId, ChildCourseId}`, `AssignmentLink {ParentAssignmentId, ChildAssignmentId, PulledVersion}`. Pull = adopt parent's new version (overwrites child edits, warned). `ParentUpdateNotice` banner. Disconnect breaks the link | 4 |
| CRS-14 | Courseware catalogue | Pick editable Codio-authored courses ("Try for free") | **Techlearns catalogue**: Techlearns-owned published courses that an org can clone (CRS-12) into its own space | 4 |
| CRS-15 | Smart Import | Import files (32 MB) / archive / GitHub repo as a draft assignment; auto-generate the Guide and detect the stack; concurrent imports | Async import job: parse documents into Guide pages (AI-assisted, draft only, Spec F07–F08), detect language → environment template, status `Importing → Draft` | 5 |
| CRS-16 | Preview as student | Login as a test student; teacher preview with "View as Teacher" toggle; preview starts fresh each time | Preview mode on any assignment version; test students (ORG-06) | 1 |
| CRS-17 | Course contact URLs | Support links shown in student help; overrides org URLs | List on course; help panel shows them | 2 |
| CRS-18 | Common storage | Read-only course files at `storage/` in every workspace | Blob container per course; mounted read-only into L3 sandboxes; downloadable files for L0–L2 | 4 |
| CRS-19 | Revoke sudo (course) | Stops students installing software in every assignment; inherited by child courses | Course flag passed to the L3 provider. Applies at the next workspace start | 4 |
| CRS-20 | Gamification | Course/module progress bars (mandatory completed ÷ mandatory, rounded up); average course progress; choose included assignments; **leaderboard** with others blurred | Progress bars as Codio. Leaderboard is opt-in per course, private to the course, labelled "course points" and kept separate from skill levels (Spec S06, H04) | 3 |
| CRS-21 | Course LLM settings | Use org keys in the course; per-student limits; reset list; usage charts; TA access | See AI-05 | 3 |

### 7.4 Modules, assignments and assignment settings — `ASG`

**Structure and publishing**

| ID | Feature | Codio behaviour | SkillOS build | Ph |
|---|---|---|---|---|
| ASG-01 | Modules | Create empty or copy from another course; rename; reorder | `Module {CourseId, Name, Order}`; copy pulls published versions | 1 |
| ASG-02 | Create assignment | From a stack, starter pack, import (Git/zip) or Smart Import; name, description, icon | `Assignment {ModuleId, Name, Description, Icon, Order, WorkspaceLevel (none/L1–L4), EnvironmentTemplateId?, Settings}` | 1 |
| ASG-03 | Working copy vs published | Edit a working copy; publish with a changelog; discard changes; open last published | Draft (`AssignmentDraft`) + immutable `AssignmentVersion {Number, Changelog, PublishedBy, PublishedAt, ContentSnapshot}` | 1 |
| ASG-04 | Re-publish after students start | Warns; may add files but not change existing ones; reset per student or all to get updates | R-3: students stay on their version. Teacher can **offer** an upgrade (student accepts or keeps their version) or reset an attempt (audited, keeps old attempt archived) | 2 |
| ASG-05 | Reorder, rename, icon | Drag and drop; icon upload | Same | 1 |
| ASG-06 | Pin assignment | Up to **4** pinned on student dashboard | `IsPinned`, max 4 per course enforced | 1 |
| ASG-07 | Teacher dashboard | Per assignment: started count (vs class), completed count (vs started) | Overview API with these counts; excludes test students | 1 |
| ASG-08 | Assignment actions | Plagiarism; mark/unmark all complete; download CSV; reset all; regrade completed; release grades | Same actions, each audited as a `CourseActionEvent` | 1–3 |

**Assignment settings** (`codio:instructors/setupcourses/assignment-settings/*`). Stored as an owned `AssignmentSettings` type on the assignment, versioned with it where it affects grading.

| ID | Setting | Codio behaviour | SkillOS build | Ph |
|---|---|---|---|---|
| ASG-10 | Disable assignment | Hide/lock now | `IsDisabled` | 1 |
| ASG-11 | Visibility on completed | Read-only with resubmit / Read-only / No access / No access until grades released | Enum, same four values | 1 |
| ASG-12 | Visibility on disabled | Read-only / No access / No access until grades released | Enum | 1 |
| ASG-13 | Duration | Start, closing and due date-times in course TZ. Closing action: Disable / Mark complete / both. Option to mark complete on the due date | `StartsAt, ClosesAt, DueAt, ClosingAction`; Hangfire jobs scheduled on publish/edit; times UTC | 1 |
| ASG-14 | Penalties | Needs due date. Deduction % per Hour/Day, floor ("lowest possible grade"); red cell + hover detail; remove per student; adjust deadline per student | `PenaltyPolicy {Percent, Interval, Floor}`; computed at grade time from `SubmittedAt` vs effective due date; `DeadlineOverride {StudentId, DueAt, Reason}` (reason required, Spec F04) | 2 |
| ASG-15 | Prerequisites | Other assignments must be Started / Completed / Passed (min grade); all share one state | `Prerequisite {AssignmentIds[], State, MinGrade}` checked at attempt start | 2 |
| ASG-16 | Copy workspace from prerequisite | On first open, copy files (excluding guide/config folders); same-name files take the newer version | On attempt creation, copy the prerequisite attempt's latest snapshot (L3/L1 files) | 4 |
| ASG-17 | Reset by student | Student may reset (loses work) | Allowed flag; old attempt archived, not deleted | 2 |
| ASG-18 | Allow regrade request | See GRD-13 | Flag | 2 |
| ASG-19 | Disable mark as completed | For playground assignments | Flag | 1 |
| ASG-20 | Complete requires all answered | Lists unanswered pages; bypassed by teacher/timer/due date | Flag + validation | 2 |
| ASG-21 | Disable download | Blocks "Export as Zip" before completion | Flag enforced by the export endpoint | 3 |
| ASG-22 | Exam proctoring | Time limit (with per-student extension), shuffle page order, forward-only navigation, single login (blocks other sessions/IPs/browsers; teacher can unlock) | See INT-05 | 2 |
| ASG-23 | Assignment survey | On completion: free-text and 1–10 rating questions (markdown); CSV results | `SurveyQuestion`, `SurveyResponse`; CSV | 3 |
| ASG-24 | Gigabox slot | Run on a larger box | `ResourceClass` (WSP-14) | 5 |
| ASG-25 | Prime containers | Pre-warm N containers at a time ≥4 h ahead; active 1 h, +10 min extensions up to 3 h; not with pair programming | **Warm pool** request `{AssignmentId, StartsAt, Count}` sent to the L3 provider; same windows | 5 |
| ASG-26 | Pair programming | See COL-01 | | 3 |
| ASG-27 | Grade weights | See GRD-02 | | 1 |
| ASG-28 | Grading template | Pick an org rubric template | See GRD-03 | 1 |
| ASG-29 | Mandatory | Counted in progress bars | Flag | 3 |
| ASG-30 | Virtual Coach toggles | Summarize prompt / Error augmentation / Next-step hint | Coach config + **AI policy** (R-8) | 2 |
| ASG-31 | Bulk assignment update | CSV with name, visibility, start/close/due, closing action, penalties, prime time, coach flags; blank = unchanged | CSV/xlsx template download → upload → **preview diff** → apply; one audit event per change | 3 |
| ASG-32 | Mark complete (student/teacher/all) | Student marks; teacher marks one or all; due date or timer marks; view completion time | `Attempt.CompletedAt, CompletedBy (Student|Teacher|Timer|DueDate)` | 1 |

### 7.5 Content authoring — Guides — `GDE`

Codio stores a Guide as files in `.guides/` inside the project. **Our call:** store Guides as structured data, versioned with the assignment, and render them in skillos-web. The JSON import/export format mirrors Codio's documented structure (`codio:instructors/authoring/guides/guides_structure`) so content can move in and out.

| ID | Feature | Codio behaviour | SkillOS build | Ph |
|---|---|---|---|---|
| GDE-01 | Book structure | Chapters → sections → pages; TOC editor with drag/drop, multi-select, delete | `Guide → GuideNode {Kind: Chapter/Section/Page, ParentId, Order, Title}` | 1 |
| GDE-02 | Page content | Markdown (+HTML), callouts, code blocks with copy button (hideable) | Markdown rendered with a sanitiser (no script). Callouts and code blocks as components | 1 |
| GDE-03 | LaTeX | MathJax inline `$…$` and display `$$…$$`; math markdown block | KaTeX/MathJax in the renderer | 1 |
| GDE-04 | Media | Images, YouTube/Vimeo, iframes, audio (WAV/OGG/WEBM) with **timed actions**, record audio in the editor | Media in Blob; embeds on an allow-list; audio player with timed actions (open file/terminal at time t) once workspaces exist | 2 / 4 |
| GDE-05 | Page layout | 1–4 panels; guide left/right; file tree show/hide; **show only listed folders**; close other tabs; protect layout | `PageLayout {Panels, GuidePosition, FileTree, ShowFolders[], CloseTabs}`; applied by the workspace UI | 4 |
| GDE-06 | Open tabs on page show | Open files in panel X, preview a URL, open terminal and run a command, highlight lines (by reference text), open VM | `PageAction[]` executed by the workspace client; line highlights by reference text, not line number | 4 |
| GDE-07 | Open/close links in content | `[text](open_file a b panel=A; cmd ls)` directives | Same directive syntax parsed by the renderer | 4 |
| GDE-08 | Custom buttons | Jump to section; run a command (output into guide); run in background; launch debugger; restore files; upload-file button | Button component types; command buttons need L3; jump and upload work at L0 | 2 / 4 |
| GDE-09 | Teacher-only content | Whole page or a block visible only to teachers | `TeacherOnly` on nodes and a `:::teacher` block; **stripped server-side** from student payloads (R-6) | 1 |
| GDE-10 | Learning objectives & content type | Page settings | `LearningObjectives[]` linked to skill/competency IDs (Spec F01) | 1 |
| GDE-11 | Freeze code | `FREEZE CODE BEGIN/END` makes regions read-only | Editor read-only ranges; enforced server-side by re-checking frozen regions on submit | 2 |
| GDE-12 | Solution templating | `CODIO SOLUTION BEGIN/END` replaced by `WRITE YOUR CODE HERE` in the student copy | Same markers; student copy generated at publish; solution kept server-only (R-6) | 2 |
| GDE-13 | Excluding files | `.assignmentignore` / `.unitignore` | Same file honoured at publish | 2 |
| GDE-14 | Blueprints | Save page markdown + layout as a reusable template within a course (and its clones) | `PageBlueprint {CourseId, Name, Markdown, Layout}` | 3 |
| GDE-15 | Global guide settings | Script paths, HTML header/footer, page numbering, hide menu, closable guide, submit buttons, mark-as-complete button, collapsed on start, hide sections toggle, hide back button, protect layout | `GuideSettings` owned type. **Script paths dropped** (no arbitrary JS in student pages) | 2 |
| GDE-16 | Editor UX | Edit / preview / split view; ribbon; hotkeys; play from page | skillos-web authoring editor (split view, preview as student) | 1 |
| GDE-17 | AI content drafts | "Generate content" wand from page title + prompt; drafts you can toggle between, regenerate, approve and apply | AiGateway `guide.page.draft` template; drafts stored, author approves; provenance recorded (Spec F07–F09) | 3 |
| GDE-18 | PDF export | Export guide content to PDF | Server-rendered PDF job; teacher-only content excluded from student PDFs (Spec D03) | 3 |
| GDE-19 | Accessibility | WCAG 2 AA student experience; dyslexia theme | WCAG 2.2 AA target (Spec §17.3) with real keyboard/screen-reader testing | 1+ |

### 7.6 Assessments — `ASM`

**Common configuration** (every type; `codio:instructors/authoring/assessments/assessments`):
General (name, show name, instructions in markdown); **Metadata** (Bloom level I–VI, category, content/sub-topic, learning objective "SWBAT", programming language, tags); **Files** (dependencies such as scripts and images); **Grading** (points, partial points, *use maximum score*, attempts limit 1–9 or unlimited, show expected answer *always/never/when grades released*, rationale *never / after x attempts / score ≥ x% / always / when released*); submit button label and suppression; points = 0 means ungraded.

`Assessment {Id, AssignmentId, Type, Name, ShowName, Instructions, Metadata, Grading, Execution(json per type), SkillLinks[]}` + `AssessmentVersion`. Each answer is an `AssessmentResponse {AttemptId, AssessmentVersionId, Answer, Score, MaxScore, Feedback, Attempts, Status, GradedBy (Auto|Human|AiPreliminary)}`.

| ID | Type | Codio behaviour | SkillOS build | Ph |
|---|---|---|---|---|
| ASM-01 | Multiple choice | Single/multiple response; shuffle answers; LaTeX; partial credit for multi; JSON format documented | Same; JSON import/export compatible with Codio's documented schema | 1 |
| ASM-02 | Fill in the blanks | `<<<answer>>>` markers; free-text or drop-down; distractors | Same marker syntax; case/whitespace options | 1 |
| ASM-03 | Free text | Student writes an answer (plain / plain+LaTeX / markdown+LaTeX preview); teacher grades manually; partial points; rationale | Same; enters the review queue (GRD-05) | 1 |
| ASM-04 | Free text autograde | Free text plus a command/script that grades it (timeout) | Runs in the L1 judge with the answer as input; script from the server-side secure store | 2 |
| ASM-05 | Standard code test | Input (stdin / args) → expected output; total output ≤ 20,000 chars; whitespace handling; tests on file output | L1 judge. Verdicts per Spec S03 (accepted, wrong answer, compile/runtime error, TLE, MLE, **platform error never penalises**) | 2 |
| ASM-06 | Advanced code test | Unit-test frameworks: JUnit (custom feedback), RSpec, RuboCop, checkstyle, pycodestyle, Python unittest, JSHint/JSLint, custom script; partial points via a callback URL (`CODIO_PARTIAL_POINTS_V2_URL`, score 0–100, feedback ≤ 1 MB in html/md/txt) | L1 judge with framework adapters; hidden test files injected from server-side storage (R-6); partial-points callback with the same contract | 2 |
| ASM-07 | Parsons puzzle | Order scrambled code blocks; distractor blocks; graders: line-based, VariableCheck, UnitTest, LanguageTranslation, Turtle; show/hide feedback | Client-side puzzle; line-based grader server-side; the execution graders reuse the L1 judge | 2 |
| ASM-08 | Random assessment | Each student gets a random item from a library pool; no duplicates within an assignment; sync from course when the library changes | Draw at attempt start and store the drawn item version on the attempt. Pools must be balanced by difficulty to be fair (Spec S08) | 3 |
| ASM-09 | Grade Book | Hidden from students; teacher-only rubric grading with negative rubric items; points adjust; clone rubric | `GradeBookItem` with rubric lines; teacher-only | 1 |
| ASM-10 | LLM Rubric (teacher approval) | AI generates rubric items from name, instructions, page, solution and course/module/assignment names. On "Check it" the AI grades pass/fail per item. Student sees pass/fail only. Teacher reviews, edits comments and applies; released feedback is locked | Same flow on AiGateway. Rubric generation is a draft the author approves. Student-facing status reads "Preliminary AI check — awaiting teacher review" | 3 |
| ASM-11 | LLM Rubric Autograde | Same, but released without teacher approval | **R-1:** only for ungraded/practice items; on graded items it behaves as ASM-10 | 3 |
| ASM-12 | LLM Free Text | Reference answer; optional preliminary AI feedback; attempts limit; teacher accepts/rejects AI "test cases", adjusts points, applies grade | Same, with the same status labels | 3 |
| ASM-13 | Math | Free text with LaTeX; MCQ with LaTeX; manual grading only | Covered by ASM-01/03 | 1 |
| ASM-14 | SPLICE | Embed an external assessment speaking the SPLICE protocol | Iframe on an allow-list + postMessage score handling; low priority | 5 |
| ASM-15 | Parameterized | Deprecated by Codio — new ones cannot be created | **Not built** | — |
| ASM-16 | Assignment-level script grading | Script runs on completion (≤ 3 min, feedback ≤ 1 MB); normalise points; participation grading; regrade one or all | `GradingScript` on the assignment; runs in L1/L3; results feed "Script grade" (GRD-02) | 3 |
| ASM-17 | nbgrader | Jupyter autograde with BEGIN/END YOUR CODE markers and a post-grader | With L3 Jupyter (WSP-11) | 5 |
| ASM-18 | AI generation of assessments | From page text: MCQ, fill-blanks, free text, standard code test (instructions, tests, expected output, solution + student file), Parsons. Always review; no regenerate on existing items | AiGateway templates → **draft** → Spec F08 pipeline: schema check, run the reference solution **and known-wrong solutions** against tests, author review, moderator approval for consequential items | 3 |
| ASM-19 | Edit / duplicate / delete / points | Deleted items stay hidden until purged; filter unused; restore by id | Same; delete = soft; purge only when unused by any published version | 1 |
| ASM-20 | Bulk assessment update | xlsx: points, partial, use max, expected answer, attempts, rationale; "No change" cells | xlsx template + preview diff + apply | 3 |

**Question banks** (`codio:…/library/*`):

| ID | Feature | Codio behaviour | SkillOS build | Ph |
|---|---|---|---|---|
| QB-01 | Global library | Read-only, auto-graded items with solutions/explanations (Java, C/C++, Python, JS, DS in Java) | **Techlearns global bank** of original content (Spec §4.1, §22.2: ~60 items for pilot) | 3 |
| QB-02 | Org libraries | Created by admin; collaborators Read/Write; "read for all teachers" | `QuestionBank {OrganizationId, Name}`, `QuestionBankPermission {UserId, Level}` | 3 |
| QB-03 | Save / update / unlink | Save an assessment into a library (with its files; simple vs complex layout); "Update in library"; "Disconnect" to edit locally | `QuestionBankItem` versions; course copy links to `ItemVersionId`; disconnect makes a local copy | 3 |
| QB-04 | Search | Tag/value pairs (Bloom, type, language, category, content, SWBAT), autocomplete, click a tag to add it, saved searches | Indexed metadata search (Postgres full-text + jsonb). Saved searches per user | 3 |
| QB-05 | Item statistics | — (Codio does not show) | Spec S08 R2: difficulty, discrimination, exposure | 5 |

### 7.7 Workspaces, environments and the IDE — `WSP`

Everything here rides on §6.2. Students get **one workspace per attempt**, as Codio gives one box per student per assignment.

| ID | Feature | Codio behaviour | SkillOS build | Lvl / Ph |
|---|---|---|---|---|
| WSP-01 | Projects (My Projects) | Personal boxes outside courses; create / import (Git, zip) / copy / export zip / share copy link; public projects browsable by username | Personal workspaces = Code Studio projects. Share = copy link | L0–L3 / 4 |
| WSP-02 | Editor | Panels, tabs, saved layouts; file tree ops; upload/download; quick open; command bar; local/global search & replace with globs; shortcuts (customisable); Emmet abbreviations; autocomplete (HTML/CSS/JS); multiple cursors; colour picker; beautifier; language highlighting; autosave | Monaco-based editor in skillos-web (Code Studio). Emmet via plugin. Autosave with server acknowledgement (Spec S09) | L0 / 2 |
| WSP-03 | Run button | `.codio` file defines Run/preview menu commands | `workspace.json` run/preview commands | L1–L3 / 2 |
| WSP-04 | Terminal | Multiple terminals; sudo | xterm.js to the sandbox; sudo off when the course revokes it (CRS-19) | L3 / 4 |
| WSP-05 | Preview | Static preview + dynamic preview per port via unique subdomain (`word1-word2.codio.io`); QR code for mobile; private static preview | Provider preview URLs, served on an **isolated origin** (Spec §20.1); QR on demand | L2–L3 / 4 |
| WSP-06 | Debugger | Java, Python 2/3, Node, C/C++, Deno; debug targets with args; stdin | DAP adapters in the sandbox; targets in `workspace.json` | L3 / 5 |
| WSP-07 | Language servers | LSP for Java, Python, OCaml (opt-in) | LSP over WebSocket to the sandbox | L3 / 5 |
| WSP-08 | Git | Git/Mercurial/SVN preinstalled; Tools > Git; connect GitHub; create repo; import repo | Git in sandboxes; GitHub App for repo linking (IDN-08); store immutable commit SHAs as evidence (Spec S11) | L3 / 4 |
| WSP-09 | SSH client | SSH connection manager + quick connect from the browser | Not prioritised (no target use case); revisit on demand | — |
| WSP-10 | GUI output | X server / VNC viewer for tkinter/Qt apps; Turtle displays | noVNC panel to the sandbox desktop | L3 / 5 |
| WSP-11 | JupyterLab | Jupyter IDE in assignments; extensions; collaboration extension; timeline; nbgrader; no Code Playback | Jupyter environment template; nbgrader (ASM-17) | L3 / 5 |
| WSP-12 | VS Code | Installable as the student editor (no playback) | code-server environment template; marked "no playback, no behaviour insights" | L3 / 5 |
| WSP-13 | Stacks | Versioned snapshot of everything outside the workspace; create from IDE or dashboard; update/rename; version history; switch project stack; "use latest version"; ownership and visibility; plan few stacks per course | **Environment templates**: `{Name, ImageDigest, Packages, ResourceClass, NetworkPolicy, Version}` (Spec S07 requires digest, limits, network). Built in CI from a Dockerfile, not snapshotted from a live box | L3 / 4 |
| WSP-14 | Box sizes | Default 1 GB; Gigaboxes 2/4/8/16 GB + GPU; pooled by concurrent use | `ResourceClass` (S/M/L/XL/GPU) with org quotas by concurrent use; cost preview before launch (Spec §22.4) | L3–L4 / 5 |
| WSP-15 | Starter packs | Template = stack + code (+ guide); certified packs; create from project or Git; update; delete | **Lab templates** (Spec S07): environment + files + guide; Techlearns "certified" set | 4 |
| WSP-16 | Box lifecycle | Autostart/sleep; startup.sh services; restart; reset (wipes) | Provider start/stop; workspace snapshot on stop; `startup` hook; reset = new workspace from the version (old snapshot kept) | L3 / 4 |
| WSP-17 | Install software | Menu of install scripts; community repo; restrict unauthorised installs | Approved package sources only (Spec §20.1); install menu = environment template variants | L3 / 5 |
| WSP-18 | Virtual machines | Windows/Ubuntu VMs 1–16 GB per course; shared VM stack; reset per student; guide ↔ VM file commands | Provider VMs as an L4 resource class; course-level VM template | L4 / 6 |
| WSP-19 | Cloud sandboxes | AWS console / EC2 / Jupyter sandboxes from `sandbox.yml` (type, lifetime, extension, max, IAM policy, IaC); us-east-1; signed agreement for costs | Spec S07 R3 "short-lived accounts with strict budget limits": `CloudLab` template with lifetime, extension and budget; provider TBD | L4 / 6 |
| WSP-20 | Educational tools | Scratch (+Backpack), Jeroo, Pencil Code, Turtle, Tkinter, Processing/p5, draw.io, Flode, Crunch | Delivered as environment templates where an open-source runtime exists (Scratch GUI, p5, Turtle via L3). draw.io as an embedded diagram file type. Others on demand | 5 |
| WSP-21 | Desktop app | Codio desktop app | Not built (browser only) | — |
| WSP-22 | System resources | Shared CPU; memory and disk limits; `top` | Limits per resource class shown to authors (Spec S03: "each language version, library set and resource limit is visible") | 4 |

### 7.8 Collaboration — `COL`

| ID | Feature | Codio behaviour | SkillOS build | Ph |
|---|---|---|---|---|
| COL-01 | Pair-programming groups | Per assignment, 2–5 students; auto-arrange; rename; add empty group; drag students (test students manual); **copy groups from another assignment** (auto when copy-workspace links two pair assignments); late joiners go to a non-full group or a new one; not with prime containers | `AssignmentGroup {AssignmentId, Name}`, `AssignmentGroupMember`; one shared workspace per group; auto-arrange algorithm; copy-from; late-joiner placement + "solo group" warning | 3 |
| COL-02 | Bulk group upload | CSV `group_name, user_id, user_email` | CSV import with preview | 3 |
| COL-03 | Driver / navigator | Driver edits, navigators watch cursor and selections; click the driver's name to jump; idle driver loses control when a navigator types; request control with toggle; driver approves | Yjs awareness + a server-held `DriverLease {GroupId, UserId, LastActiveAt}`; idle takeover; request/grant flow | 3 |
| COL-04 | Shared focus | Navigators' view follows the driver (pages, files) | Follow mode broadcast over awareness | 3 |
| COL-05 | Group grading | Same as individual; for manual grades choose one student or whole group | R-5: apply to one or all, **plus** a required contribution statement per member before evidence is produced | 3 |
| COL-06 | Audio/video + chat | Call button in a shared project; real-time chat; browser permissions; org can hide | ACS Calling + Chat (same ACS resource as email); org flag hides it (ORG-07) | 3 |
| COL-07 | Cursor presence | See collaborators' cursors and selections | Yjs awareness | 3 |
| COL-08 | Code commenting | Teacher (and student) comments on code lines via the gutter; multi-line; edit/delete; resolved when actioned; list under Education > Code Comments | `CodeComment {WorkspaceId/SubmissionId, FilePath, Range, AnchorText, Body, AuthorId, ResolvedAt}` with re-anchoring by text; notifications (NTF-02) | 2 |
| COL-09 | Share project copy | Link that copies a project into the recipient's account | Copy-link on personal projects | 4 |
| COL-10 | SkillOS team projects | — (beyond Codio) | Spec S11: brief, milestones, tickets, submitted revision, mentor review, contribution statements. Specified separately; reuses COL-01..08 for the shared workspace | 3 |

### 7.9 Grading and feedback — `GRD`

| ID | Feature | Codio behaviour | SkillOS build | Ph |
|---|---|---|---|---|
| GRD-01 | Progress page | Students with status (Started / Completed / Needs grading), filters, actions menu (open project, mark complete, extend time, adjust deadline, reset, export) | Progress API + screen; status per Spec F04 (invited, not started, in progress, submitted, execution error, awaiting review, released) | 1 |
| GRD-02 | Grade weights | Teacher grading, Assessments grading, Script grading; final = weighted mean of enabled components (e.g. 2:1 → ⅔ + ⅓); LMS needs a % weight | `GradeWeights {Teacher, Assessments, Script}` stored on the AssignmentVersion | 1 |
| GRD-03 | Rubric templates | Org owners create a 2-D rubric: rows = criteria with weights summing to 100%, columns = score levels (first usually 0); click a cell to score; result re-based to max column; clone from another assignment | `RubricTemplate {OrganizationId, Name, Version}`, `RubricCriterion {Weight}`, `RubricLevel {Score, Descriptor}`; criteria map to skills (Spec S09 "rubric dimensions") | 1 |
| GRD-04 | Grading screen | Open student project; Grading button; Next / Previous / Next ungraded; comments | Grading panel next to the submission; keyboard navigation; scratch copy only (R-4) | 1 |
| GRD-05 | Grading queue | All submissions needing grading across the course, grouped by module/assignment or oldest first; filters | Review queue (Spec D02) incl. human-scored items, AI-preliminary items, regrade requests | 1 |
| GRD-06 | Override grade | Another teacher overrides with comments; assignment-level comments without changing the number | `GradeRevision` (R-7) with reason; comments stored separately | 1 |
| GRD-07 | Extra credit | Column in CSV export | `ExtraCredit` on the grade | 2 |
| GRD-08 | Moderation | Other instructors review assigned grades for consistency | Moderation queue by sample % and high-stakes flag; moderator cannot moderate their own grading (Spec §3.2) | 2 |
| GRD-09 | Anonymous grading | Hide grader names from students | Course flag hides grader identity in student views | 2 |
| GRD-10 | Release grades | Hidden by default; release per assignment (toggle) or automatically on completion (course flag, which the org must enable) | Release state per result; release emits the outbox event; visibility rules ASG-11/12 honour it | 1 |
| GRD-11 | Penalties at grading | Penalty shown on the grade cell; "do not apply penalty" toggle | From ASG-14; removal is a `GradeRevision` with reason | 2 |
| GRD-12 | Rerun code tests / regrade completed | Re-run tests for one student or all completed | Rerun job; new result linked as a revision, old kept | 2 |
| GRD-13 | Regrade requests | Available after completion + grade + release; message from student; emails all teachers (configurable); shows in queue + progress page; teacher overrides (closes request) or rejects with message; also on resubmission | `RegradeRequest {ResultId, Message, Status, ResolvedBy, Resolution}`; maps onto Spec S10 appeals | 2 |
| GRD-14 | Autograde failure notification | Email all teachers or listed addresses when a grading script fails | Platform error → notification + "execution error" status, never a zero (Spec A08) | 2 |
| GRD-15 | Feedback visibility | Expected answer / rationale shown per assessment settings | Applied in the student result API | 1 |
| GRD-16 | Code comments as feedback | See COL-08 | | 2 |

### 7.10 Academic integrity — `INT`

| ID | Feature | Codio behaviour | SkillOS build | Ph |
|---|---|---|---|---|
| INT-01 | Editor telemetry | (implicit) IDE logs edits, pastes, runs, errors, button clicks | Client batches events `{t, file, op, range, len, source(paste/type), run/check events}` to an append-only `WorkspaceEvent` store (partitioned table or Blob), linked to the attempt | 2 |
| INT-02 | Code playback | Replay any file: play/pause, speed (changes/sec), prev/next change, slider; recover deleted files; not for Jupyter/VS Code | Replays from INT-01 events; available to student (own work) and teacher; file recovery = "restore this version" | 2 |
| INT-03 | Behavior insights | Course toggle. Five metrics with min/max thresholds: **time spent** (min → concern, max → struggle); **edit rate** chars/sec (default > 4 concerning); **debugging time %** (default < 4% concerning); **insertions vs deletions %**; **external pastes** (≥ 2 lines counts; max occurrences). Computed when complete; Behavior column (0–5) sortable; dashboard tiles with explanations; Ignore (irreversible); count in CSV | Same metrics and thresholds as configurable "review signals". Struggle signals route to **intervention** (Spec D01); concern signals route to an **integrity review** (R-2). Dismiss records who and why | 3 |
| INT-04 | Behavioral player | Per-file activity with user events (Try it / Check it), external paste history + playback | Teacher view over INT-01 events | 3 |
| INT-05 | Exam proctoring | Time limit (+ per-student Extend Time shown on dashboard); shuffle page order; forward-only navigation; **single login** (block other logins, other IP or browser; warnings on start; teacher unblocks; on login can mark the open exam complete); restrict IP addresses (Sep 2025) | **Server-authoritative timer** (Spec S09) with extensions recorded with reason; per-student shuffled order stored on the attempt; forward-only enforced by the API, not just UI; single-session lock bound to session id + IP; IP allow-list per assignment; accommodations apply extra time privately (Spec S10) | 2 |
| INT-06 | Plagiarism checker | Per assignment; Dolos engine; choose files/path/extensions/excludes; upload reference sets (MOSS bundles) or add a dummy student; template-code filter by max fingerprint %; runs async; report history; views by submission/cluster/graph/pair; similarity threshold; anonymise; download Dolos/MOSS bundles | Async job runs **Dolos** (open source) in the isolated execution pool; reports stored and listed; starter code auto-excluded; reference sets per assignment; results are review signals (R-2) | 3 |
| INT-07 | Secure files | `.guides/secure` scripts invisible to students | Server-side secure store (R-6) | 2 |
| INT-08 | Block terminal / downloads | Hide terminal, disable download, revoke sudo | Layout and assignment flags (GDE-05, ASG-21, CRS-19) | 3–4 |
| INT-09 | Integrity case workflow | — (Codio leaves the decision to the teacher) | Spec S10: case with signals, reviewer decision, student notice, response, appeal; kept out of Passport and recruiter views | 3 |

### 7.11 AI — `AI`

| ID | Feature | Codio behaviour | SkillOS build | Ph |
|---|---|---|---|---|
| AI-01 | Virtual coach | Chatbot panel with enabled assistants: **Summarize prompt** (page → enumerated steps), **Error augmentation** (explain a pasted error), **Next-step hint**; only error help when there is no guide; Codio says it is Claude-powered with no PII stored at the provider; up/down votes | Coach panel in workspace and guide; same three assistants; context = current page + student's own files + error, **never** hidden tests, solutions or teacher-only blocks (R-6); student identity removed before provider calls; votes stored; source references shown (Spec S05) | 2 |
| AI-02 | Coach settings | Per assignment, per course (course-level enable can't be undone per assignment), bulk via CSV | Assignment AI policy (R-8): Unrestricted / Hints only / Disabled + which assistants; course defaults; bulk via ASG-31 | 2 |
| AI-03 | Coach logs | Export course coach logs | `CoachInteraction {AttemptId, Assistant, PromptTemplateVersion, Model, TokensIn/Out, Vote, CreatedAt}`; export (ANL) | 2 |
| AI-04 | LLM providers | Org adds keys: OpenAI, Anthropic, Azure OpenAI, vLLM, Deepinfra, or custom (endpoint, key, header or query auth, auth template, env var names injected into boxes); or request Codio-provided keys | `LlmProvider {OrganizationId, Kind, Endpoint, SecretRef (Key Vault), AuthTemplate, EnvVarNames}`; Techlearns-managed default provider. Keys injected into L3 sandboxes as env vars only when the course enables them | 3 |
| AI-05 | Course LLM limits & usage | Per-student limits; students over limit appear in a reset list (restart box after reset); usage daily/weekly/monthly/annual/total + top 10; TAs can view and reset | `LlmBudget {Scope (Org/Course/Student), Period, Tokens|Cost}` enforced in AiGateway; usage ledger (Spec §18.3 `UsageLedger`); reset is audited | 3 |
| AI-06 | Custom assistants | JS extension from a GitHub template repo (`metadata.json`: name, type helper, user_type learner/instructor/all, component; `index.js`); create a release; deploy to org; enable per course; can use own LLM | Extensions run in a **sandboxed iframe** with a narrow postMessage API (context in, message out); installed from a reviewed release; org-scoped; course enable. LLM calls go through AiGateway, so budgets and logging still apply | 5 |
| AI-07 | Prompt management | Org stores prompts with IDs `[A-Z0-9_]`; variables (open page, open file, error…), instructor-view files (incl. secure), starter code; wildcards; used by custom assistants | `PromptTemplate {OrganizationId, Key, Version, Body, Variables}`; instructor-view variables only resolve in instructor-facing assistants (R-6) | 5 |
| AI-08 | AI authoring | Content drafts (GDE-17), assessment generation (ASM-18), rubric generation (ASM-10) | One authoring surface, all outputs as drafts in the Spec F08 approval pipeline | 3 |
| AI-09 | AI policy evidence | — | Each attempt stores the AI mode in force and the student's assistance declaration (Spec S05) | 2 |

### 7.12 Analytics, dashboards and exports — `ANL`

| ID | Feature | Codio behaviour | SkillOS build | Ph |
|---|---|---|---|---|
| ANL-01 | Learning insights | Course / module / assignment / student insight views (US higher-ed only) | Dashboards per Spec D02 with denominators, sample size and freshness shown | 3 |
| ANL-02 | Student view for teachers | Student list, sortable, tags, open work | Student status record (Spec D01): timeline + skill view, interventions | 2 |
| ANL-03 | Assignment CSV | Student name parts, username, hashed id, email, right/wrong count, answered, points/max, time spent, final grade, comments, teacher/assessments/script grade, override, extra credit, created, completed (+ all completion times), LTI id, **behavior insight count**, and per assessment `_Correct`, `_Answer`, `_Attempts` | Same columns where data exists; generated server-side with permission re-check | 1 |
| ANL-04 | Assignment data export | Zip of each student's workspace + CSV; emailed when ready; kept 6 months | Export job; Blob; SAS link by notification; 6-month retention | 3 |
| ANL-05 | Coursework export | Whole course incl. workspaces; emailed link valid 7 days; inactive > 90 d excluded | Export job; 7-day link | 3 |
| ANL-06 | Student export | One student's course data | Export job | 3 |
| ANL-07 | Assessment data export | Chosen assignments → CSV of assessment results | Export job | 2 |
| ANL-08 | Course access data | Access log export | From `ActivityLog` + session events | 3 |
| ANL-09 | Course content exports | Guide PDF; course sources; **course blueprint export/import** (structure) | PDF (GDE-18); blueprint = JSON of modules, assignments, settings, guides, assessments (no student data); import creates a new course | 4 |
| ANL-10 | LTI export | Assignment launch URLs | See LMS-07 | 5 |

### 7.13 Notifications — `NTF`

All via `INotificationHubService` (in-app + email; Liquid templates in the database).

| ID | Feature | Codio behaviour | SkillOS build | Ph |
|---|---|---|---|---|
| NTF-01 | Automated reminders | Per course: Not started / Incomplete / Started-and-incomplete, sent N before due date or closing date; reply-to address; editable template with tags (student, assignment, course, course link, assignment link, feedback link) | `CourseReminderRule {Kind, Offset, Anchor (Due|Close), ReplyTo, TemplateKey}`; Hangfire scheduled; Liquid variables with the same meanings | 2 |
| NTF-02 | New feedback / new comment | Email when feedback or a code comment is available | Hub events `feedback.available`, `comment.created` | 2 |
| NTF-03 | Regrade request emails | All teachers or a custom list | Hub template + recipient setting (GRD-13) | 2 |
| NTF-04 | Autograde failure emails | Teachers or a custom list | GRD-14 | 2 |
| NTF-05 | Parent → child update notice | Banner in child courses + sent history | CRS-13 | 4 |
| NTF-06 | Export ready | Email with link | ANL exports | 3 |
| NTF-07 | Invitations | Org/course invites | ORG-03, CRS-02 | 0–1 |

### 7.14 LMS integration — `LMS` (Spec puts LTI in R3)

| ID | Feature | Codio behaviour | SkillOS build | Ph |
|---|---|---|---|---|
| LMS-01 | LTI 1.3 | OIDC login, signed JWT, JWKS; platform registration (manual, JSON paste, JSON URL); **dynamic registration**; Canvas/Blackboard/D2L/Moodle/Schoology guides | LTI 1.3 tool: `LtiPlatform {Issuer, ClientId, DeploymentIds, AuthUrl, TokenUrl, JwksUrl}`, tool keys in Key Vault; dynamic registration endpoint | 5 |
| LMS-02 | Deep linking | Pick Codio assignments from the LMS | LTI Deep Linking response with assignment launch links | 5 |
| LMS-03 | Grade passback | Percentage of points. Modes `GRADE_RELEASE` (default), `ALWAYS`, `CHANGED`; feedback URL (course teachers + student by default; "provide feedback link" makes it public-by-URL) | LTI AGS score publish per mode; feedback link always permission-checked (no public-by-URL option) | 5 |
| LMS-04 | Accounts from LMS | First launch: match by email, create user, carry LMS role; afterwards match by LMS user id; a separate account is created even if the email exists; anonymous students supported; set a password later to log in directly | `LtiUserLink {PlatformId, LmsUserId, UserId}`. **Our call:** link to the existing verified account when the email matches and is verified, rather than creating a duplicate (Spec §3.1 forbids duplicates without verified merge) | 5 |
| LMS-05 | Course mapping | Course LMS URL; enrol-only link; open an assignment directly (custom params); destination page; hide not-started assignments; filter learners for mentors | `LtiResourceLink {CourseId, AssignmentId?}`; NRPS roster sync (spec R3 roster roles) | 5 |
| LMS-06 | LTI course copy | Copy mapping when the LMS course is copied (1.1 and 1.3) | Map by `context_id` history claim | 6 |
| LMS-07 | Export LTI settings | Assignment URLs list | Export endpoint | 5 |
| LMS-08 | Common Cartridge | Export course as Common Cartridge for LMS import | CC 1.3 export job | 6 |
| LMS-09 | LTI 1.1 + LTI App | Key/secret; Canvas app centre (US only) | **Not built** unless a customer needs it (1.1 is legacy) | — |
| LMS-10 | Google Classroom | Link course; account creation | Google Classroom API (we already have Google OAuth) | 6 |
| LMS-11 | GitHub Classroom import | Added May 2026, removed Sept 2026 (API sunset) | **Not built** (GitHub Classroom retired, Spec §4.3) | — |

### 7.15 Billing — `BIL`

| ID | Feature | Codio behaviour | SkillOS build | Ph |
|---|---|---|---|---|
| BIL-01 | Trial mode | Org in trial cannot enrol students (manual or LMS) | `Organization.Status = Trial` gate on enrolment | 1 |
| BIL-02 | Institution pay | Students count, start date, promo code (new users only), PO number, billing email, semester/annual plan → invoice or quote by email; invoice history; pay link | `Subscription {Plan, Seats, Term, StartsAt}`, `Invoice`, `Quote`; PDF invoice via Notification hub; payment gateway (§11) | 6 |
| BIL-03 | Student pay | Switch org to student pay; paywall when a student opens their first assignment | Per-student entitlement + paywall at first assignment open | 6 |
| BIL-04 | Bookstore access codes + portal | Bookstores sign up, place orders and receive access codes students redeem | `AccessCode` batches + reseller portal | 6 |
| BIL-05 | Usage-based add-ons | Gigaboxes, VMs, sandboxes bought as concurrent units | Metering of compute, storage, AI tokens, sandbox minutes (Spec §22.4) into `UsageLedger`; quotas | 5 |

### 7.16 Platform extensibility — `EXT`

| ID | Feature | Codio behaviour | SkillOS build | Ph |
|---|---|---|---|---|
| EXT-01 | Webhooks | Org registers a URL; test ping on create; requests signed as JWT verifiable with Codio's JWKS; **no retries** (pull missed events via API) | `WebhookSubscription {OrganizationId, Url, Events[], SecretRef}`; signed (JWT via our JWKS) with replay protection; **retries with backoff** + dead-letter + replay (Spec §19.1); event catalogue = Spec §19.1 events + course events | 4 |
| EXT-02 | Publish via GitHub Actions | API integration (client id/secret) used by a GitHub Action to publish an assignment on merge | Org API clients (client-credentials) + `POST /api/assignments/{id}/versions` from CI; sample workflow | 5 |
| EXT-03 | Public API | Event API (`loadEvents`), assignment publish | Versioned public API scoped by org API client | 5 |
| EXT-04 | Support | Support dialog, community, HAR guidance | Help panel with course/org contact URLs; support tickets out of scope | 2 |

### 7.17 Compliance and accessibility — `ACC`

| ID | Feature | Codio behaviour | SkillOS build | Ph |
|---|---|---|---|---|
| ACC-01 | Accessibility | WCAG 2 AA student experience; dyslexia theme | WCAG 2.2 AA on key journeys with real testing (Spec §17.3, A16) | 1+ |
| ACC-02 | Privacy regimes | GDPR, FERPA pages | Indian DPDP Act 2023 + GDPR for international; legal review before launch (Spec §20.2) | 1+ |
| ACC-03 | IP consent | ORG-10 | | 2 |

---

## 8. What we deliberately do not copy, or copy differently

| Codio item | Decision | Reason |
|---|---|---|
| Custom script injected into every page (ORG-14) | Replaced by webhooks + sandboxed extensions | Arbitrary JS with user context is an XSS/exfiltration channel |
| Guide "Scripts" paths (GDE-15) | Dropped | Same reason |
| Removing a student deletes their account (ORG-05) | Membership ends; account stays | Spec §1.1, P12, A17 |
| Teacher edits saved into student work | Scratch copy only | Spec F04 (R-4) |
| LLM Rubric *Autograde* on graded items | Preliminary until approved | Spec F09 (R-1) |
| Behavior Insights "Ignore cannot be undone" | Dismissal with reason, reversible by a reviewer | Spec S10 (R-2) |
| Feedback link readable by anyone with the URL (LMS-03) | Always permission-checked | Spec §3.2 |
| Webhooks with no retries | Retries + dead-letter + replay | Spec §19.1 |
| Stacks snapshotted from a live box | Images built from versioned definitions | Spec S07 needs a digest, limits and network policy |
| Parameterized assessments | Not built | Deprecated by Codio itself |
| GitHub Classroom import | Not built | GitHub Classroom retired (Spec §4.3) |
| LTI 1.1 / LTI App | Not built unless a customer requires it | Legacy, US-only app store |
| SSH client, desktop app | Not built | No SkillOS use case identified |
| Leaderboard as a performance ranking | Course-private "course points" board, separate from skill levels | Spec S06, H04 |

## 9. Where SkillOS goes past Codio (not specified here)

These spec modules have no Codio counterpart and keep their own specifications: competency
catalogue and syllabus mapping (F01), evidence service and Skill Passport (P01–P13), credentials and
verification, team projects with tickets and contribution evidence (S11 — reuses COL), corporate
simulation (S12), industry experience records (S13), hackathons and the Future Skills League
(H01–H04), recruiter portal (C01–C03). Every grade released by the features in §7 must emit the
outbox event those modules consume, so they can be built later without reworking grading.

## 10. Phasing

Each phase ends with something a campus can use. Phase numbers are used in the **Ph** columns above.
Alignment to spec releases is shown; where Codio parity runs ahead of a spec release, the spec's
release gate still applies before the feature is offered to campuses.

| Phase | Theme | Main IDs | Spec release |
|---|---|---|---|
| **0 — Foundations** | Organizations, membership, scope authorizer, new MenuTypes/roles + seed grants, invitations, outbox, audit events | ORG-01..05, IDN-01, NTF-07 | R1 |
| **1 — Courses, content, non-code assessment, grading** | Courses, modules, assignments + versions, core settings (duration, visibility, pin, complete), Guides without IDE actions, MCQ / fill-blanks / free text / grade book, progress page, grade weights, rubric templates, grading screen + queue, override, release, assignment CSV, test students, trial gate | CRS-01..05, 08, 09, 11, 16; ASG-01..13, 19, 27–28, 32; GDE-01..03, 09, 10, 16, 19; ASM-01..03, 09, 13, 19; GRD-01..06, 10, 15; ANL-03; ORG-06, 07, 11; IDN-04, 05; BIL-01; ACC-01, 02 | R1 |
| **2 — Code assessment, integrity basics, coach** | L0 editor + L1 judge; standard/advanced code tests, Parsons, free-text autograde; telemetry + code playback; code comments; penalties, prerequisites, regrade requests, rerun tests; exam proctoring; AI coach with AI policy; automated reminders; freeze code + solution templating | ASM-04..07; WSP-02, 03; INT-01, 02, 05, 07; COL-08; ASG-14, 15, 17, 18, 20, 22, 30; GRD-07..09, 11..14, 16; AI-01..03, 09; NTF-01..04; GDE-04, 08, 11..13, 15; ANL-02, 07; CRS-10, 17; ORG-08..10; EXT-04; ACC-03 | R1 |
| **3 — Collaboration, AI authoring, question banks, integrity review** | Pair-programming groups, driver/navigator, A/V chat, presence; team projects (spec S11); question banks + random assessments; LLM rubric / free text with approval; AI generation pipeline; behavior insights + player; plagiarism (Dolos); integrity cases; gamification; bulk updates; exports; insights | COL-01..07, 10; QB-01..04; ASM-08, 10..12, 16, 18, 20; AI-04, 05, 08; INT-03, 04, 06, 08, 09; CRS-06, 07, 20, 21; ASG-21, 23, 29, 31; GDE-14, 17, 18; ANL-01, 04..06, 08; ORG-13; IDN-06; NTF-06 | R1 → R2 |
| **4 — Full workspaces and course reuse** | L3 sandboxes: terminal, preview, git, persistent workspaces, environment templates, lab templates, common storage, copy-workspace, revoke sudo; page layouts and IDE actions in Guides; clone/share/parent–child courses; catalogue; webhooks; SSO groundwork; personal projects | WSP-01, 04, 05, 08, 13, 15, 16, 22; GDE-05..07; CRS-12..14, 18, 19; ASG-04, 16; COL-09; EXT-01; IDN-07, 08; ANL-09; ORG-12; NTF-05 | R2 |
| **5 — Institutional scale** | LTI 1.3 + deep linking + AGS + NRPS; SAML SSO; Smart Import; debugger, LSP, Jupyter + nbgrader, GUI output, VS Code; resource classes + warm pools; BYO LLM keys at scale, custom assistants, prompt management; public API + CI publishing; usage metering | LMS-01..05, 07; IDN-03; CRS-15; WSP-06, 07, 10..12, 14, 17, 20; ASG-24, 25; ASM-14, 17; QB-05; AI-06, 07; EXT-02, 03; BIL-05; ORG-15 | R2 → R3 |
| **6 — Commercial and heavy compute** | Billing (institution, student pay, access codes, bookstore portal); VMs; cloud sandboxes; LTI course copy; Common Cartridge; Google Classroom | BIL-02..04; WSP-18, 19; LMS-06, 08, 10 | R3 → R4 |

Spec §22.1 sizes the R1 pilot at 12–16 weeks with the stated team (2 FE, 2 BE, 1 infra, 1 QA). Phases 0–2 are that pilot. Estimates for later phases come with their implementation plans.

## 11. Decisions still open

1. **Organization scoping** (§5.1, R-10). The plan gives each course an `OrganizationId` foreign key and checks membership in handlers. There is no global tenant filter. Does this match the 2026-10-24 "campuses get their own logins" decision?
2. **Relationship to existing roadmaps.** `docs/FEATURE_IMPLEMENTATION_SPEC.md` and `docs/SKILLOS_BACKEND_ROADMAP_AND_SPECIFICATION.md` hold a different 8-phase order (arena and judge first, campus multi-tenancy in phase 6). Which one is the master?
3. **Execution provider** for L3 (Code Studio proposes E2B or Daytona) and its budget. Per-student persistent workspaces drive most of the running cost.
4. **Billing scope and payment gateway** (Phase 6). Are Codio's Student Pay and bookstore access codes wanted for Indian campuses, and through which gateway?

## 12. Calls made in this document (review these)

- Guides are stored as versioned structured data, not files in the workspace; import/export follows Codio's documented JSON format (§7.5).
- Execution is reached through the Code Studio levels L0–L4 rather than one container per student from day one (§6.2).
- Environment templates are built from versioned image definitions, not snapshotted from live boxes (WSP-13).
- Audio/video and chat use Azure Communication Services, already used for email (§6.4).
- Default AI provider is Anthropic via a single AiGateway; orgs may bring their own keys (§6.3, AI-04).
- LMS accounts link to an existing *verified* account with the same email instead of creating a duplicate (LMS-04).
- Proposed `ModuleType` numbers 4–15 for new areas (§5.1). They become primary keys once seeded.
- Items listed in §8 are not built or are built differently.
- Plagiarism uses Dolos (open source), the same engine Codio uses, run in the isolated execution pool.
