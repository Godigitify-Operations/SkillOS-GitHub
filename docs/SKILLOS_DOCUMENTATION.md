# SkillOS — Platform Roles & Technical Specifications

> **System Scope:** Multi-tenant enterprise-grade skill operating system uniting higher education institutions, corporate engineering apprenticeships, and verified talent acquisition.

---

## 👥 Platform Roles

*(Additional roles and specialized sub-roles may be introduced as the platform scales).*

### 1. Super_Admin `(SkillOS Platform Admin)`
> **Core Mandate:** Oversees the entire platform, manages global configurations, RBAC permissions, infrastructure health, and system audit logs.

### 2. Institution Admin `(College / Campus Admin)`
> **Core Mandate:** Manages institutional onboarding, department hierarchies, batches/cohorts, faculty allocations, and overall campus placement analytics.

### 3. Faculty `(Academic Instructor / College Professor)`
> **Core Mandate:** Authors academic curriculum & assessments, conducts semester lab evaluations, reviews student submissions, and tracks cohort academic progress.

### 4. Trainer `(Corporate Trainer / Technical Bootcamp Coach)`
> **Core Mandate:** Leads intensive industry bootcamps, conducts live coding drills, mentors hands-on project sprints, runs diagnostic debugging clinics, and endorses enterprise readiness.

### 5. Learner `(Student / Job Seeker)`
> **Core Mandate:** Enrolls in career pathways, completes interactive modules, takes skill assessments, and earns verified credentials on their dynamic Skill Passport™.

### 6. Employer `(Recruiter / Industry Partner)`
> **Core Mandate:** Searches candidates by verified skill percentiles, reviews capstone project evidence, sponsors hiring challenges, and streamlines the interview-to-offer pipeline.

---

## 🛠️ Role-Wise Features & Capabilities

### 1. Super_Admin (SkillOS Platform Admin)

* **Multi-Tenant Campus & Enterprise Provisioning:**
  * Onboard universities, colleges, and enterprise corporate partners into isolated tenant schemas.
  * Configure tenant-level compute quotas (active learner seats, monthly code executions, cloud sandbox CPU hours).
  * Manage billing cycles, license tier upgrades, and automated subscription renewal webhooks.
* **Global Access & RBAC Governance:**
  * Define and manage role hierarchies, dynamic permission scopes, and API key policies.
  * Audit logs inspection: track authentication anomalies, privilege escalations, and system actions.
* **Global Problem Bank & Curriculum Master Registry:**
  * Oversee platform-wide catalog of LeetCode-style algorithmic problems, system design case studies, and enterprise sprint templates.
  * Manage topic taxonomy (DSA, System Design, DevOps, Fullstack, AI/ML) and difficulty calibrations.
* **Judgebox & Execution Infrastructure Operations:**
  * Monitor cluster health, queue latency, and resource utilization of Docker sandbox runner nodes.
  * Enforce hard execution safety boundaries (CPU timeout limits, RAM ceilings, syscall seccomp filters).
* **AI Coach & Diagnostic Model Configuration:**
  * Manage LLM prompt templates, rate limits, and diagnostic recommendation heuristics for student code reviews.

---

### 2. Institution Admin (College / Campus Admin)

* **Campus & Department Structure Management:**
  * Set up departments (e.g., Computer Science, IT, Electronics) and degree programs.
  * Configure academic calendar, semester boundaries, and evaluation grading schemes.
* **Cohort & Batch Administration:**
  * Create academic cohorts (e.g., *Batch 2024–2028 - Section A*).
  * Bulk learner onboarding via CSV / Excel roster upload with automated credential dispatch.
* **Faculty & Mentor Allocation:**
  * Assign instructors and teaching assistants to specific cohorts and lab modules.
  * Monitor faculty grading turnaround times and student feedback ratings.
* **Campus Placement Readiness Telemetry:**
  * Real-time dashboard of student percentile distribution across DSA, system architecture, and project quality.
  * Export cohort placement readiness reports for accreditation bodies (NBA, NAAC) and corporate recruiter presentations.
