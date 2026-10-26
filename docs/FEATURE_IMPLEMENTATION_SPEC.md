# SkillOS™ Platform — Comprehensive Feature Implementation Specification

**Document Version:** 2.0.0 (Comprehensive Enterprise Edition)  
**Target Solution:** SkillOS (.NET 10 DDD Backend + Next.js 16 App Router Frontend)  
**Reference Platform:** `D:\cc` (Techlearns CodePlatform, Judgebox Sandbox & SkillOS Corporate Engine)  
**Status:** Approved for Implementation  
**Created:** 2026-10-26  

---

## 📑 Table of Contents

1. [Executive Summary & Vision](#1-executive-summary--vision)
2. [End-to-End System Architecture](#2-end-to-end-system-architecture)
3. [Module 1: SkillOS™ Corporate Workspace & Credentials Provisioning](#3-module-1-skillos-corporate-workspace--credentials-provisioning)
4. [Module 2: Corporate Engineering Simulations & Agile PR Review Engine](#4-module-2-corporate-engineering-simulations--agile-pr-review-engine)
5. [Module 3: Competitive Programming Arena & Problem Bank](#5-module-3-competitive-programming-arena--problem-bank)
6. [Module 4: Code Execution Sandbox Engine (Judgebox) & Plagiarism Detection](#6-module-4-code-execution-sandbox-engine-judgebox--plagiarism-detection)
7. [Module 5: Company-Specific Interview Preparation Tracks](#7-module-5-company-specific-interview-preparation-tracks)
8. [Module 6: Intensive Bootcamps & Cohort Upskilling Engine](#8-module-6-intensive-bootcamps--cohort-upskilling-engine)
9. [Module 7: Multi-Tenant Academic Campus & Cohort Governance](#9-module-7-multi-tenant-academic-campus--cohort-governance)
10. [Module 8: Learning Pathways, Courses & Interactive Checkpoints](#10-module-8-learning-pathways-courses--interactive-checkpoints)
11. [Module 9: Verified Skill Passport™ & Proof-of-Work Telemetry](#11-module-9-verified-skill-passport--proof-of-work-telemetry)
12. [Module 10: Capstone Projects, Community Forum & Engineering Blogs](#12-module-10-capstone-projects-community-forum--engineering-blogs)
13. [Module 11: AI Technical Coach & Diagnostic Recommendations](#13-module-11-ai-technical-coach--diagnostic-recommendations)
14. [.NET 10 DDD Architecture & Directory Blueprint](#14-net-10-ddd-architecture--directory-blueprint)
15. [Next.js 16 Frontend (skillos-web) Module Blueprint](#15-nextjs-16-frontend-skillos-web-module-blueprint)
16. [Phased Implementation Roadmap & Milestone Matrix](#16-phased-implementation-roadmap--milestone-matrix)

---

## 1. Executive Summary & Vision

SkillOS™ is the core competitive platform of Techlearns. It fundamentally re-architects technical learning by merging an **automated corporate simulation environment** with a **high-performance competitive coding arena** (LeetCode / CodeChef caliber) and a **verifiable proof-of-work credentialing protocol**.

Traditional platforms rely on passive video consumption and isolated toy exercises. SkillOS™ immerses learners into an enterprise workflow:
1. **Automated Corporate Provisioning**: Upon enrollment, learners receive a corporate employee ID (`TL-2026-DEV-xxxx`), a company email alias (`first.last@techlearns.corp`), access to an enterprise GitHub organization team, branch-protected starter repositories, an Atlassian Jira agile board, and a cloud web IDE.
2. **Agile Engineering Simulations**: Learners work on realistic Jira backlog tickets, implement enterprise features, submit GitHub Pull Requests, and undergo automated CI/CD code quality reviews.
3. **Competitive Arena**: High-performance problem solving with Problem of the Day (POTD), virtual contests, and live leaderboards.
4. **Isolated Sandbox (Judgebox)**: High-speed, secure, multi-language execution runner (C++, Java, Python, JavaScript, C) running in isolated Docker sandboxes with AST plagiarism detection.
5. **Verified Skill Passport™**: A tamper-evident digital profile cryptographically linking real problem verdicts, merged PRs, static analysis scores, and sprint velocity for employers.

---

## 2. End-to-End System Architecture

```mermaid
graph TD
    User([Learner / Candidate]) -->|HTTPS| WebClient[Next.js 16 Frontend Client - skillos-web]
    Recruiter([Recruiter / Employer]) -->|HTTPS| WebClient
    Faculty([Campus Faculty / Admin]) -->|HTTPS| WebClient

    subgraph Frontend [skillos-web: Next.js 16 App Router]
        WebClient --> AuthViews[Auth: Sign In, Sign Up, Forgot Password]
        WebClient --> CommandDock[Corporate Workspace & Command Dock]
        WebClient --> SimUI[Simulations & Sprint Jira Board]
        WebClient --> ArenaUI[Competitive Arena & Monaco Editor]
        WebClient --> ContestUI[Contests & Live Leaderboard]
        WebClient --> PrepUI[Company Interview Prep Tracks]
        WebClient --> BootcampsUI[Bootcamps & Cohorts]
        WebClient --> CampusUI[Campus Multi-Tenant Governance]
        WebClient --> PassportUI[Public Skill Passport Profile]
    end

    WebClient -->|FastEndpoints / REST API| NetApi[SkillOS.Api - .NET 10 Host]

    subgraph Backend [.NET 10 Clean Architecture Solution]
        NetApi --> IdentitySlice[Features/Users & Features/Registration]
        NetApi --> WorkspaceSlice[Features/SkillOsWorkspace]
        NetApi --> SimulationSlice[Features/Simulations]
        NetApi --> ProblemSlice[Features/Problems & Features/Submissions]
        NetApi --> ContestSlice[Features/Contests]
        NetApi --> InterviewSlice[Features/InterviewPrep]
        NetApi --> BootcampSlice[Features/Bootcamps]
        NetApi --> CampusSlice[Features/Institutions & Features/Batches]
        NetApi --> CourseSlice[Features/Courses]
        NetApi --> PassportSlice[Features/SkillPassport]
        NetApi --> AiCoachSlice[Features/AiCoach]

        WorkspaceSlice --> GHService[GitHub API Client]
        WorkspaceSlice --> JiraService[Atlassian Jira Client]
        
        ProblemSlice --> RedisQ[(Redis / Hangfire Job Queue)]
        SimulationSlice --> RedisQ
    end

    RedisQ --> JudgeboxWorker[Judgebox Execution Service]

    subgraph Execution Sandbox [Judgebox Docker Microservice]
        JudgeboxWorker --> DockerRunner[Container Isolation Engine]
        DockerRunner --> Runners[C++ / Java / Python / JS / C Runners]
        JudgeboxWorker --> ASTDetector[AST Plagiarism Engine]
    end

    NetApi --> Postgres[(PostgreSQL 16 - ApplicationDbContext)]
    NetApi --> BlobStore[(Azure Blob / S3 Storage)]
```

---

## 3. Module 1: SkillOS™ Corporate Workspace & Credentials Provisioning

### 3.1 Overview
Automates the immediate provisioning of corporate enterprise identity, tools, and repositories for every enrolled student.

### 3.2 Key Capabilities
- **Corporate ID & Identity**:
  - Deterministic corporate ID generation: `TL-[YEAR]-[TRACK]-[RANDOM_4_DIGITS]` (e.g., `TL-2026-DEV-8492`, `TL-2026-AI-1042`).
  - Simulated corporate email alias: `firstname.lastname@techlearns.corp`.
  - Digital employee badge with interactive flip view, holographic badge border, and QR code verification.
- **Enterprise GitHub Provisioning**:
  - Automatically invites student to the organization team: `@techlearns-cel/sprint-[track]`.
  - Forks or branches starter repository into student repository: `github.com/techlearns-cel/[corporate-id]-[repo-name]`.
  - Applies automated branch protection rules (`main` requires PR, linear history, minimum 1 passing review).
- **Atlassian Jira Agile Workspace**:
  - Provisions user account on Jira Cloud.
  - Seeds student sprint board with starter epics, user stories, and bug backlog tickets.
- **In-Browser Cloud Web IDE**:
  - Single-click launcher into an isolated web container IDE pre-configured with project runtimes, linters, and debuggers.

### 3.3 Domain Models (.NET 10 EF Core)
- **`SkillOsWorkspace`**:
  - `Id` (Guid, PK)
  - `UserId` (Guid, FK to User, unique)
  - `CorporateId` (string, unique, indexed)
  - `CorporateEmail` (string)
  - `Track` (string: `FULLSTACK_DOTNET`, `FULLSTACK_REACT_NODE`, `AI_ML`, `DEVOPS_CLOUD`)
  - `GitHubUsername` (string?)
  - `GitHubRepoUrl` (string?)
  - `GitHubTeamSlug` (string?)
  - `JiraUsername` (string?)
  - `JiraUserKey` (string?)
  - `CloudIdeUrl` (string?)
  - `PassportScore` (int, default: 0)
  - `PrsMerged` (int, default: 0)
  - `CodeQualityScore` (int, default: 0)
  - `Status` (`PENDING`, `PROVISIONING`, `ACTIVE`, `SUSPENDED`)
  - `ProvisionedAt`, `CreatedAt`, `UpdatedAt` (DateTime, UTC)

### 3.4 API Endpoints (FastEndpoints)
- `GET /api/skillos/workspace`: Fetches active user's workspace, credentials, tool links, and telemetry.
- `POST /api/skillos/provision`: Triggers asynchronous provisioning flow for the user's enrolled track.
- `GET /api/skillos/badge`: Returns digital badge metadata and signed verification payload.
- `POST /api/skillos/webhooks/github`: Webhook receiver for GitHub organization events (PR opened, review submitted, PR merged).

---

## 4. Module 2: Corporate Engineering Simulations & Agile PR Review Engine

### 4.1 Overview
Simulates enterprise Agile development sprints where students build real-world software features by picking tickets from a Jira-style board and submitting real GitHub Pull Requests.

### 4.2 Key Capabilities
- **Sprint Ticket Governance**:
  - Ticket types: `TASK`, `STORY`, `BUG`, `IMPROVEMENT`.
  - Priority levels: `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`.
  - Workflow states: `TODO` ➔ `IN_PROGRESS` ➔ `CODE_REVIEW` ➔ `TESTING` ➔ `DONE`.
  - Acceptance criteria and automated test specifications attached to each ticket.
- **Automated Pull Request Review Engine**:
  - Students link their GitHub PR URL against an active ticket.
  - Webhook intercepts PR commits and runs automated static analysis (ESLint, Roslyn analyzers, SonarQube rules).
  - Validates branch naming conventions (`feature/TL-104-user-auth`), commit message hygiene, and PR description template.
  - Verifies unit and integration test coverage thresholds.
  - Automatically marks ticket `DONE` and awards Skill Passport points upon passing CI and merging.

### 4.3 Domain Models (.NET 10 EF Core)
- **`SimulationTicket`**:
  - `Id` (Guid, PK)
  - `WorkspaceId` (Guid, FK)
  - `TicketKey` (string, e.g., `TL-101`)
  - `Title`, `Description` (text/markdown)
  - `IssueType` (`TASK`, `STORY`, `BUG`)
  - `Priority` (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`)
  - `Status` (`TODO`, `IN_PROGRESS`, `CODE_REVIEW`, `DONE`)
  - `StoryPoints` (int), `DueDate` (DateTime?)
- **`SimulationPrSubmission`**:
  - `Id` (Guid, PK)
  - `TicketId` (Guid, FK)
  - `UserId` (Guid, FK)
  - `PrUrl` (string), `PrNumber` (int), `BranchName` (string)
  - `Status` (`SUBMITTED`, `IN_REVIEW`, `CHANGES_REQUESTED`, `APPROVED`, `MERGED`)
  - `StaticAnalysisScore` (int), `TestsPassed` (int), `TestsTotal` (int)
  - `AutomatedFeedback` (text/json)

### 4.4 API Endpoints (FastEndpoints)
- `GET /api/simulations/tickets`: Fetches active sprint tickets filtered by status/priority.
- `POST /api/simulations/tickets`: Creates a custom ticket (Instructors/Admins).
- `PATCH /api/simulations/tickets/{id}/status`: Transitions ticket state on the Kanban board.
- `POST /api/simulations/tickets/{id}/submit-pr`: Submits a GitHub PR link for automated evaluation.
- `GET /api/simulations/tickets/{id}/reviews`: Fetches PR code review comments and static analysis diagnostics.

---

## 5. Module 3: Competitive Programming Arena & Problem Bank

### 5.1 Overview
A complete competitive programming suite matching LeetCode and CodeChef for practicing DSA, mastering algorithms, and competing in virtual contests.

### 5.2 Key Capabilities
- **Problem Bank**:
  - Detailed markdown problem statements, input/output formats, constraints, and hints.
  - Difficulty classification: `EASY`, `MEDIUM`, `HARD`.
  - Categorization tags: Arrays, Strings, Hash Tables, Two Pointers, Sliding Window, Trees, Graphs, Dynamic Programming, Greedy, Backtracking, Trie, Bit Manipulation, System Design.
  - Execution constraints: Time limit (1000ms - 5000ms), Memory limit (64MB - 512MB).
  - Code boilerplates and function signatures for C++, Java, Python, JavaScript, and C.
- **Problem of the Day (POTD)**:
  - Daily problem rotation with streak counters, calendar heatmaps, and streak freeze mechanics.
- **Test Case Suites**:
  - **Sample Test Cases**: Publicly visible with detailed input, output, and step-by-step explanations.
  - **Hidden Evaluation Test Cases**: Edge cases (empty inputs, integer overflow, maximum bounds) and high-scale stress test inputs.
- **In-Browser Monaco Code Editor**:
  - Syntax highlighting, auto-completion, bracket matching, dark mode themes.
  - Custom test case input runner ("Run Code" against sample inputs without consuming a submission).
  - Full submission evaluator ("Submit Code" against hidden test suite).
- **Contest Engine**:
  - Scheduled live contests and on-demand virtual contest replays.
  - Real-time scoreboard with ICPC/LeetCode penalty rules (score based on solved problems and cumulative time penalty for failed attempts).

### 5.3 Domain Models (.NET 10 EF Core)
- **`Problem`**:
  - `Id` (Guid, PK), `Slug` (string, unique), `Title` (string)
  - `Description` (text/markdown), `Difficulty` (`EASY`, `MEDIUM`, `HARD`), `Status` (`DRAFT`, `PUBLISHED`, `ARCHIVED`)
  - `TimeLimitMs` (int), `MemoryLimitMb` (int)
  - `Boilerplates` (JSON dictionary: language ➔ starter code template)
  - `Tags` (string array / JSON)
  - `AcceptedSubmissionsCount` (int), `TotalSubmissionsCount` (int)
- **`TestCase`**:
  - `Id` (Guid, PK), `ProblemId` (Guid, FK)
  - `Input` (text), `ExpectedOutput` (text)
  - `IsSample` (bool), `OrderIndex` (int), `Explanation` (text?)
- **`Submission`**:
  - `Id` (Guid, PK), `UserId` (Guid, FK), `ProblemId` (Guid, FK), `ContestId` (Guid, FK, optional)
  - `Language` (`CPP`, `JAVA`, `PYTHON`, `JAVASCRIPT`, `C`)
  - `Code` (text)
  - `Status` (`QUEUED`, `PROCESSING`, `COMPLETED`, `FAILED`)
  - `Verdict` (`ACCEPTED`, `WRONG_ANSWER`, `TIME_LIMIT_EXCEEDED`, `MEMORY_LIMIT_EXCEEDED`, `RUNTIME_ERROR`, `COMPILATION_ERROR`, `SYSTEM_ERROR`)
  - `ExecutionTimeMs` (int), `MemoryUsedKb` (int)
  - `FailedTestCaseNumber` (int?), `CompilerOutput` (text?)
- **`Contest`**:
  - `Id` (Guid, PK), `Slug` (string, unique), `Title` (string), `Description` (text)
  - `StartTime`, `EndTime` (DateTime, UTC), `DurationMinutes` (int)
  - `Status` (`UPCOMING`, `ACTIVE`, `COMPLETED`)
- **`ContestParticipant`** & **`LeaderboardEntry`**:
  - Tracks registrations, rank, total score, and penalty minutes.

### 5.4 API Endpoints (FastEndpoints)
- `GET /api/problems`: Paginated problem list with multi-filter (difficulty, tags, solved status, search).
- `GET /api/problems/{slug}`: Problem statement, boilerplates, and public sample test cases.
- `POST /api/problems/{slug}/run`: Quick test run against custom or sample inputs.
- `POST /api/problems/{slug}/submit`: Formal submission to the Judgebox queue.
- `GET /api/submissions/{id}`: Live polling or SSE streaming of submission execution verdict.
- `GET /api/problems/potd/today`: Fetches today's Problem of the Day challenge and streak status.
- `GET /api/contests`: Lists upcoming, ongoing, and past contests.
- `POST /api/contests/{id}/register`: Registers active user for a contest.
- `GET /api/contests/{id}/leaderboard`: Fetches live contest standings.

---

## 6. Module 4: Code Execution Sandbox Engine (Judgebox) & Plagiarism Detection

### 6.1 Overview
An isolated, secure worker microservice that compiles and executes untrusted student code inside locked-down Docker containers with millisecond precision and resource isolation.

### 6.2 Key Capabilities
- **Multi-Language Runtimes**:
  - C++ (GCC 14 / Clang 18 with `-O2` optimization).
  - Java (OpenJDK 21 LTS).
  - Python (Python 3.12 with PyPy fallback).
  - JavaScript / TypeScript (Node.js 22 LTS).
  - C (GCC 14 / C17 standard).
- **Kernel-Level Sandboxing & Security Constraints**:
  - **Zero Network**: `--network none` (prevents external communication, sockets, port binding).
  - **Unprivileged Execution**: Runs as non-root user `sandbox:sandbox` with no `sudo` or capability rights (`--cap-drop=ALL`).
  - **Resource Capping**: Hard memory limits (`--memory 256m`, `--memory-swap 256m`), CPU quotas (`--cpus 1.0`).
  - **Process Isolation**: Process limit `--pids-limit 64` (neutralizes fork-bombs).
  - **Ephemeral Storage**: Read-only root filesystem with a small, size-limited tmpfs mount (`--tmpfs /tmp:rw,noexec,nosuid,size=32m`).
- **Plagiarism Detection Engine**:
  - Language-aware Abstract Syntax Tree (AST) tokenization (normalizes variable names, removes comments, standardizes loop constructs).
  - Winnowing fingerprinting algorithm to compute pairwise similarity percentages between contest submissions.
  - Automatically flags submissions exceeding similarity thresholds (e.g., >85%) for instructor audit.

---

## 7. Module 5: Company-Specific Interview Preparation Tracks

### 7.1 Overview
Curated company recruitment pipelines mimicking the exact hiring bars, interview stages, and problem distributions of premier tech companies (Google, Amazon, Microsoft, Meta, Uber, Netflix, etc.).

### 7.2 Key Capabilities
- **Company Profiles & Tracks**:
  - Company directory with logo, industry domain, hiring difficulty rating, and interview process breakdown.
- **Multi-Stage Interview Simulation**:
  - **Stage 1: Online Assessment (OA)**: Timed problem set with 2-3 algorithmic problems and strict anti-cheat tracking.
  - **Stage 2: Technical Round 1 (Data Structures & Algorithms)**: Deep-dive questions on graphs, DP, trees with time/space complexity analysis prompts.
  - **Stage 3: Technical Round 2 (Low-Level / System Design)**: Schema design, API contracts, caching strategies, and concurrency patterns.
  - **Stage 4: Behavioral & Leadership (STAR Method)**: Amazon Leadership Principles, Google Googlyness, behavioral scenario prompts.
- **Readiness Scoring**:
  - Company readiness percentage calculated from completed stages and algorithmic accuracy.

### 7.3 Domain Models (.NET 10 EF Core)
- **`CompanyTrack`**:
  - `Id` (Guid, PK), `Slug` (string, unique), `Name`, `LogoUrl`, `Difficulty` (`MEDIUM`, `HARD`, `FAANG`)
  - `Description` (text), `HiringProcessOverview` (text)
- **`InterviewStage`**:
  - `Id` (Guid, PK), `CompanyTrackId` (Guid, FK), `StageType` (`OA`, `TECHNICAL_DSA`, `SYSTEM_DESIGN`, `BEHAVIORAL`)
  - `Title`, `Description`, `OrderIndex` (int), `TimeLimitMinutes` (int)
- **`StageQuestion`**:
  - Links problems, system design prompts, or behavioral questions to an interview stage.
- **`UserCompanyProgress`**:
  - Tracks user's stage-by-stage completion, score, and overall readiness index.

### 7.4 API Endpoints (FastEndpoints)
- `GET /api/interview-prep/companies`: Lists company tracks with user progress and difficulty filters.
- `GET /api/interview-prep/companies/{slug}`: Fetches specific company track stages and question sets.
- `POST /api/interview-prep/stages/{id}/start`: Initiates a timed interview stage session.
- `POST /api/interview-prep/stages/{id}/submit`: Submits answers/code for stage assessment.

---

## 8. Module 6: Intensive Bootcamps & Cohort Upskilling Engine

### 8.1 Overview
Manages instructor-led or self-paced intensive technical bootcamps with weekly sprint syllabi, live video lecture schedules, mentor assignments, and milestone grading.

### 8.2 Key Capabilities
- **Bootcamp Programs**:
  - Tracks: Full-Stack Cloud Engineering, GenAI & LLM Applications, Cyber Security & DevSecOps, Distributed Systems.
  - Format: Full-time (12 weeks), Part-time (24 weeks).
- **Curriculum & Schedule**:
  - Week-by-week syllabus breakdown with reading materials, starter repos, and milestone checkpoints.
  - Integration with Zoom / Google Meet for live schedule links and recordings archive.
- **Mentorship & Office Hours**:
  - Mentor booking calendar for 1-on-1 code reviews and mock interviews.
- **Cohort Progress Telemetry**:
  - Instructors monitor cohort-wide completion rates, attendance, and at-risk student alerts.

### 8.3 Domain Models (.NET 10 EF Core)
- **`Bootcamp`**:
  - `Id` (Guid, PK), `Slug`, `Title`, `Tagline`, `CoverImageUrl`
  - `DurationWeeks` (int), `Level` (`BEGINNER`, `INTERMEDIATE`, `ADVANCED`)
  - `StartDate`, `EndDate` (DateTime, UTC), `EnrollmentCapacity` (int)
- **`BootcampWeek`**:
  - `Id` (Guid, PK), `BootcampId` (Guid, FK), `WeekNumber` (int), `Title`, `Objectives` (text)
- **`BootcampEnrollment`**:
  - `Id` (Guid, PK), `BootcampId`, `UserId`, `Status` (`ACTIVE`, `GRADUATED`, `DROPPED`), `ProgressPercentage` (int)

### 8.4 API Endpoints (FastEndpoints)
- `GET /api/bootcamps`: Lists active and upcoming bootcamps.
- `GET /api/bootcamps/{slug}`: Full bootcamp curriculum, instructors, and weekly syllabus.
- `POST /api/bootcamps/{id}/enroll`: Enrolls candidate into a bootcamp cohort.
- `GET /api/bootcamps/{id}/progress`: Fetches student's weekly milestone completion status.

---

## 9. Module 7: Multi-Tenant Academic Campus & Cohort Governance

### 9.1 Overview
Provides hierarchical B2B multi-tenancy for engineering colleges, universities, and enterprise training partners to govern student batches, assign mentors, and track academic metrics.

### 9.2 Key Capabilities
- **Institution Management**:
  - College directory with branding (name, logo, theme), authorized email domain constraints (`@college.edu`), and subscription tiers.
  - Multi-tier role-based access control: `INSTITUTION_DEAN`, `HOD`, `FACULTY`, `TEACHING_ASSISTANT`, `STUDENT`.
- **Cohort & Batch Management**:
  - Create and configure batches (e.g., *"2026 B.Tech CSE Section A"*, *"Enterprise AI Upskilling Cohort 3"*).
  - Assign faculty leads and mentors to batches.
- **Bulk CSV Roster Ingestion**:
  - Upload CSV roster containing Student Name, Email, Roll Number, and optional Phone Number.
  - Background Hangfire job parses CSV, creates user accounts, generates tokenized invitations, and triggers onboarding emails.
- **Institutional Analytics Dashboard**:
  - Real-time heatmaps of student problem-solving activity, PR velocity, leaderboard rankings, and batch-wise skill distribution.
- **Strict Data Isolation**:
  - Query filters enforce institutional boundaries; faculty cannot view or alter students belonging to other institutions.

### 9.3 Domain Models (.NET 10 EF Core)
- **`Institution`**:
  - `Id` (Guid, PK), `Code` (string, unique), `Name`, `Domain`, `LogoUrl`, `SubscriptionTier`
- **`InstitutionMembership`**:
  - `InstitutionId` (Guid, FK), `UserId` (Guid, FK), `Role` (`DEAN`, `FACULTY`, `STUDENT`)
- **`Batch`**:
  - `Id` (Guid, PK), `InstitutionId` (Guid, FK), `Name`, `GraduationYear` (int), `StudentLimit` (int)
- **`BatchStudent`**:
  - `BatchId` (Guid, FK), `UserId` (Guid, FK), `RollNumber` (string?), `EnrolledAt` (DateTime)
- **`BatchFaculty`**:
  - `BatchId` (Guid, FK), `UserId` (Guid, FK), `AssignedRole` (`LEAD_INSTRUCTOR`, `TA`)

### 9.4 API Endpoints (FastEndpoints)
- `GET /api/institutions`: Lists colleges (SuperAdmin view).
- `GET /api/institutions/{id}`: College profile, departments, and active batches.
- `POST /api/institutions/{id}/batches`: Creates a new batch.
- `POST /api/institutions/{id}/batches/{batchId}/roster/upload`: Asynchronous CSV roster upload.
- `GET /api/institutions/{id}/batches/{batchId}/analytics`: Batch-wide completion and problem-solving analytics.

---

## 10. Module 8: Learning Pathways, Courses & Interactive Checkpoints

### 10.1 Overview
Structured technical curricula combining instructional theory, rich video lessons, interactive knowledge checks, and auto-graded coding labs.

### 10.2 Key Capabilities
- **Hierarchical Course Structure**:
  - `Course` ➔ `Module` ➔ `Lesson` ➔ `Checkpoint` / `Lab`.
- **Interactive Lesson Content**:
  - Rich markdown articles with embedded code blocks, diagrams, and callouts.
  - Video streaming support (Vimeo / YouTube / HLS) with timestamped chapter markers.
  - Checkpoint quizzes with immediate automated feedback.
  - Integrated coding labs executing against sample test cases in the browser.
- **Progress Synchronization**:
  - Real-time progress updates tracking time spent, completed lessons, and certificate generation on 100% completion.

### 10.3 Domain Models (.NET 10 EF Core)
- **`Course`**:
  - `Id` (Guid, PK), `Slug`, `Title`, `Description`, `ThumbnailUrl`, `Difficulty`, `EstimatedHours` (int)
- **`CourseModule`**:
  - `Id` (Guid, PK), `CourseId`, `Title`, `Description`, `OrderIndex` (int)
- **`Lesson`**:
  - `Id` (Guid, PK), `ModuleId`, `Title`, `Type` (`ARTICLE`, `VIDEO`, `QUIZ`, `CODING_LAB`), `Content` (text/markdown), `VideoUrl` (string?), `OrderIndex` (int)
- **`LessonProgress`**:
  - `UserId`, `LessonId`, `IsCompleted` (bool), `CompletedAt` (DateTime?)

### 10.4 API Endpoints (FastEndpoints)
- `GET /api/courses`: Lists available courses with user enrollment status.
- `GET /api/courses/{slug}`: Course outline, modules, lessons, and total progress.
- `GET /api/courses/{slug}/lessons/{lessonId}`: Individual lesson content and media.
- `POST /api/courses/{slug}/lessons/{lessonId}/complete`: Marks lesson complete and recalculates module progress.

---

## 11. Module 9: Verified Skill Passport™ & Proof-of-Work Telemetry

### 11.1 Overview
The public, cryptographically verifiable proof of engineering competence issued to students. Replaces static, easily forged PDF certificates with a dynamic, live ledger of validated coding activity.

### 11.2 Key Capabilities
- **Real-Time Telemetry Metrics**:
  - **Verified PR Velocity**: Count and diff-volume of enterprise GitHub pull requests reviewed and merged.
  - **Code Quality Index**: Architectural hygiene, test coverage %, and static analysis scores.
  - **Algorithmic Rating**: Elo-style rating derived from contest performance and problem difficulty tiers (Easy/Medium/Hard).
  - **Sprint Reliability**: Agile ticket delivery on-time rate and attendance consistency.
- **Public Shareable Verification Profile**:
  - Route: `/passport/[corporateId]` (e.g., `skillos.techlearns.com/passport/TL-2026-DEV-8492`).
  - Digital employee badge QR code links directly to this tamper-evident profile.
  - Employer portal view showcasing verified code submissions, live Git commits, and architecture badges.

### 11.3 Domain Models (.NET 10 EF Core)
- **`SkillPassport`**:
  - `Id` (Guid, PK), `UserId` (Guid, FK, unique), `CorporateId` (string, unique)
  - `OverallScore` (int), `AlgorithmicRating` (int), `CodeQualityScore` (int)
  - `PrsMergedCount` (int), `ProblemsSolvedCount` (int), `ContestsParticipatedCount` (int)
  - `SkillRadar` (JSON: DataStructures, Algorithms, SystemDesign, CleanCode, DevOps, Concurrency)
  - `VerifiedBadges` (JSON array: BadgeName, Issuer, IssuedAt, VerificationHash)
  - `LastSyncedAt` (DateTime, UTC)

### 11.4 API Endpoints (FastEndpoints)
- `GET /api/passport/me`: Active user's passport telemetry and breakdown.
- `GET /api/passport/{corporateId}/public`: Publicly accessible verification endpoint for recruiters.
- `POST /api/passport/refresh`: Triggers telemetry recalculation against recent submissions and PRs.

---

## 12. Module 10: Capstone Projects, Community Forum & Engineering Blogs

### 12.1 Overview
Promotes collaborative learning and software engineering portfolio development through industry-grade capstone projects, technical blogs, and community forums.

### 12.2 Key Capabilities
- **Capstone Projects**:
  - Multi-milestone team or individual full-stack projects evaluated against real Git repositories.
  - Architecture milestone reviews, API contracts, deployment URLs, and mentor evaluations.
- **Engineering Blogs**:
  - Students and instructors write and publish technical articles with Markdown, syntax highlighting, and tags.
  - Social interactions: Claps, bookmarks, comments, and author follows.
- **Community Discussion Forum**:
  - Categorized discussion channels: General, DSA Help, Web Dev, System Design, Career & Placements.
  - Upvoting, accepted solutions, and reputation points.

### 12.3 Domain Models (.NET 10 EF Core)
- **`StudentProject`** & **`ProjectMilestone`**:
  - Tracks capstone specifications, repository URLs, deployment links, and mentor review grades.
- **`BlogPost`** & **`BlogComment`**:
  - Rich markdown publishing, view counts, claps, and tags.
- **`CommunityPost`** & **`CommunityComment`**:
  - Forum threads, tags, upvotes, and verified answers.

### 12.4 API Endpoints (FastEndpoints)
- `GET /api/projects`: Capstone catalog and enrolled projects.
- `POST /api/projects/{id}/milestones/{milestoneId}/submit`: Submits milestone deliverables (PR link + live demo URL).
- `GET /api/blogs`: Published engineering blog articles.
- `POST /api/blogs`: Publishes a new engineering article.
- `GET /api/community/threads`: Community discussions with tag and sort filters.

---

## 13. Module 11: AI Technical Coach & Diagnostic Recommendations

### 13.1 Overview
An intelligent tutoring and diagnostic assistant that identifies student coding weaknesses and provides personalized learning roadmaps.

### 13.2 Key Capabilities
- **Automated Failure Diagnostics**:
  - When a student receives multiple `TIME_LIMIT_EXCEEDED` or `WRONG_ANSWER` verdicts, the AI Coach analyzes the code submission to pinpoint algorithmic bottlenecks without giving away the full answer.
  - Offers Socratic hints (e.g., *"Consider whether an $O(N \log N)$ sorting step eliminates the nested $O(N^2)$ loop"*).
- **Personalized Problem Recommendations**:
  - Analyzes the student's Skill Radar to recommend problems in weak areas (e.g., Dynamic Programming or Graph traversals).
- **Diagnostic Skill Assessment**:
  - 15-minute diagnostic quiz upon initial onboarding to benchmark initial skill level.

### 13.3 Domain Models (.NET 10 EF Core)
- **`AiCoachConversation`** & **`AiCoachMessage`**:
  - Tracks student-to-AI tutoring chat sessions linked to specific problem submissions.
- **`StudentDiagnostic`**:
  - Diagnostic test results, baseline skill ratings, and recommended pathway.

### 13.4 API Endpoints (FastEndpoints)
- `POST /api/ai-coach/hint`: Requests Socratic hint for a specific failed submission.
- `GET /api/ai-coach/recommendations`: Fetches personalized problem and lesson recommendations.
- `POST /api/ai-coach/diagnostics/submit`: Submits initial diagnostic assessment.

---

## 14. .NET 10 DDD Architecture & Directory Blueprint

All features will be implemented into the active .NET 10 solution following strict Clean Architecture and Vertical Slice patterns:

```
c:\Users\pauls\Desktop\skillos\
├── SkillOS.Domain/
│   ├── Common/ (BaseEntity, IAggregateRoot, Result)
│   ├── Entities/
│   │   ├── SkillOsWorkspace.cs
│   │   ├── SimulationTicket.cs
│   │   ├── SimulationPrSubmission.cs
│   │   ├── Problem.cs
│   │   ├── TestCase.cs
│   │   ├── Submission.cs
│   │   ├── Contest.cs
│   │   ├── ContestParticipant.cs
│   │   ├── CompanyTrack.cs
│   │   ├── InterviewStage.cs
│   │   ├── Bootcamp.cs
│   │   ├── BootcampEnrollment.cs
│   │   ├── Institution.cs
│   │   ├── Batch.cs
│   │   ├── BatchStudent.cs
│   │   ├── Course.cs
│   │   ├── CourseModule.cs
│   │   ├── Lesson.cs
│   │   ├── SkillPassport.cs
│   │   ├── StudentProject.cs
│   │   ├── BlogPost.cs
│   │   └── CommunityPost.cs
│   └── Enum/
│       ├── ProblemDifficulty.cs
│       ├── SubmissionVerdict.cs
│       ├── ExecutionLanguage.cs
│       ├── WorkspaceStatus.cs
│       └── TicketStatus.cs
├── SkillOS.Persistance/
│   ├── Configurations/ (EF Core fluent mappings with snake_case table/column names)
│   │   ├── SkillOsWorkspaceConfiguration.cs
│   │   ├── ProblemConfiguration.cs
│   │   ├── SubmissionConfiguration.cs
│   │   └── ...
│   ├── Repositories/ (Scrutor-registered repository implementations)
│   └── ApplicationDbContext.cs (DbSet registrations and UTC conversions)
├── SkillOS.Services/
│   ├── External/
│   │   ├── GitHub/ (IGitHubProvisioningService)
│   │   ├── Jira/ (IJiraProvisioningService)
│   │   └── Judgebox/ (IJudgeboxClient)
│   └── Errors/ (ErrorCodes catalog entries)
├── SkillOS.Api/
│   └── Features/ (Vertical Slices: Command/Query, DTO, Endpoint, Validator)
│       ├── SkillOs/
│       ├── Simulations/
│       ├── Problems/
│       ├── Submissions/
│       ├── Contests/
│       ├── InterviewPrep/
│       ├── Bootcamps/
│       ├── Institutions/
│       ├── Batches/
│       ├── Courses/
│       ├── Passport/
│       ├── Community/
│       └── AiCoach/
└── SkillOS.Background.Executor/
    └── Jobs/ (Hangfire workers for submission processing, bulk invites, telemetry sync)
```

---

## 15. Next.js 16 Frontend (skillos-web) Module Blueprint

The web application follows the strict three-tier architecture (`app → features → lib`), leveraging `react-icons`, Sonner toasts, and Tailwind CSS:

```
skillos-web/src/
├── app/ (Thin route files + metadata)
│   ├── (authenticated)/
│   │   ├── workspace/page.tsx               ➔ Corporate Workspace & Command Dock
│   │   ├── simulations/page.tsx             ➔ Agile Sprint Jira Board & PR Submissions
│   │   ├── arena/page.tsx                   ➔ Problem Directory & POTD
│   │   ├── arena/[slug]/page.tsx            ➔ Monaco Code Editor + Test Console
│   │   ├── contests/page.tsx                ➔ Active Contests & Standings
│   │   ├── interview-prep/page.tsx          ➔ Company Interview Tracks
│   │   ├── interview-prep/[slug]/page.tsx   ➔ Multi-stage interview view
│   │   ├── bootcamps/page.tsx               ➔ Bootcamps Catalog
│   │   ├── bootcamps/[slug]/page.tsx        ➔ Weekly Syllabus & Live Schedules
│   │   ├── pathways/page.tsx                ➔ Courses & Curriculum
│   │   ├── pathways/[slug]/[lessonId]/      ➔ Lesson Player & Coding Lab
│   │   ├── admin/institutions/              ➔ Campus Directory & Batch Management
│   │   ├── projects/page.tsx                ➔ Capstone Projects
│   │   ├── blog/page.tsx                    ➔ Engineering Blogs
│   │   └── community/page.tsx               ➔ Community Forum
│   └── passport/[corporateId]/page.tsx      ➔ Public Verified Skill Passport Profile
└── features/
    ├── workspace/                           ➔ Digital ID Badge (with QR), GitHub & Jira status cards
    ├── simulations/                         ➔ Kanban board, ticket detail dialog, PR submission modal
    ├── arena/                               ➔ Monaco Editor wrapper, test case runner, submission verdicts
    ├── problems/                            ➔ Search, tags, difficulty filters, POTD banner
    ├── contests/                            ➔ Countdown timer, live scoreboard table
    ├── interview-prep/                      ➔ Company cards, stage progress steppers, question cards
    ├── bootcamps/                           ➔ Weekly syllabus accordion, mentor booking modal
    ├── pathways/                            ➔ Curriculum tree, video player, markdown renderer
    ├── passport/                            ➔ Holographic badge, skill radar chart, verified PR ledger
    ├── institutions/                        ➔ CSV upload dropzone, student roster table
    ├── community/                           ➔ Thread list, upvote buttons, comment composer
    └── ai-coach/                            ➔ Tutor chat sidebar, Socratic hint drawer
```

---

## 16. Phased Implementation Roadmap & Milestone Matrix

| Phase | Milestone Name | Key Features & Deliverables | Core Output |
| :---: | :--- | :--- | :--- |
| **Phase 1** | **SkillOS™ Corporate Workspace & Credentials** | `SkillOsWorkspace`, `SimulationTicket`, GitHub Organization team provisioning, Jira board setup, Command Dock UI, Digital ID Badge with QR. | Operational corporate identity & credentials for learners. |
| **Phase 2** | **Competitive Problem Bank & Arena** | `Problem`, `TestCase`, `Submission`, FastEndpoints problem slices, Monaco Editor, Sample test case runner, Verdict visualizer. | Functional coding arena with real-time test execution. |
| **Phase 3** | **Judgebox Code Execution Sandbox** | Docker runner microservice, isolated compilation & execution for C++, Java, Python, JS, and C. AST Plagiarism detection. | Secure, isolated code execution worker. |
| **Phase 4** | **Corporate Simulations & PR Review Engine** | `SimulationPrSubmission`, GitHub Webhook review listener, automated static code analysis, Jira ticket progression. | Real-world GitHub PR evaluation and sprint workflow. |
| **Phase 5** | **Company Interview Prep & Contests** | `CompanyTrack`, `InterviewStage`, multi-round interview pipelines, virtual contest engine with real-time leaderboards. | FAANG interview readiness & competitive contests. |
| **Phase 6** | **Academic Multi-Tenancy & Cohort Ops** | `Institution`, `Batch`, `BatchStudent`, CSV bulk roster import via Hangfire, institutional data isolation. | B2B college admin & cohort operations portal. |
| **Phase 7** | **Verified Skill Passport™ Protocol** | Real-time telemetry aggregator, public `/passport/[corporateId]` route, cryptographic verification badges. | Tamper-evident proof-of-work profile for employers. |
| **Phase 8** | **Bootcamps, Courses, Community & AI Coach** | `Bootcamp`, `Course`, `Lesson`, `StudentProject`, `BlogPost`, `CommunityPost`, AI Socratic hint assistant. | Full comprehensive learning lifecycle. |

---

*This specification document is maintained under [`docs/FEATURE_IMPLEMENTATION_SPEC.md`](file:///c:/Users/pauls/Desktop/skillos/docs/FEATURE_IMPLEMENTATION_SPEC.md) and cross-referenced in [`memory.md`](file:///c:/Users/pauls/Desktop/skillos/memory.md).*
