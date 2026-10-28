# SkillOS — Project Memory & Progress Tracker

> **Purpose**: This document serves as the persistent memory for all development tasks across the SkillOS project. It records completed milestones, architectural decisions, current system state, and immediate next steps so that anyone (or any AI agent) can immediately know where to pick up work.

---

## 📚 Where Best Practices Are Documented

All project guidelines, architectures, and review rules are documented across these dedicated files:

| Area | Primary Guide | Key Topics Covered |
|---|---|---|
| **Frontend Code Review & Hard Rules** | [`.claude/skills/review-frontend/SKILL.md`](file:///c:/Users/pauls/Desktop/skillos/.claude/skills/review-frontend/SKILL.md) | Three-tier layering (`app → features → lib`), Direct API vs Route Handlers, Zod schemas, toast conventions, accessible Base UI/shadcn components. |
| **Frontend Architectural Guide** | [`skillos-web/docs/02-architecture.md`](file:///c:/Users/pauls/Desktop/skillos/skillos-web/docs/02-architecture.md) | Component-to-service boundaries, state management, HTTP transport factories. |
| **Frontend Auth Architecture** | [`skillos-web/docs/04-auth.md`](file:///c:/Users/pauls/Desktop/skillos/skillos-web/docs/04-auth.md) | JWT handling, httpOnly cookies, Google OAuth popup handshake, route protection via `proxy.ts`. |
| **Adding a New Feature** | [`skillos-web/docs/06-adding-a-feature.md`](file:///c:/Users/pauls/Desktop/skillos/skillos-web/docs/06-adding-a-feature.md) | Step-by-step guide from API services to TanStack queries and UI components. |
| **Known Frontend Sharp Edges** | [`skillos-web/docs/08-known-issues.md`](file:///c:/Users/pauls/Desktop/skillos/skillos-web/docs/08-known-issues.md) | Hydration pitfalls, Base UI styling nuances, Tailwind v4 theme variables. |
| **Backend Architecture & Conventions** | [`CLAUDE.md`](file:///c:/Users/pauls/Desktop/skillos/CLAUDE.md) | .NET 10 DDD solution, FastEndpoints, MediatR, ErrorOr, Scrutor DI, snake_case DB conventions, UTC handling. |
| **Backend Registration Spec** | [`docs/registration.md`](file:///c:/Users/pauls/Desktop/skillos/docs/registration.md) | Endpoints, OTP verification codes, rate limits, proof token validation. |

---

## 📌 Active Development State

- **Current Git Branch**: `feat/auth-page`
- **Latest Commit**: `b364753` (pushed to `origin/feat/auth-page`)
- **Active Feature Area**: `skillos-web/src/features/auth/`
- **Asana Integration**: Connected to Project `SkillOS` (`1219842954099005`) in `My workspace` (`1219843343146507`) via MCP server `@roychri/mcp-server-asana`.
- **Dev Servers**:
  - Web: `bun dev` running on `http://localhost:3000`
  - Backend: `http://localhost:5000` (.NET FastEndpoints)

---

## ✅ Completed Tasks Log

### Milestone 1: Authentication UI & Form Architecture (Latest)
- [x] **In-Place Auth Mode Toggle**: Unified `/signin` so users can switch seamlessly between **Sign In** and **Sign Up** within a single card without URL navigation.
- [x] **Preserved Left Hero Showcase**: The brand showcase (`AuthHero` with Techlearns logo, 3D upward vector illustration, and community stats badge) remains rock-solid and identical across both views.
- [x] **Responsive Card Sizing**:
  - Sign In: Compact width (`max-w-[430px]`), stacked Google and GitHub buttons.
  - Sign Up: Wider width (`max-w-[480px]`), side-by-side OAuth buttons (`grid-cols-2`), compact vertical spacing (`space-y-2.5`) to prevent vertical page scrollbars.
- [x] **Icon Consistency**: Maintained user-preferred `react-icons` (`FcGoogle`, `FaGithub`, `HiEye`, `HiEyeSlash`).
- [x] **Modular Form Separation**:
  - [`sign-in-form.tsx`](file:///c:/Users/pauls/Desktop/skillos/skillos-web/src/features/auth/components/sign-in-form.tsx): Owns `useForm` with `zodResolver(signInSchema)`, accessible `<Label>` elements, and `onEmailChange` synchronization.
  - [`sign-up-form.tsx`](file:///c:/Users/pauls/Desktop/skillos/skillos-web/src/features/auth/components/sign-up-form.tsx): Owns `useForm` with `zodResolver(signUpSchema)`, 4 validated inputs (Full Name, Email with inline OTP verify + badge, Phone `+91`, Password with toggle + strength meter), and embedded `OtpDialog`.
  - [`signin-card.tsx`](file:///c:/Users/pauls/Desktop/skillos/skillos-web/src/features/auth/components/signin-card.tsx): Acts as a lean coordinator passing initial values, tracking draft tokens, and delegating to sub-forms.
- [x] **Error Presentation**:
  - Removed jarring inline red `<Alert>` banners inside the card.
  - Standardized all error feedback on non-intrusive Sonner toast popups (`toast.error(...)`).
- [x] **Performance & Quality Fixes**:
  - **Zero CLS Skeleton**: Synced [`signin-skeleton.tsx`](file:///c:/Users/pauls/Desktop/skillos/skillos-web/src/features/auth/components/signin-skeleton.tsx) dimensions (`rounded-[28px]`, `p-6 sm:p-8`, `h-11`) to prevent layout shift.
  - **Avatar Optimization**: Resized avatars to 96×96 retina thumbnails, shrinking size from ~784 KB to ~54 KB (>93% bandwidth reduction).
  - **CSS Circular Theme Fix**: Removed self-referencing font variable in `globals.css`.
  - **Hydration Warning Fix**: Added `suppressHydrationWarning` on `<body>`, `<Card>`, and `<form>` to ignore password manager extensions injecting `fdprocessedid`.
  - **Dead Code Cleanup**: Removed legacy `signin-form.tsx`, `auth-shell.tsx`, `brand-showcase.tsx`, and `auth-form-skeleton.tsx`.

### Milestone 2: Forgot Password & Self-Service Recovery (Latest)
- [x] **URL Navigation to `/forgot-password`**: Clicking "Forgot password?" on `/signin` now performs direct client-side navigation (`<Link href="/forgot-password">`), changing the URL to `/forgot-password`. Clicking "Back to sign in" navigates back to `/signin`.
- [x] **Figma MCP SVG Discovery & Download**:
  - Connected to Figma file `WtCEOIgu3f0VgVfEkYHfAI` via the `figma` MCP server (`get_figma_data`).
  - Identified the dedicated Password Reset illustration node: `reset-password/rafiki` (node `14:223`).
  - Downloaded the vector asset via the Figma MCP tool `download_figma_images` to [`public/auth/reset-password-illustration.svg`](file:///c:/Users/pauls/Desktop/skillos/skillos-web/public/auth/reset-password-illustration.svg).
- [x] **Dynamic Hero Illustration**:
  - Updated [`AuthHero`](file:///c:/Users/pauls/Desktop/skillos/skillos-web/src/features/auth/components/auth-hero.tsx) and [`AuthLayout`](file:///c:/Users/pauls/Desktop/skillos/skillos-web/src/features/auth/components/auth-layout.tsx) to accept an optional `heroIllustration` prop.
  - Automatically renders `/auth/reset-password-illustration.svg` on `/forgot-password` while keeping the upward vector on `/signin` and `/register`.
- [x] **2-Step Modular Form**:
  - [`forgot-password-form.tsx`](file:///c:/Users/pauls/Desktop/skillos/skillos-web/src/features/auth/components/forgot-password-form.tsx):
    - **Step 1 (Request Code)**: Header with `← Back to sign in`, title, description matching Figma, email input with accessible `<Label>`, and "Send Verification Code" CTA.
    - **Step 2 (Verify & Reset)**: `← Change email address` header, 6-digit OTP verification code with resend countdown timer (60s cooldown), New Password with `HiEye`/`HiEyeSlash` toggle and `PasswordStrength` meter, Confirm Password, and "Reset Password" CTA.
- [x] **Route Guarding & SEO**:
  - Registered `/forgot-password` in `PUBLIC_PATHS` in [`src/proxy.ts`](file:///c:/Users/pauls/Desktop/skillos/skillos-web/src/proxy.ts).
  - Created standalone [`ForgotPasswordCard`](file:///c:/Users/pauls/Desktop/skillos/skillos-web/src/features/auth/components/forgot-password-card.tsx) and route [`src/app/forgot-password/page.tsx`](file:///c:/Users/pauls/Desktop/skillos/skillos-web/src/app/forgot-password/page.tsx).
- [x] **Zod Validation & Sonner Toasts**: Added `forgotPasswordSchema` and `resetPasswordSchema` to [`schemas/auth.ts`](file:///c:/Users/pauls/Desktop/skillos/skillos-web/src/features/auth/schemas/auth.ts), with toast error/success handling.
- [x] **TechLearns Fluid Arrow & Centered Typography**:
  - Ported [`fluid_arrow.tsx`](file:///c:/Users/pauls/Desktop/skillos/skillos-web/src/components/ui/fluid-arrow.tsx) from `D:\cc\client\src\utils\fluid_arrow.tsx` with curved SVG arrowheads.
  - Centered heading and description on the Forgot Password card (`text-center` with `max-w-[340px] mx-auto`) for visual harmony.
  - Replaced standard icon with `<FluidArrowLeft size={16} strokeWidth={2.4} />` on "Back to sign in" and "Change email address".

### Milestone 3: Comprehensive Platform Feature Specification (Latest)
- [x] **Audited Reference Platform (`D:\cc`)**:
  - Examined NestJS backend (`D:\cc\server`), Docker sandbox runner (`D:\cc\judgebox`), Prisma schema, and corporate provisioning specification (`TECHLEARNS_SKILLOS_WORKSPACE_SPEC.md`).
- [x] **Authored Feature Implementation Specification**:
  - Created [`docs/FEATURE_IMPLEMENTATION_SPEC.md`](file:///c:/Users/pauls/Desktop/skillos/docs/FEATURE_IMPLEMENTATION_SPEC.md) detailing all 11 core modules:
    1. SkillOS™ Corporate Workspace & Credentials Engine (Corporate ID, Email alias `@techlearns.corp`, GitHub Org, Jira board, Cloud IDE).
    2. Corporate Engineering Simulations & Agile PR Review Engine (Jira backlog tickets, GitHub PR evaluation, static code analysis).
    3. Competitive Programming Arena & Problem Bank (LeetCode-style problems, POTD, test suites, live virtual contests).
    4. Code Execution Sandbox Engine (Judgebox) with multi-language Docker runners & AST plagiarism detector.
    5. Company-Specific Interview Preparation Tracks (Google, Amazon, Microsoft OA, DSA, System Design, Behavioral).
    6. Intensive Bootcamps & Cohort Upskilling Engine.
    7. Multi-Tenant Academic Campus & Cohort Governance (Institutions, Batches, CSV bulk roster ingestion, data isolation).
    8. Learning Pathways, Courses & Interactive Checkpoints.
    9. Verified Skill Passport™ & Proof-of-Work Telemetry (dynamic tamper-evident profile & employer verification).
    10. Capstone Projects, Community Forum & Engineering Blogs.
    11. AI Technical Coach & Diagnostic Recommendations.
  - Formulated full .NET 10 DDD solution mapping (`SkillOS.Domain`, `SkillOS.Persistance`, `SkillOS.Services`, `SkillOS.Api/Features/`) and Next.js 16 App Router UI blueprint (`skillos-web/src/features/`).
  - Defined 8-phase implementation roadmap.

### Milestone 4: Unified `/auth` Modes & Dedicated Password Routes (Latest)
- [x] **Standardized URL Structure**:
  - `/auth?mode=signin`: Direct link and view for Sign In.
  - `/auth?mode=signup`: Direct link and view for Sign Up.
  - `/forget-password`: Dedicated standalone route for Step 1 (Request OTP). Also aliased to `/forgot-password`.
  - `/create-password`: Dedicated standalone route for Step 2 (Verify OTP & Create new password).
- [x] **Create Password Screen Matching Figma**:
  - Retrieved exact Figma node specifications (`#1:1849`) via `figma` MCP server (`get_figma_data` and snapshot download).
  - Built dedicated [`CreatePasswordForm`](file:///c:/Users/pauls/Desktop/skillos/skillos-web/src/features/auth/components/create-password-form.tsx) and [`CreatePasswordCard`](file:///c:/Users/pauls/Desktop/skillos/skillos-web/src/features/auth/components/create-password-card.tsx).
  - Centered typography: Title **"Create new password"** and subtitle **"Please create a new password that you don’t use on any other site."**
  - Incorporates curved `FluidArrowLeft` for back navigation ("Change email address" / "Back to sign in").
  - Form inputs: "Create new password" and "Confirm new password" with `HiEye`/`HiEyeSlash` toggle, `PasswordStrength` meter, 6-digit OTP code input with resend cooldown timer.
  - Action button: full-width **"Change Password"** in `#5B2D91`.
  - Left hero retains the upward vector illustration (`auth-illustration.svg`) matching Figma frame `1:1849`.
  - Zero TypeScript errors (`bun x tsc --noEmit`) and verified in browser.
- [x] **Single Dynamic Container & Seamless Navigation**:
  - Built [`src/features/auth/components/auth-container.tsx`](file:///c:/Users/pauls/Desktop/skillos/skillos-web/src/features/auth/components/auth-container.tsx) and route [`src/app/auth/page.tsx`](file:///c:/Users/pauls/Desktop/skillos/skillos-web/src/app/auth/page.tsx).
  - Toggling between Sign In ↔ Sign Up updates URL via `router.replace("/auth?mode=...")`.
  - Submitting email on `/forget-password` advances to `/create-password?email=...`.
  - Clicking "Change email address" on `/create-password` returns to `/forget-password`.
  - Clicking "Forgot password?" on `/auth?mode=signin` navigates directly to `/forget-password`.
- [x] **Route Guards & Backward Compatibility**:
  - Registered `/auth`, `/forget-password`, `/forgot-password`, `/create-password` in `PUBLIC_PATHS` in [`src/proxy.ts`](file:///c:/Users/pauls/Desktop/skillos/skillos-web/src/proxy.ts).
  - Added redirect handlers from legacy routes (`/signin`, `/register`) to `/auth?mode=...`.

### Milestone 5: Asana Integration & Technical Documentation (Latest)
- [x] **Configured Asana MCP Server**: Integrated `@roychri/mcp-server-asana` in `~/.gemini/config/mcp_config.json` with user's verified Personal Access Token.
- [x] **Connected SkillOS Project in Asana**: Mapped workspace `My workspace` (`1219843343146507`) and project `SkillOS` (`1219842954099005`).
- [x] **Created Skill & Runbook**: Built [`.agents/skills/asana/SKILL.md`](file:///c:/Users/pauls/Desktop/skillos/.agents/skills/asana/SKILL.md) for direct task queries, comments, and updates.
- [x] **Completed Setup Technical Documentation Task**:
  - Updated task `Setup Technical Documentation (API Keys, Schemas etc.) on ASANA` (`1219843257193570`) with master architecture specifications, environment keys, database conventions, and module definitions.
  - Set status to **Done** (`1219843155839097`) and marked task complete.
- [x] **Populated Technical Specifications Section**: Created 7 dedicated specification tasks under section `SkillOS Technical Specifications / Requirements` (`1219848352379424`):
  - `SPEC-01: Architecture & Technology Stack` (`1219885189726350`)
  - `SPEC-02: Authentication & Security Engine` (`1219885190047845`)
  - `SPEC-03: Corporate Workspace & Credentials Engine` (`1219885177360062`)
  - `SPEC-04: Code Execution Sandbox & Judgebox Engine` (`1219890749264879`)
  - `SPEC-05: Competitive Programming Arena & Problem Bank` (`1219885190074126`)
  - `SPEC-06: Database Schema & Entity Relationships` (`1219892083774080`)
  - `SPEC-07: Phase 1 Implementation Roadmap & Sprint Plan` (`1219904393688722`)
- [x] **Marked Completed Development Tasks**:
  - `Connect Antigravity with Figma using MCP` (`1219842954099026` -> Done)
  - `Create Authentication Page from Figma` (`1219842954099012` -> Done)
  - `Auth Page developed (Frontend)` (`1219848352379433` -> Done)

---

## 🚀 Next Starting Points / Pending Tasks

When resuming work, here are the immediate next candidates:

1. **Commit Current Work**:
   - Commit completed Auth, Forgot Password, and Feature Spec docs on branch `feat/auth-page`.
2. **Begin Phase 1 Implementation (SkillOS™ Corporate Workspace & Credentials)**:
   - **Backend**:
     - Create entity `SkillOS.Domain/Entities/SkillOsWorkspace.cs` and `SprintTicket.cs`.
     - Create EF Core configuration `SkillOsWorkspaceConfiguration.cs` with snake_case conventions.
     - Add `DbSet<SkillOsWorkspace>` to `ApplicationDbContext.cs` and run migration `AddSkillOsWorkspace`.
     - Implement vertical slices in `SkillOS.Api/Features/SkillOs/` (`GetWorkspaceQuery`, `ProvisionWorkspaceCommand`).
   - **Frontend**:
     - Build `src/features/workspace/` with Corporate ID Badge (with QR code), GitHub integration status, and Jira sprint cards.
     - Add the SkillOS Command Dock to the portal header/navbar.

---

*Note: Update this document upon finishing each task to maintain continuous context across sessions.*