* **Internal Campus Contests & Hackathons:**
  * Host private intra-college coding contests and semester lab exams with proctored timer controls.

---

### 3. Faculty (Academic Instructor / College Professor)

* **Lab Curriculum & Assessment Authoring:**
  * Create custom coding problems with public examples, hidden edge test cases, and memory/time constraints.
  * Design interactive checkpoint quizzes and homework problem sets mapped to university syllabus.
* **Agile PR & Code Review Engine:**
  * Review student Pull Requests on simulated enterprise project repositories.
  * Inline code annotation, rubric-based evaluation (code style, time complexity, modularity), and approval workflows.
* **Live Cohort Diagnostic Dashboard:**
  * Monitor real-time student activity (problems solved, current streaks, submission errors).
  * Identify at-risk learners struggling with specific concepts via AI-driven diagnostic alerts.
* **Plagiarism & Integrity Telemetry:**
  * Run automated AST (Abstract Syntax Tree) code similarity checks across cohort submissions.
  * Inspect side-by-side AST comparison diffs and flagged similarity scores.
* **Mentorship & Asynchronous Office Hours:**
  * Address student doubt threads linked directly to specific code lines and test case failures.
  * Schedule 1-on-1 code clinic sessions and virtual doubt clearance meetings.

---

### 4. Trainer (Corporate Trainer / Technical Bootcamp Coach)

* **Intensive Bootcamp Cohort Delivery:**
  * Lead targeted technology bootcamps (e.g., .NET 10 Full-Stack, Java Microservices, DSA Speed Drills).
  * Run live, proctored coding workshops with real-time shared code editor broadcast.
* **Speed Drills & Live Sprint Hackathons:**
  * Organize rapid-fire coding drills to build muscle memory on algorithms and clean design patterns.
  * Facilitate live virtual hackathons with real-time leaderboard telemetry and automated evaluation.
* **Hands-on Debugging Clinics & Remedial Interventions:**
  * Monitor execution failure patterns across the cohort in real-time.
  * Conduct code surgery clinics for learners failing hidden edge test cases or concurrency limits.
* **Corporate Simulation Mentorship:**
  * Act as the simulated **Engineering Lead / Tech Lead** for corporate sprint simulations.
  * Review student architecture choices, pull request refactorings, and Jira sprint backlog estimations.
* **Skill Readiness & Bootcamp Endorsement:**
  * Award verified Technical Endorsements and Milestone Badges on learner Skill Passports based on live code reviews and project capstone defense.

---

### 5. Learner (Student / Job Seeker)

* **SkillOS™ Corporate Workspace & Virtual Engineering Onboarding:**
  * **Corporate ID:** Digital identity badge featuring photo, verified learner ID, issue date, and employer verification QR code.
  * **Corporate Email Alias:** Dedicated internal communications alias (e.g., `username@techlearns.corp`).
  * **GitHub Enterprise Simulation:** Dedicated GitHub Organization workspace repo with CI/CD GitHub Actions test workflows.
  * **Jira Sprint Board:** Live Kanban sprint board featuring realistic user stories, bug reports, and acceptance criteria.
  * **SkillOS Command Dock:** Quick-access persistent dock with workspace telemetry and active sprint alerts.
