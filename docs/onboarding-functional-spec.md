    # SkillOS Learner Onboarding — Functional Specification Document

    > **Document Type:** Module-Wise Functional Specification  
    > **Target System:** Techlearns SkillOS Platform (`skillos-web` & `SkillOS.Api`)  
    > **Feature:** Learner Onboarding & Personalization Engine  
    > **Status:** Active / Production Reference  
    > **Version:** 1.0  

    ---

    ## 1. System Overview & Executive Summary

    The SkillOS Learner Onboarding system is a multi-step guided setup process that activates immediately after a learner signs up or signs in for the first time. It personalizes the learner's experience by capturing their academic stage, target engineering role, preferred programming language, and current technical skills, followed by an optional diagnostic assessment to generate tailored course recommendations.

    ### Master System Functional Map

    | Section | What you write | System-Level Specification |
    | :--- | :--- | :--- |
    | **Introduction / Purpose** | Why this document exists and what system it covers | This document describes the functional specifications, business logic, validation criteria, user flows, and error handling for the SkillOS Learner Onboarding experience across web and API layers. |
    | **Scope** | What is included and what is not | **Includes:** Education background capture, institution autocomplete search, technical role and programming language preferences, skill tag selection, diagnostic test initiation/skipping, and automatic routing to the student dashboard.<br>**Does not include:** Initial user authentication/account creation (handled by Auth Module), payment processing, or deep diagnostic test grading execution (handled by Assessment Engine). |
    | **Users / Roles** | Who will use the system | **Primary:** Newly registered Learners (`SystemRoles.Learner`) completing initial profile setup.<br>**Secondary:** Existing learners updating their learning trajectory from Profile Settings.<br>**Administrative:** System Administrators reviewing institutional and catalog analytics. |
    | **Functional requirements** | The actual features, each described clearly | 1. 3-step progressive stepper with persistent URL synchronization (`?step=1`, `?step=2`, `?step=3`).<br>2. Dynamic stage-filtered course catalog and institution search with custom fallback.<br>3. Tech role and language selection with custom entry tags.<br>4. Diagnostic test engagement with instant dashboard redirection. |
    | **Business rules** | Rules the system must follow | 1. A learner cannot access `/students/dashboard` until onboarding is complete or bypassed.<br>2. `OnboardingCompletedAt` is recorded in UTC once finished.<br>3. If `stage = 'Other'`, `customStage` is mandatory.<br>4. A maximum of 20 technical skills can be associated per profile.<br>5. Step data is preserved across page refreshes. |
    | **User flow / Steps** | What happens, step by step | User registers/authenticates → Redirected to `/onboarding` → Fills Education details (Step 1) → Selects Target Role, Language & Skills (Step 2) → Chooses to Take or Skip Diagnostic Test (Step 3) → Lands on `/students/dashboard`. |
    | **Inputs and outputs** | What goes in, what comes out | **Inputs:** Education Stage, Custom Stage, Course, Institution, Target Role, Preferred Language, Skills Array, Assessment Choice.<br>**Outputs:** Persisted `Learner` profile row, HTTP 200 payload, auto-redirection to Student Dashboard. |
    | **Error handling** | What happens when something goes wrong | Client-side inline form feedback for missing required fields; server-side structured validation errors (`ErrorCodes.Validation.*`); non-blocking network retry toasts (`sonner`). |
    | **Screens / Mockups** | Pictures or sketches of the pages | Centered multi-step card layout (`max-w-[1060px]`) with header stepper (`OnboardingStepper`), dynamic form body, and bottom benefits value-proposition bar (`OnboardingBenefitsFooter`). |
    | **Assumptions and limits** | Things taken for granted | User has an authenticated session with an active JWT token containing a valid `LearnerId`; stable internet connection to fetch catalog options. |

    ---

    ## 2. Module 1: Academic & Education Background (Step 1)

    Captures the learner's current academic status or professional phase, their affiliated educational institution or university, and their specific field of study.

    ### Module 1 Functional Specification Table

    | Section | What you write | Module 1 Specification |
    | :--- | :--- | :--- |
    | **Introduction / Purpose** | Why this document exists and what system it covers | Defines the requirements for capturing and persisting the learner's academic baseline, degree course, and institutional affiliation to curate relevant difficulty levels. |
    | **Scope** | What is included and what is not | **Includes:** Education stage selection, custom stage input, course selection filtered by stage, custom course addition, university/institution autocomplete search, and custom institution fallback.<br>**Does not include:** Student ID card verification, transcripts, or academic certificate uploads. |
    | **Users / Roles** | Who will use the system | Authenticated learners setting up their profile (`Learner`). |
    | **Functional requirements** | The actual features, each described clearly | 1. **Stage Selection:** 6 preset cards (`School`, `Diploma`, `Undergraduate`, `Postgraduate`, `Working Professional`, `Career Switcher`) plus an `Other` toggle card.<br>2. **Custom Stage Input:** Animated input field displayed only when `Other` is active.<br>3. **Dynamic Course Selector:** Dropdown populated with courses specific to the selected stage (e.g., `B.Tech CSE`, `B.Sc IT` for Undergraduate), plus `+ Add custom course`.<br>4. **Institution Autocomplete:** Real-time search against the institutional catalog with 250ms debouncing (triggers upon typing ≥ 2 characters), displaying verified badges for catalog universities and allowing `+ Add "<input>"` for unlisted institutions.<br>5. **Continue Action:** Validates Step 1 and navigates to `/onboarding?step=skills`. |
    | **Business rules** | Rules the system must follow | 1. `Stage` is required and must match allowed values.<br>2. If `Stage == "Other"`, `CustomStage` must not be blank and cannot exceed 100 characters.<br>3. `Course` is required; custom courses cannot exceed 150 characters.<br>4. `Institution` is optional, but if entered, cannot exceed 200 characters.<br>5. Changing the education stage refreshes the course list to match that stage's catalog. |
    | **User flow / Steps** | What happens, step by step | 1. Learner selects an education stage card (e.g., "Undergraduate").<br>2. (Optional) Learner clicks the Institution field, types "Stanford", and clicks "Stanford University" from the search dropdown.<br>3. Learner selects their course (e.g., "B.Tech Computer Science") or enters custom course.<br>4. Learner clicks "Continue".<br>5. System persists Step 1 data and advances to Step 2. |
    | **Inputs and outputs** | What goes in, what comes out | **Inputs:** `stage` (string), `customStage` (string \| null), `course` (string), `institution` (string \| null).<br>**Outputs:** Cached step state in React Query, partial backend PATCH/POST to `/api/onboarding/profile`, route change to `?step=skills`. |
    | **Error handling** | What happens when something goes wrong | • If `Stage == 'Other'` and input is empty: show `"Please enter your custom education or career stage"`.<br>• If course is omitted: show `"Please select or enter your course"`.<br>• If institution search fails: gracefully fall back to local input without blocking form completion. |
    | **Screens / Mockups** | Pictures or sketches of the pages | Header: *"Step 1 of 3: Education & Academic Background"*. Card contains visual selectable stage pills with graduation cap icons, institution search bar with autocomplete dropdown, course selector chip grid, and bottom primary "Continue" button with fluid arrow. |
    | **Assumptions and limits** | Things taken for granted | Catalog stages and default courses load within 2 seconds via `/api/onboarding/options`. Unlisted institutions are stored as custom text strings rather than blocking onboarding. |

    ---

    ## 3. Module 2: Technical Skills & Career Goals (Step 2)

    Gathers the learner's aspirational job target (e.g., Full Stack Developer, AI/ML Engineer), their primary coding language, and their self-identified technical skill set.

    ### Module 2 Functional Specification Table

    | Section | What you write | Module 2 Specification |
    | :--- | :--- | :--- |
    | **Introduction / Purpose** | Why this document exists and what system it covers | Defines the requirements for capturing career goals, language focus, and skill tags to initialize personalized project paths, coding arena challenges, and recommendations. |
    | **Scope** | What is included and what is not | **Includes:** Target role selection with search, custom role addition, primary programming language selection, skill tag toggle bank (with technology brand icons), custom skill tag creation, and back-navigation.<br>**Does not include:** Verifying user proficiency or administering live coding quizzes in this step. |
    | **Users / Roles** | Who will use the system | Authenticated learners on Step 2 (`Learner`). |
    | **Functional requirements** | The actual features, each described clearly | 1. **Target Role Selection:** Grid of popular engineering roles (`Full Stack Developer`, `Frontend Developer`, `Backend Developer`, `DevOps Engineer`, `AI/ML Engineer`, etc.) with quick search and `+ Add custom role`.<br>2. **Primary Programming Language:** Single-select visual cards for core languages (`Python`, `Java`, `C++`, `JavaScript`, `TypeScript`, `Go`, `Rust`).<br>3. **Skill Tags Selector:** Visual multi-select chip bank with branded SVG icons (e.g., React, Node.js, Docker, AWS, PostgreSQL).<br>4. **Custom Skill Creator:** Free-text input to type any skill and press Enter or click Add.<br>5. **Step Navigation:** "Back" button returns to Step 1 preserving inputs; "Continue" validates and advances to Step 3. |
    | **Business rules** | Rules the system must follow | 1. `TargetRole` is required and cannot exceed 200 characters.<br>2. `Language` (preferred coding language) is required and cannot exceed 100 characters.<br>3. `Skills` array is optional but limited to a maximum of **20 skills** per profile.<br>4. Each individual skill string cannot exceed 100 characters.<br>5. Custom roles and skills must be trimmed and deduplicated against existing selections. |
    | **User flow / Steps** | What happens, step by step | 1. Learner selects target role (e.g., "Full Stack Developer").<br>2. Learner selects preferred language (e.g., "TypeScript").<br>3. Learner toggles 3–5 skill chips (e.g., React, Node.js, PostgreSQL).<br>4. (Optional) Learner types "GraphQL" into the custom skill field and clicks "Add".<br>5. Learner clicks "Continue".<br>6. System validates data, saves to API, and routes to `/onboarding?step=test`. |
    | **Inputs and outputs** | What goes in, what comes out | **Inputs:** `targetRole` (string), `language` (string), `skills` (string[]).<br>**Outputs:** HTTP 200 response from `/api/onboarding/profile`, updated cache, route transition to `?step=test`. |
    | **Error handling** | What happens when something goes wrong | • If no target role selected: show `"Please select or specify your target engineering role"`.<br>• If no language chosen: show `"Please select your preferred learning language"`.<br>• If user attempts to add > 20 skills: disable add button and display `"Maximum 20 skills allowed"`. |
    | **Screens / Mockups** | Pictures or sketches of the pages | Header: *"Step 2 of 3: Target Role & Skills"*. Top section: Target Role pills with search filter. Middle section: Programming language cards with syntax logos. Bottom section: Skill pill cloud with checkmark badges and custom tag input box. Bottom bar: "Back" secondary button + "Continue" primary button. |
    | **Assumptions and limits** | Things taken for granted | The learner knows their preferred language and career trajectory; if undecided, common defaults (e.g., "Full Stack Developer", "Python") are highlighted. |

    ---

    ## 4. Module 3: Readiness Assessment & Learning Path Curation (Step 3)

    Presents the learner with the opportunity to take an AI diagnostic test to benchmark their baseline or immediately jump into their personalized dashboard.

    ### Module 3 Functional Specification Table

    | Section | What you write | Module 3 Specification |
    | :--- | :--- | :--- |
    | **Introduction / Purpose** | Why this document exists and what system it covers | Defines the requirements for presenting the diagnostic test value proposition, handling user opt-in vs. opt-out (skip), marking onboarding completion, and transitioning the learner into the platform. |
    | **Scope** | What is included and what is not | **Includes:** Diagnostic test overview card, feature highlights (AI baseline, curated projects, skill passport credit), "Take Assessment" action, "Skip for now" action, and completion state persistence.<br>**Does not include:** The question delivery interface, code editor execution, or test scoring calculation (governed by the Assessment subsystem). |
    | **Users / Roles** | Who will use the system | Authenticated learners on Step 3 (`Learner`). |
    | **Functional requirements** | The actual features, each described clearly | 1. **Value Proposition Display:** 3 feature showcase tiles highlighting adaptive question difficulty, AI skill baseline report, and career roadmap generation.<br>2. **Take Assessment Trigger:** Primary action button initiating the diagnostic test flow (or displaying availability notice).<br>3. **Skip Assessment Trigger:** Secondary action allowing the user to bypass the diagnostic test without penalty.<br>4. **Completion Finalization:** Sets `AssessmentStatus = 'skipped'` or `'started'`, stamps `OnboardingCompletedAt = UTC NOW`, and marks `IsComplete = true`.<br>5. **Dashboard Transition:** Redirects to `/students/dashboard` upon successful persistence. |
    | **Business rules** | Rules the system must follow | 1. Assessment is **optional** — skipping must complete onboarding cleanly and grant full dashboard access.<br>2. `AssessmentStatus` must be one of: `['started', 'skipped', 'completed']`.<br>3. Once skipped or completed, the learner's onboarding flag is sealed; visiting `/onboarding` redirects directly to `/students/dashboard`.<br>4. The user is notified via toast that the diagnostic test can be completed at any future time from the dashboard. |
    | **User flow / Steps** | What happens, step by step | 1. Learner views Step 3 with test overview.<br>2. Option A: Learner clicks "Take Assessment" → Assessment session initializes.<br>3. Option B: Learner clicks "Skip for now" → System calls `completeOnboarding({ assessmentStatus: "skipped" })`.<br>4. Toast notification displays: *"Onboarding complete. You can take the assessment later."*<br>5. Router navigates to `/students/dashboard`. |
    | **Inputs and outputs** | What goes in, what comes out | **Inputs:** User click on "Take Assessment" or "Skip for now" (`assessmentStatus: "started" | "skipped"`).<br>**Outputs:** Backend updates `tbl_learners.onboarding_completed_at` and `assessment_status`; browser redirects to `/students/dashboard`. |
    | **Error handling** | What happens when something goes wrong | • If completion API fails: display actionable toast: `"Could not save your onboarding progress. Please try again."`<br>• If network is disconnected: display `"Check your connection and try again"`, preserving the "Skip" button state for retry without losing earlier steps. |
    | **Screens / Mockups** | Pictures or sketches of the pages | Header: *"Step 3 of 3: Readiness Assessment"*. Left side: Headline *"Take a quick test to get personalized course recommendations"*, 3 value cards with icons (Clock: 15-min test, TrendingUp: Adaptive AI, CheckCircle: Skill Passport badge). Right side: Visual infographic. Bottom actions: "Take Assessment" (primary gradient) and "Skip for now" (subtle link). |
    | **Assumptions and limits** | Things taken for granted | Assessment questions are hosted in the Code Studio / Assessment Service. Skipping onboarding does not restrict course enrollment or dashboard access. |

    ---

    ## 5. Module 4: Global Orchestration, Stepper & Navigation Guards

    The overarching layout, security, state synchronization, and route guard subsystem managing learner transitions and data durability across the onboarding lifecycle.

    ### Module 4 Functional Specification Table

    | Section | What you write | Module 4 Specification |
    | :--- | :--- | :--- |
    | **Introduction / Purpose** | Why this document exists and what system it covers | Specifies the application shell, visual step progress indicator, query parameter state management, and authentication guards protecting onboarding routes. |
    | **Scope** | What is included and what is not | **Includes:** Stepper header component (`OnboardingStepper`), step query parameter synchronization, browser back/forward history handling, background ambiance styling, and global route guards.<br>**Does not include:** Page routing outside `/onboarding` and `/students/*`. |
    | **Users / Roles** | Who will use the system | All learners navigating through `/onboarding`. |
    | **Functional requirements** | The actual features, each described clearly | 1. **Visual Progress Stepper:** Centered 3-step indicator with numbered badges, checkmarks for completed steps, connecting progress bars, and step labels (`Education`, `Skills & Role`, `Readiness Test`).<br>2. **Deep-Linking & Sync:** Direct support for `?step=education`, `?step=skills`, and `?step=test` query parameters.<br>3. **Help Modal / Link:** "Need help?" top-right utility linking to FAQ/Support.<br>4. **Benefits Footer:** Bottom persistent bar reinforcing platform value (100% verified credentials, personalized roadmap, peer community).<br>5. **Route Guard Middleware:** Next.js middleware and API query handlers redirecting unauthenticated visitors to `/auth?mode=signin` and existing completed learners to `/students/dashboard`. |
    | **Business rules** | Rules the system must follow | 1. A user cannot view Step 2 or 3 without an active authentication session.<br>2. If a learner refreshes on Step 2, the page must not lose Step 1 data (restored from server cache).<br>3. Completed onboarding status is immutable without administrative reset.<br>4. Stepper highlights past steps as completed (`Check` icon) and current step with ring glow. |
    | **User flow / Steps** | What happens, step by step | 1. User loads `/onboarding` without query params → Defaults to Step 1.<br>2. Header displays Step 1 as Active (1), Steps 2 and 3 as Pending.<br>3. Learner submits Step 1 → URL updates to `?step=skills` via shallow router push.<br>4. Header displays Step 1 as Completed (✔), Step 2 as Active (2).<br>5. Learner submits Step 2 → URL updates to `?step=test` (Step 3).<br>6. Learner skips/completes → Guard flags session as complete; future visits to `/onboarding` route to `/students/dashboard`. |
    | **Inputs and outputs** | What goes in, what comes out | **Inputs:** URL route search params (`step`), authenticated session cookie/token.<br>**Outputs:** Rendered active step component, updated browser history stack, header stepper state. |
    | **Error handling** | What happens when something goes wrong | • If an invalid `?step=xyz` param is provided: default safely to Step 1 without throwing errors.<br>• If session token expires during onboarding: display session expired toast and redirect to `/auth?mode=signin&next=/onboarding`. |
    | **Screens / Mockups** | Pictures or sketches of the pages | Full viewport layout with subtle dot-matrix ambient background. Fixed-height top navigation containing SkillOS brand logo (left), 3-step pill stepper (center), and "Need help?" link (right). Fluid center viewport housing the step card. Fixed bottom bar with 3 value-proposition badges. |
    | **Assumptions and limits** | Things taken for granted | Browser supports HTML5 History API and local cookie/session storage; responsive design functions across mobile (single-column stacked) and desktop (widescreen card). |

    ---

    ## 6. Data Dictionary & Backend Persistence Contract

    For developers implementing or maintaining the onboarding APIs, the table below maps frontend state to the PostgreSQL schema and C# entity definitions.

    | Frontend Field | DTO Property | Database Column (`tbl_learners`) | Data Type | Validation Constraints |
    | :--- | :--- | :--- | :--- | :--- |
    | `stage` | `Stage` | `education_stage` | `varchar(100)` | Required; Must be in `AllowedStages` |
    | `customStage` | `CustomStage` | `custom_education_stage` | `varchar(100)` | Required if `Stage == 'Other'` |
    | `course` | `Course` | `custom_course` / `course_id` | `varchar(250)` | Required; Max 250 characters |
    | `institution` | `Institution` | `custom_institution` / `institution_id` | `varchar(250)` | Optional; Max 250 characters |
    | `targetRole` | `TargetRole` | `custom_role` / `target_role_id` | `varchar(200)` | Required; Max 200 characters |
    | `language` | `Language` | `learning_language` | `varchar(100)` | Required; Max 100 characters |
    | `skills` | `Skills` | `skills` | `jsonb` (List<string>) | Max 20 items; Max 100 chars per item |
    | `assessmentStatus` | `AssessmentStatus` | `assessment_status` | `varchar(50)` | `'started'`, `'skipped'`, or `'completed'` |
    | — | `IsComplete` | `onboarding_completed_at` | `timestamptz` | Stamped UTC timestamp when complete |

    ---

    ## 7. Quality Assurance & Test Verification Checklist

    Every test case below must pass before promoting changes to production:

    - [x] **TC-OB-01 (Step 1 Stage Switch):** Selecting each stage dynamically filters the available course dropdown.
    - [x] **TC-OB-02 (Step 1 Custom Stage):** Selecting "Other" displays the custom stage field; submitting with empty custom stage blocks progression with validation error.
    - [x] **TC-OB-03 (Step 1 Institution Autocomplete):** Typing 2+ characters queries institutional catalog; selecting institution populates the field; unlisted institution allows custom entry.
    - [x] **TC-OB-04 (Step 2 Role & Language):** Missing either role or language triggers client-side toast and prevents advance.
    - [x] **TC-OB-05 (Step 2 Skill Tag Limit):** Attempting to select or add more than 20 skills enforces maximum boundary.
    - [x] **TC-OB-06 (Step 2 Back Button):** Clicking "Back" returns to Step 1 with all previously filled values intact.
    - [x] **TC-OB-07 (Step 3 Skip):** Clicking "Skip for now" successfully stamps `OnboardingCompletedAt` and navigates to `/students/dashboard`.
    - [x] **TC-OB-08 (Route Guard):** Directly navigating to `/onboarding` with a completed account redirects to `/students/dashboard`.
    - [x] **TC-OB-09 (Session Resilience):** Refreshing the browser mid-onboarding reloads cached stage, course, and role from `/api/onboarding/profile`.