* **Competitive Programming Arena:**
  * Daily Problem of the Day (POTD) with streak counters and mastery badges.
  * Curated problem tracks (Blind 75, NeetCode 150, FAANG OA Top Picks).
  * Real-time multi-language code editor with syntax highlighting, autocomplete, and instant test suite runner (Python, TypeScript, C++, Java, C#).
* **Corporate Engineering Simulations:**
  * Pick up Jira tickets → create Git feature branches → develop implementation → submit Pull Request → receive automated CI + mentor code review → merge to main.
* **Verified Skill Passport™:**
  * Tamper-evident dynamic public profile highlighting verified skill ratings, verified code evidence, and contest percentiles.
  * Proof-of-Work showcase: direct clickable links to actual reviewed pull requests and capstone architecture blueprints.
* **Company-Specific Interview Preparation:**
  * Mock Online Assessments (OA) simulating exact technical screening patterns of Google, Amazon, Microsoft, and top product companies.

---

### 6. Employer (Recruiter / Industry Partner)

* **Verified Talent Search & Sourcing Engine:**
  * Search candidate pool by objective verified skill percentiles (e.g., Top 5% in Algorithms, Top 10% in .NET Clean Architecture).
  * Filter by graduation batch, geographic preference, academic institution, and skill certifications.
* **Proof-of-Work Verification (Zero-Trust Resumes):**
  * Inspect verifiable evidence of skill: actual reviewed code, pull requests, test coverage reports, and AST plagiarism verdicts.
  * Eliminate resume inflation through tamper-evident Skill Passport™ QR code verification.
* **Sponsored Hiring Challenges & Campus Drives:**
  * Host branded hiring hackathons and company-specific online assessments (OA).
  * Auto-filter top performers directly into interview shortlists based on algorithmic speed and clean code metrics.
* **Recruiter Pipeline & Interview Scheduling:**
  * Move candidates through hiring stages: *Applied → Assessed → Shortlisted → Interview Scheduled → Hired*.
  * Direct export of vetted candidate rosters to corporate ATS (Workday, Greenhouse, Lever).

---

## 📊 Cross-Role Permission Matrix (RBAC)

| Platform Feature / Capability | Super_Admin | Institution Admin | Faculty | Trainer | Learner | Employer |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| **Global System Configuration** | Full Access | No Access | No Access | No Access | No Access | No Access |
| **Institution & Billing Setup** | Full Access | View / Edit Own | No Access | No Access | No Access | No Access |
| **Batch / Cohort Ingestion** | Full Access | Full Access | View Assigned | Assigned Cohort | No Access | No Access |
| **Problem Bank Authoring** | Global Catalog | Campus Catalog | Assigned Lab | Bootcamp Drills | No Access | Sponsored Challenges |
| **AST Plagiarism Telemetry** | Global Audit | Campus-Wide | Cohort Lab | Bootcamp Lab | No Access | Candidate Verdict |
| **Code Submission & Execution** | Test Sandbox | Test Sandbox | Sandbox Review | Live Drill Review | Full Access | View Submissions |
| **PR & Code Review Grading** | Super-Review | Campus Audit | Review & Score | Tech Lead Review | View Feedback | Review Code Artifacts |
| **Corporate ID & Workspace** | Manage All | Manage Campus | Mentor Access | Sprint Mentor | Self View / Use | Verification Only |
| **Verified Skill Passport™** | Full Telemetry | Campus Cohort | Cohort Students | Endorse Skills | Own Profile | Search & Source |
| **Recruiter Sourcing Portal** | Admin Oversight | Placement Stats | Placement Stats | Readiness Scores | Apply / Visibility | Search & Shortlist |

---

## 🏗️ Core System Architecture & Technology Foundations

### 1. Backend Infrastructure
* **Framework:** .NET 10 utilizing FastEndpoints (REPR — Request-Endpoint-Response pattern).
* **Domain Layer:** Pure Domain-Driven Design (DDD) with MediatR CQRS and FluentValidation.
* **Persistence:** PostgreSQL 16+ via Entity Framework Core with strict `snake_case` naming conventions and UTC time standardization.
* **Caching & Real-Time:** Redis for hot leaderboard caching and SignalR WebSockets for live virtual contests.

### 2. Frontend Experience
* **Framework:** Next.js 16 (App Router), React 19, TypeScript.
* **Design System:** Tailwind CSS v4, Base UI / shadcn accessible primitives.
* **Client Architecture:** 3-tier decoupling (`app → features → lib`), direct HTTP client transports, Sonner toast notifications (no inline alert banners).

### 3. Execution Sandbox (Judgebox)
* **Architecture:** Multi-language isolated Docker runtime containers.
* **Resource Governance:** 2.0s CPU hard ceiling, 256MB RAM cap, seccomp syscall filtering, zero network access during evaluation.
