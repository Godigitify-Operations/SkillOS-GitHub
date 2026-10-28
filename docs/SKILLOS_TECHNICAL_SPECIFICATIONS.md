# SkillOS — Master Technical & API Specifications

> **Document Version:** 2.0.0-PROD  
> **Status:** Architecture Reference & Engineering Baseline  
> **Target Runtimes:** .NET 10 (FastEndpoints + MediatR) & Next.js 16 (React 19 + TypeScript 5.x)  
> **Primary Datastore:** PostgreSQL 16+ & Redis 7.2+  
> **Code Sandbox Engine:** Judgebox (Ephemeral Network-Isolated Docker Containers)  
> **Dedicated API Schemas Document:** [`docs/SKILLOS_API_SCHEMAS.md`](file:///c:/Users/pauls/Desktop/skillos/docs/SKILLOS_API_SCHEMAS.md)

---

## 1. Global Architectural Standards & Protocols

### 1.1. System Context & Interaction Topology

```
┌────────────────────────────────────────────────────────────────────────┐
│                        Next.js 16 Web Portal                           │
│        (React 19, TypeScript, TanStack Query v5, Tailwind CSS v4)      │
└───────────────────┬────────────────────────────────┬───────────────────┘
                    │ HTTPS REST (Direct JSON API)   │ WSS (SignalR Hubs)
                    ▼                                ▼
┌────────────────────────────────────────────────────────────────────────┐
│                   .NET 10 Web API (FastEndpoints REPR)                 │
│ ┌────────────────────────────────────────────────────────────────────┐ │
│ │ Api Layer: FastEndpoints, FluentValidation, Global Exception Filter│ │
│ ├────────────────────────────────────────────────────────────────────┤ │
│ │ Application Layer: MediatR CQRS Commands/Queries, Domain Event Bus │ │
│ ├────────────────────────────────────────────────────────────────────┤ │
│ │ Domain Layer: Pure DDD Entities, Aggregates, Value Objects         │ │
│ ├────────────────────────────────────────────────────────────────────┤ │
│ │ Infrastructure Layer: EF Core 10, Npgsql, Redis Client, Docker API │ │
│ └────────────────────────────────────────────────────────────────────┘ │
└──────────────┬────────────────────┬────────────────────┬───────────────┘
               │                    │                    │
               ▼                    ▼                    ▼
     ┌──────────────────┐ ┌──────────────────┐ ┌──────────────────┐
     │  PostgreSQL 16+  │ │  Redis Cache &   │ │ Judgebox Sandbox │
     │ (Primary Store)  │ │   Message Bus    │ │ (Docker Runtimes)│
     └──────────────────┘ └──────────────────┘ └──────────────────┘
```

### 1.2. Standard Request & Response Envelope

All API endpoints strictly enforce standard JSON envelopes for predictable parsing.

#### Global Success Envelope (`ApiResponse<T>`)
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Resource retrieved successfully.",
  "data": { ... },
  "meta": {
    "page": 1,
    "pageSize": 20,
    "totalCount": 154,
    "totalPages": 8
  },
  "timestamp": "2026-10-26T17:35:00.000Z",
  "traceId": "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01"
}
```

#### Global Error Envelope (`ApiErrorResponse`)
```json
{
  "success": false,
  "statusCode": 400,
  "errorCode": "VALIDATION_ERROR",
  "message": "One or more validation errors occurred.",
  "errors": {
    "email": ["Invalid email address format."],
    "password": [
      "Password must be at least 8 characters.",
      "Password must contain at least one special character."
    ]
  },
  "timestamp": "2026-10-26T17:35:00.000Z",
  "traceId": "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01"
}
```

### 1.3. Global HTTP Status Code Dictionary
* `200 OK`: Request succeeded; response payload returned.
* `201 Created`: Resource successfully created (includes `Location` header).
* `204 No Content`: Action executed successfully; no payload returned.
* `400 Bad Request`: Syntax or semantic payload validation error (`VALIDATION_ERROR`).
* `401 Unauthorized`: Missing, expired, or invalid JWT access token (`UNAUTHORIZED`).
* `403 Forbidden`: Authenticated user lacks RBAC permission or tenant access (`FORBIDDEN`).
* `404 Not Found`: Targeted resource does not exist (`NOT_FOUND`).
* `409 Conflict`: Unique constraint violation (e.g. duplicate email/handle) (`RESOURCE_CONFLICT`).
* `422 Unprocessable Entity`: Business domain invariant failed (`DOMAIN_INVARIANT_FAILED`).
* `429 Too Many Requests`: Rate limit exceeded; client must inspect `Retry-After` (`RATE_LIMIT_EXCEEDED`).
* `500 Internal Server Error`: Unhandled server exception (`INTERNAL_SERVER_ERROR`).

---

## 2. Authentication, Session & Identity Engine

### 2.1. Complete Database DDL (`auth`)

```sql
-- Schema: auth & identity
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "citext";

CREATE TYPE user_role_enum AS ENUM (
    'Super_Admin',
    'Institution_Admin',
    'Faculty',
    'Trainer',
    'Learner',
    'Employer'
);

CREATE TYPE user_status_enum AS ENUM (
    'pending_verification',
    'active',
    'suspended',
    'archived'
);

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email CITEXT NOT NULL UNIQUE,
    phone_number VARCHAR(20) NULL UNIQUE,
    full_name VARCHAR(120) NOT NULL,
    avatar_url VARCHAR(500) NULL,
    password_hash VARCHAR(255) NOT NULL,
    role user_role_enum NOT NULL DEFAULT 'Learner',
    status user_status_enum NOT NULL DEFAULT 'pending_verification',
    email_verified_at TIMESTAMPTZ NULL,
    phone_verified_at TIMESTAMPTZ NULL,
    two_factor_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    two_factor_secret VARCHAR(128) NULL,
    institution_id UUID NULL,
    last_login_at TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ NULL
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_institution_id ON users(institution_id);
CREATE INDEX idx_users_status ON users(status);

CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(128) NOT NULL UNIQUE,
    family_id UUID NOT NULL,
    is_revoked BOOLEAN NOT NULL DEFAULT FALSE,
    replaced_by_token_id UUID NULL REFERENCES refresh_tokens(id),
    user_agent VARCHAR(300) NULL,
    ip_address INET NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_refresh_tokens_hash ON refresh_tokens(token_hash);
CREATE INDEX idx_refresh_tokens_family ON refresh_tokens(family_id);
CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens(user_id);

CREATE TABLE proof_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    token_hash VARCHAR(128) NOT NULL UNIQUE,
    subject VARCHAR(255) NOT NULL,
    purpose VARCHAR(50) NOT NULL, -- 'signup_proof', 'password_reset_proof'
    is_consumed BOOLEAN NOT NULL DEFAULT FALSE,
    consumed_at TIMESTAMPTZ NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_proof_tokens_hash ON proof_tokens(token_hash);
CREATE INDEX idx_proof_tokens_subject ON proof_tokens(subject);

CREATE TABLE verification_otps (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    recipient VARCHAR(255) NOT NULL,
    channel VARCHAR(20) NOT NULL, -- 'email', 'sms'
    otp_code_hash VARCHAR(128) NOT NULL,
    purpose VARCHAR(50) NOT NULL,
    attempts_count INT NOT NULL DEFAULT 0,
    max_attempts INT NOT NULL DEFAULT 5,
    is_used BOOLEAN NOT NULL DEFAULT FALSE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_otps_recipient_purpose ON verification_otps(recipient, purpose);
```

### 2.2. Authentication APIs Specification

#### 2.2.1. Request OTP / Dispatch Code
* **Endpoint:** `POST /api/v1/auth/otp/dispatch`
* **Access:** Anonymous (Rate Limited: 5 req / 10 min per IP/Target)
* **Headers:** `Content-Type: application/json`
* **Request Schema:**
```json
{
  "recipient": "learner@university.edu",
  "channel": "email",
  "purpose": "signup"
}
```
* **Validation Rules:**
  - `recipient`: Required, valid email or E.164 phone.
  - `channel`: Enum `email` | `sms`.
  - `purpose`: Enum `signup` | `forgot_password` | `two_factor`.
* **Response (200 OK):**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Verification code dispatched successfully.",
  "data": {
    "recipient": "le***@university.edu",
    "expiresInSeconds": 600,
    "resendCooldownSeconds": 60
  }
}
```

---

#### 2.2.2. Verify OTP & Issue Proof Token
* **Endpoint:** `POST /api/v1/auth/otp/verify`
* **Access:** Anonymous
* **Request Schema:**
```json
{
  "recipient": "learner@university.edu",
  "code": "482915",
  "purpose": "signup"
}
```
* **Response (200 OK):**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "OTP verified successfully.",
  "data": {
    "proofToken": "prf_8f7b2a64c019409892cfa72439d5",
    "expiresAt": "2026-10-26T17:45:00.000Z",
    "purpose": "signup"
  }
}
```
* **Response (400 Bad Request):**
```json
{
  "success": false,
  "statusCode": 400,
  "errorCode": "INVALID_OTP",
  "message": "The verification code provided is invalid or expired. 3 attempts remaining."
}
```

---

#### 2.2.3. User Registration (`signup`)
* **Endpoint:** `POST /api/v1/auth/signup`
* **Access:** Anonymous
* **Request Schema:**
```json
{
  "fullName": "Siddharth Paul",
  "email": "learner@university.edu",
  "password": "CorrectHorseBatteryStaple!2026",
  "proofToken": "prf_8f7b2a64c019409892cfa72439d5",
  "institutionCode": "MIT-ENG-2026",
  "acceptTerms": true
}
```
* **Validation Rules:**
  - `fullName`: String, 2 to 120 chars, regex `^[a-zA-Z\s.'-]+$`.
  - `password`: String, min 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 symbol.
  - `proofToken`: Required, valid unconsumed proof token.
  - `acceptTerms`: Must be `true`.
* **Response (201 Created):**
```json
{
  "success": true,
  "statusCode": 201,
  "message": "User account created successfully.",
  "data": {
    "user": {
      "id": "c7a88481-807d-4b8c-a129-b68dfc9d2f09",
      "email": "learner@university.edu",
      "fullName": "Siddharth Paul",
      "role": "Learner",
      "status": "active"
    },
    "accessToken": "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expiresIn": 900
  }
}
```
* **Cookies Issued:**
  - `skillos_refresh_token`: `rt_7a91fc...`; `HttpOnly`; `Secure`; `SameSite=Lax`; `Path=/api/v1/auth`; `Max-Age=604800`

---

#### 2.2.4. User Sign In (`signin`)
* **Endpoint:** `POST /api/v1/auth/signin`
* **Access:** Anonymous
* **Request Schema:**
```json
{
  "email": "learner@university.edu",
  "password": "CorrectHorseBatteryStaple!2026",
  "rememberMe": true
}
```
* **Response (200 OK):**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Signed in successfully.",
  "data": {
    "user": {
      "id": "c7a88481-807d-4b8c-a129-b68dfc9d2f09",
      "email": "learner@university.edu",
      "fullName": "Siddharth Paul",
      "role": "Learner",
      "avatarUrl": "https://cdn.skillos.dev/avatars/c7a88481.png",
      "institutionId": "48b1d402-9831-482f-b472-88f289d023bf"
    },
    "accessToken": "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expiresIn": 900
  }
}
```
* **Response (401 Unauthorized):**
```json
{
  "success": false,
  "statusCode": 401,
  "errorCode": "INVALID_CREDENTIALS",
  "message": "Invalid email address or password provided."
}
```

---

#### 2.2.5. Token Refresh & Family Rotation (`refresh`)
* **Endpoint:** `POST /api/v1/auth/refresh`
* **Access:** Cookie Auth (`skillos_refresh_token`)
* **Request:** Empty payload (reads `HttpOnly` cookie).
* **Security Mechanics:**
  - Validates `token_hash`.
  - Checks `is_revoked`. If revoked, revokes entire `family_id` (compromised token reuse detection) and returns `401`.
  - Generates new child `refresh_token`, assigns `replaced_by_token_id`, and issues new JWT.
* **Response (200 OK):**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Session renewed successfully.",
  "data": {
    "accessToken": "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expiresIn": 900
  }
}
```

---

#### 2.2.6. Create New Password (`create-password` / `reset-password`)
* **Endpoint:** `POST /api/v1/auth/password/reset`
* **Access:** Anonymous with Proof Token
* **Request Schema:**
```json
{
  "proofToken": "prf_8f7b2a64c019409892cfa72439d5",
  "newPassword": "SecureModernPassword#2026",
  "confirmPassword": "SecureModernPassword#2026"
}
```
* **Validation Rules:**
  - `proofToken`: Required, valid unconsumed token for `password_reset_proof`.
  - `newPassword`: Min 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 special char.
  - `confirmPassword`: Must match `newPassword` exactly.
* **Response (200 OK):**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Password updated successfully. Please sign in with your new credentials."
}
```

---

## 3. SkillOS™ Corporate Workspace & Credentials Engine

### 3.1. Complete Database DDL (`workspace`)

```sql
CREATE TYPE workspace_status_enum AS ENUM (
    'provisioning',
    'active',
    'suspended',
    'graduated'
);

CREATE TABLE skillos_workspaces (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    corporate_id VARCHAR(20) NOT NULL UNIQUE, -- 'SKL-94820'
    corporate_email VARCHAR(255) NOT NULL UNIQUE, -- 'spaul@techlearns.corp'
    forwarding_email VARCHAR(255) NOT NULL,
    organization_name VARCHAR(100) NOT NULL DEFAULT 'TechLearns Global, Inc.',
    job_title VARCHAR(100) NOT NULL DEFAULT 'Software Development Engineer Intern',
    status workspace_status_enum NOT NULL DEFAULT 'active',
    github_org_member VARCHAR(100) NULL,
    github_simulated_repo VARCHAR(255) NULL,
    qr_signature VARCHAR(255) NOT NULL, -- HMAC-SHA256 signature
    issued_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    valid_until TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_workspaces_corp_id ON skillos_workspaces(corporate_id);
CREATE INDEX idx_workspaces_user_id ON skillos_workspaces(user_id);

CREATE TABLE corporate_badges (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID NOT NULL REFERENCES skillos_workspaces(id) ON DELETE CASCADE,
    badge_type VARCHAR(50) NOT NULL, -- 'intern_id_card', 'security_clearance_l1'
    badge_svg TEXT NOT NULL,
    public_verification_url VARCHAR(500) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

### 3.2. Corporate Workspace APIs Specification

#### 3.2.1. Get Active Corporate Workspace Profile
* **Endpoint:** `GET /api/v1/workspace/me`
* **Access:** Bearer JWT (Learner/Faculty/Trainer)
* **Response (200 OK):**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Corporate workspace retrieved.",
  "data": {
    "workspaceId": "2bf15d48-8df3-4217-ba91-b97c0f837da1",
    "corporateId": "SKL-94820",
    "corporateEmail": "spaul@techlearns.corp",
    "forwardingEmail": "learner@university.edu",
    "organizationName": "TechLearns Global, Inc.",
    "department": "Core Platform Engineering",
    "jobTitle": "Software Development Engineer Intern",
    "status": "active",
    "issuedAt": "2026-10-01T00:00:00.000Z",
    "validUntil": "2027-10-01T00:00:00.000Z",
    "idCard": {
      "verificationUrl": "https://passport.skillos.dev/verify/SKL-94820",
      "qrSignature": "8f3b...e71c",
      "badgeDownloadUrl": "https://cdn.skillos.dev/badges/SKL-94820.svg"
    },
    "simulatedTools": {
      "githubRepo": "https://github.com/techlearns-corp/student-spaul-sde",
      "jiraProjectKey": "SKLPRJ",
      "slackChannel": "#cohort-2026-engineering"
    }
  }
}
```

---

#### 3.2.2. Get Command Dock Telemetry
* **Endpoint:** `GET /api/v1/workspace/command-dock`
* **Access:** Bearer JWT
* **Response (200 OK):**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Command dock telemetry retrieved.",
  "data": {
    "activeSprint": {
      "id": "sp_9831",
      "name": "Sprint 3: Enterprise Auth & Judgebox Runner",
      "daysRemaining": 4,
      "completedStoryPoints": 28,
      "totalStoryPoints": 42
    },
    "assignedTickets": {
      "todoCount": 2,
      "inProgressCount": 1,
      "inReviewCount": 1
    },
    "pullRequests": [
      {
        "id": "pr_104",
        "title": "feat(auth): implement RFC 7519 JWT verification",
        "ciStatus": "passing",
        "reviewStatus": "changes_requested",
        "reviewer": "Alex Morgan (Senior Staff Engineer)"
      }
    ],
    "dailyStreak": {
      "currentStreakDays": 14,
      "todayCompleted": true
    }
  }
}
```

---

## 4. Competitive Programming Arena & Problem Bank

### 4.1. Complete Database DDL (`arena`)

```sql
CREATE TYPE problem_difficulty_enum AS ENUM ('Easy', 'Medium', 'Hard');

CREATE TABLE problems (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug VARCHAR(120) NOT NULL UNIQUE,
    title VARCHAR(200) NOT NULL,
    difficulty problem_difficulty_enum NOT NULL,
    description_markdown TEXT NOT NULL,
    constraints_markdown TEXT NOT NULL,
    time_limit_ms INT NOT NULL DEFAULT 2000,
    memory_limit_mb INT NOT NULL DEFAULT 256,
    tags TEXT[] NOT NULL, -- ARRAY['Arrays', 'Sliding Window', 'Two Pointers']
    acceptance_rate NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    total_submissions INT NOT NULL DEFAULT 0,
    accepted_submissions INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_daily_challenge BOOLEAN NOT NULL DEFAULT FALSE,
    daily_challenge_date DATE NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_problems_slug ON problems(slug);
CREATE INDEX idx_problems_difficulty ON problems(difficulty);
CREATE INDEX idx_problems_daily_date ON problems(daily_challenge_date);

CREATE TABLE starter_code_templates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    problem_id UUID NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
    language_id VARCHAR(30) NOT NULL, -- 'typescript', 'csharp', 'python3', 'cpp', 'java'
    starter_code TEXT NOT NULL,
    solution_wrapper TEXT NOT NULL, -- hidden scaffolding to run against test input
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(problem_id, language_id)
);

CREATE TABLE test_cases (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    problem_id UUID NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
    ordinal_index INT NOT NULL,
    input_data TEXT NOT NULL,
    expected_output TEXT NOT NULL,
    is_sample BOOLEAN NOT NULL DEFAULT FALSE, -- visible in problem description
    explanation TEXT NULL,
    is_hidden BOOLEAN NOT NULL DEFAULT TRUE, -- private judge test case
    weight INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_test_cases_problem_sample ON test_cases(problem_id, is_sample);
```

### 4.2. Problem Bank APIs Specification

#### 4.2.1. Search & Filter Problems
* **Endpoint:** `GET /api/v1/problems`
* **Access:** Anonymous or Authenticated
* **Query Parameters:**
  - `page`: Integer, default `1`
  - `pageSize`: Integer, default `20` (max `100`)
  - `difficulty`: Enum `Easy` | `Medium` | `Hard`
  - `tags`: Comma-separated (e.g. `arrays,dynamic-programming`)
  - `search`: Keyword string (e.g. `median`)
  - `status`: Authenticated only (`todo` | `solved` | `attempted`)
* **Response (200 OK):**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Problems fetched successfully.",
  "data": [
    {
      "id": "e2a04918-a472-46a1-9bb4-7c5980892019",
      "slug": "two-sum",
      "title": "Two Sum",
      "difficulty": "Easy",
      "tags": ["Arrays", "Hash Table"],
      "acceptanceRate": 49.85,
      "isDailyChallenge": false,
      "userStatus": "solved"
    }
  ],
  "meta": {
    "page": 1,
    "pageSize": 20,
    "totalCount": 842,
    "totalPages": 43
  }
}
```

---

#### 4.2.2. Get Problem by Slug
* **Endpoint:** `GET /api/v1/problems/{slug}`
* **Access:** Anonymous or Authenticated
* **Response (200 OK):**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Problem details retrieved.",
  "data": {
    "id": "e2a04918-a472-46a1-9bb4-7c5980892019",
    "slug": "two-sum",
    "title": "Two Sum",
    "difficulty": "Easy",
    "descriptionMarkdown": "Given an array of integers `nums` and an integer `target`...",
    "constraintsMarkdown": "* `2 <= nums.length <= 10^4`\n* `-10^9 <= nums[i] <= 10^9`",
    "timeLimitMs": 2000,
    "memoryLimitMb": 256,
    "sampleTestCases": [
      {
        "input": "nums = [2,7,11,15], target = 9",
        "expectedOutput": "[0,1]",
        "explanation": "Because nums[0] + nums[1] == 9, we return [0, 1]."
      }
    ],
    "codeTemplates": {
      "typescript": "function twoSum(nums: number[], target: number): number[] {\n    \n};",
      "csharp": "public class Solution {\n    public int[] TwoSum(int[] nums, int target) {\n        \n    }\n}",
      "python3": "class Solution:\n    def twoSum(self, nums: List[int], target: int) -> List[int]:\n        pass"
    }
  }
}
```

---

## 5. Judgebox Code Execution Sandbox Engine

### 5.1. Complete Database DDL (`judgebox`)

```sql
CREATE TYPE submission_verdict_enum AS ENUM (
    'Queued',
    'Compiling',
    'Running',
    'Accepted',
    'Wrong_Answer',
    'Time_Limit_Exceeded',
    'Memory_Limit_Exceeded',
    'Runtime_Error',
    'Compilation_Error',
    'System_Error'
);

CREATE TABLE submissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    problem_id UUID NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
    language_id VARCHAR(30) NOT NULL,
    source_code TEXT NOT NULL,
    verdict submission_verdict_enum NOT NULL DEFAULT 'Queued',
    runtime_ms INT NULL,
    memory_kb INT NULL,
    compile_output TEXT NULL,
    passed_test_cases INT NOT NULL DEFAULT 0,
    total_test_cases INT NOT NULL DEFAULT 0,
    ast_fingerprint_hash VARCHAR(128) NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_submissions_user_problem ON submissions(user_id, problem_id);
CREATE INDEX idx_submissions_created_at ON submissions(created_at DESC);

CREATE TABLE submission_test_results (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    submission_id UUID NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
    test_case_id UUID NOT NULL REFERENCES test_cases(id) ON DELETE CASCADE,
    verdict submission_verdict_enum NOT NULL,
    runtime_ms INT NOT NULL,
    memory_kb INT NOT NULL,
    actual_output TEXT NULL,
    error_message TEXT NULL
);

CREATE INDEX idx_sub_test_results_submission ON submission_test_results(submission_id);
```

### 5.2. Judgebox APIs & Execution Contract

#### 5.2.1. Submit Code for Full Grading
* **Endpoint:** `POST /api/v1/judgebox/submissions`
* **Access:** Bearer JWT (Learner/Faculty)
* **Request Schema:**
```json
{
  "problemSlug": "two-sum",
  "languageId": "typescript",
  "sourceCode": "function twoSum(nums: number[], target: number): number[] {\n    const map = new Map<number, number>();\n    for (let i = 0; i < nums.length; i++) {\n        const complement = target - nums[i];\n        if (map.has(complement)) return [map.get(complement)!, i];\n        map.set(nums[i], i);\n    }\n    return [];\n}"
}
```
* **Response (202 Accepted):**
```json
{
  "success": true,
  "statusCode": 202,
  "message": "Submission queued for execution.",
  "data": {
    "submissionId": "8d3e9112-9840-41fa-8fbc-b4018274d812",
    "verdict": "Queued",
    "queuePosition": 2,
    "webSocketHub": "/hubs/judgebox",
    "streamTopic": "submission:8d3e9112-9840-41fa-8fbc-b4018274d812"
  }
}
```

---

#### 5.2.2. Get Submission Status & Final Telemetry
* **Endpoint:** `GET /api/v1/judgebox/submissions/{id}`
* **Access:** Bearer JWT (Owner or Faculty/Admin)
* **Response (200 OK - Finished State):**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Submission evaluation complete.",
  "data": {
    "submissionId": "8d3e9112-9840-41fa-8fbc-b4018274d812",
    "problemSlug": "two-sum",
    "languageId": "typescript",
    "verdict": "Accepted",
    "runtimeMs": 62,
    "runtimePercentile": 88.4,
    "memoryKb": 43200,
    "memoryPercentile": 74.2,
    "passedTestCases": 56,
    "totalTestCases": 56,
    "compileOutput": null,
    "completedAt": "2026-10-26T17:35:12.412Z"
  }
}
```

---

#### 5.2.3. Run Code Against Custom Sample Input
* **Endpoint:** `POST /api/v1/judgebox/run-custom`
* **Access:** Bearer JWT
* **Request Schema:**
```json
{
  "problemSlug": "two-sum",
  "languageId": "typescript",
  "sourceCode": "...",
  "customInput": "nums = [3,2,4], target = 6"
}
```
* **Response (200 OK):**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Custom run finished.",
  "data": {
    "verdict": "Accepted",
    "runtimeMs": 48,
    "memoryKb": 38100,
    "stdout": "[1,2]\n",
    "stderr": ""
  }
}
```

### 5.3. SignalR Real-Time WebSocket Hub Contract (`/hubs/judgebox`)

Clients subscribe to real-time events over WebSockets to avoid polling.

* **Client Invokes:** `SubscribeToSubmission(submissionId: string)`
* **Server Emits:**
  1. `OnStateChange(verdict: "Compiling" | "Running")`
  2. `OnTestCaseEvaluated(testIndex: number, passed: boolean, runtimeMs: number)`
  3. `OnSubmissionComplete(finalResult: SubmissionResultPayload)`

---

## 6. Simulated Corporate Agile Sprint & Jira Engine

### 6.1. Complete Database DDL (`agile`)

```sql
CREATE TYPE ticket_status_enum AS ENUM (
    'backlog',
    'todo',
    'in_progress',
    'in_review',
    'done'
);

CREATE TYPE ticket_priority_enum AS ENUM ('low', 'medium', 'high', 'critical');

CREATE TABLE sprints (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    workspace_id UUID NOT NULL REFERENCES skillos_workspaces(id) ON DELETE CASCADE,
    sprint_number INT NOT NULL,
    title VARCHAR(150) NOT NULL,
    goal TEXT NOT NULL,
    start_date TIMESTAMPTZ NOT NULL,
    end_date TIMESTAMPTZ NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE sprint_tickets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sprint_id UUID NOT NULL REFERENCES sprints(id) ON DELETE CASCADE,
    ticket_key VARCHAR(20) NOT NULL UNIQUE, -- 'SKL-101'
    title VARCHAR(200) NOT NULL,
    description_markdown TEXT NOT NULL,
    acceptance_criteria JSONB NOT NULL, -- [{"criterion": "...", "met": false}]
    story_points INT NOT NULL DEFAULT 3,
    priority ticket_priority_enum NOT NULL DEFAULT 'medium',
    status ticket_status_enum NOT NULL DEFAULT 'todo',
    github_branch_name VARCHAR(120) NULL,
    linked_pr_number INT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_sprint_tickets_sprint ON sprint_tickets(sprint_id);
CREATE INDEX idx_sprint_tickets_status ON sprint_tickets(status);
```

### 6.2. Sprint & Ticket APIs Specification

#### 6.2.1. Get Active Sprint Board
* **Endpoint:** `GET /api/v1/sprints/active`
* **Access:** Bearer JWT
* **Response (200 OK):**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Active sprint board loaded.",
  "data": {
    "sprint": {
      "id": "7a8109d1-3829-41fa-9192-b873199104fa",
      "sprintNumber": 2,
      "title": "Sprint 2: Real-Time Telemetry & AST Plagiarism",
      "goal": "Implement Redis Pub/Sub events and Tree-sitter AST hashing.",
      "startDate": "2026-10-20T00:00:00Z",
      "endDate": "2026-11-03T00:00:00Z"
    },
    "columns": {
      "todo": [
        {
          "ticketKey": "SKL-104",
          "title": "Configure seccomp sandbox policy for Docker runtime",
          "storyPoints": 5,
          "priority": "critical"
        }
      ],
      "in_progress": [
        {
          "ticketKey": "SKL-102",
          "title": "Integrate SignalR hub for live contest leaderboards",
          "storyPoints": 3,
          "priority": "high",
          "githubBranchName": "feature/skl-102-signalr-leaderboard"
        }
      ],
      "in_review": [],
      "done": [
        {
          "ticketKey": "SKL-100",
          "title": "Design PostgreSQL snake_case database migrations",
          "storyPoints": 2,
          "priority": "medium"
        }
      ]
    }
  }
}
```

---

#### 6.2.2. Transition Ticket Status
* **Endpoint:** `PATCH /api/v1/sprints/tickets/{ticketKey}/transition`
* **Access:** Bearer JWT
* **Request Schema:**
```json
{
  "targetStatus": "in_review",
  "linkedPrUrl": "https://github.com/techlearns-corp/student-spaul-sde/pull/4",
  "notes": "Ready for automated CI review."
}
```
* **Validation Rules:**
  - Status progression must follow valid DAG: `todo` &rarr; `in_progress` &rarr; `in_review` &rarr; `done`.
  - Moving to `in_review` requires non-null `linkedPrUrl`.
* **Response (200 OK):**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Ticket transitioned to in_review successfully.",
  "data": {
    "ticketKey": "SKL-102",
    "status": "in_review",
    "updatedAt": "2026-10-26T17:35:00Z"
  }
}
```

---

## 7. AST Plagiarism & Code Integrity Engine

### 7.1. Architecture & DDL (`integrity`)

SkillOS uses language-specific Tree-sitter grammars to parse source submissions into Concrete Syntax Trees (CST), normalizes variable identifiers and trivia, computes tree subtree hash fingerprints, and evaluates code similarity via Jaccard n-gram indexing.

```sql
CREATE TABLE ast_fingerprints (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    submission_id UUID NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
    language_id VARCHAR(30) NOT NULL,
    node_count INT NOT NULL,
    fingerprint_hash VARCHAR(128) NOT NULL,
    subtree_hashes BIGINT[] NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_ast_fingerprints_hash ON ast_fingerprints(fingerprint_hash);

CREATE TABLE plagiarism_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    submission_a_id UUID NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
    submission_b_id UUID NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
    similarity_score NUMERIC(5,2) NOT NULL, -- e.g. 94.50 %
    matched_token_count INT NOT NULL,
    diff_payload JSONB NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'flagged', -- 'flagged', 'cleared', 'confirmed_violation'
    reviewed_by UUID NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_plagiarism_scores ON plagiarism_reports(similarity_score DESC);
```

### 7.2. Integrity APIs Specification

#### 7.2.1. Trigger Integrity Scan
* **Endpoint:** `POST /api/v1/integrity/scan`
* **Access:** Role: `Super_Admin`, `Faculty`, `Trainer`
* **Request Schema:**
```json
{
  "problemSlug": "two-sum",
  "cohortId": "9b183491-4821-4fae-9821-b84729104019",
  "thresholdPercentage": 75.0
}
```
* **Response (200 OK):**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Integrity scan completed.",
  "data": {
    "scannedSubmissions": 124,
    "flaggedPairsCount": 2,
    "reports": [
      {
        "reportId": "d9821fa0-8291-49b2-b481-9871a4821092",
        "studentA": {
          "id": "c7a88481-807d-4b8c-a129-b68dfc9d2f09",
          "name": "Student A"
        },
        "studentB": {
          "id": "18a99214-7214-41a2-9214-c71982491042",
          "name": "Student B"
        },
        "similarityPercentage": 96.8,
        "matchedAstNodes": 142
      }
    ]
  }
}
```

---

## 8. Verified Skill Passport™ & Employer Discovery API

### 8.1. Architecture & DDL (`passport`)

```sql
CREATE TABLE skill_passports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    public_handle VARCHAR(60) NOT NULL UNIQUE,
    headline VARCHAR(200) NOT NULL,
    bio TEXT NULL,
    overall_percentile NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    solved_problems_count INT NOT NULL DEFAULT 0,
    reviewed_prs_count INT NOT NULL DEFAULT 0,
    streak_days INT NOT NULL DEFAULT 0,
    hmac_sha256_seal VARCHAR(128) NOT NULL,
    is_public BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE skill_category_scores (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    passport_id UUID NOT NULL REFERENCES skill_passports(id) ON DELETE CASCADE,
    category_name VARCHAR(60) NOT NULL, -- 'Data Structures', 'System Design', 'Algorithms'
    score_points INT NOT NULL DEFAULT 0,
    calibrated_percentile NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    verified_challenges_count INT NOT NULL DEFAULT 0,
    UNIQUE(passport_id, category_name)
);
```

### 8.2. Passport APIs Specification

#### 8.2.1. Public Verified Passport Profile
* **Endpoint:** `GET /api/v1/passports/{handle}`
* **Access:** Public Anonymous
* **Response (200 OK):**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Skill Passport verified.",
  "data": {
    "handle": "siddharth-paul",
    "fullName": "Siddharth Paul",
    "headline": "Junior Software Engineer | Core Systems & Algorithms",
    "corporateId": "SKL-94820",
    "organization": "TechLearns Global, Inc.",
    "overallPercentile": 94.6,
    "metrics": {
      "problemsSolved": 184,
      "sprintTicketsDelivered": 16,
      "pullRequestsReviewed": 12,
      "consecutiveStreakDays": 42
    },
    "categoryScores": [
      {
        "category": "Algorithms & Problem Solving",
        "percentile": 96.2,
        "verifiedCredentials": 48
      },
      {
        "category": "Clean Architecture & Design",
        "percentile": 92.8,
        "verifiedCredentials": 16
      }
    ],
    "verificationSeal": {
      "hmac": "9fa1b8...e71c",
      "signedAt": "2026-10-26T12:00:00Z",
      "issuer": "SkillOS Cryptographic Trust Root"
    }
  }
}
```

---

#### 8.2.2. Employer Talent Search & Filter
* **Endpoint:** `POST /api/v1/employers/candidates/search`
* **Access:** Role: `Employer`, `Super_Admin`
* **Request Schema:**
```json
{
  "minPercentile": 85.0,
  "tags": ["Algorithms", "Clean Architecture"],
  "minSprintTickets": 10,
  "institutionIds": ["48b1d402-9831-482f-b472-88f289d023bf"],
  "page": 1,
  "pageSize": 25
}
```
* **Response (200 OK):**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Candidate talent pool queried.",
  "data": [
    {
      "passportHandle": "siddharth-paul",
      "fullName": "Siddharth Paul",
      "overallPercentile": 94.6,
      "institutionName": "National Institute of Technology",
      "solvedCount": 184,
      "topSkills": ["TypeScript", ".NET 10", "PostgreSQL", "Algorithms"]
    }
  ],
  "meta": {
    "page": 1,
    "pageSize": 25,
    "totalCount": 38,
    "totalPages": 2
  }
}
```

---

## 9. Academic Cohort & Institutional Governance Engine

### 9.1. Complete Database DDL (`academic`)

```sql
CREATE TABLE institutions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug VARCHAR(80) NOT NULL UNIQUE,
    legal_name VARCHAR(200) NOT NULL,
    domain_whitelist TEXT[] NOT NULL, -- ARRAY['nit.edu', 'university.ac.in']
    subscription_tier VARCHAR(50) NOT NULL DEFAULT 'enterprise_campus',
    max_cohorts INT NOT NULL DEFAULT 50,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE cohorts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    institution_id UUID NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL, -- 'Batch 2026 - Computer Science & Engineering'
    code VARCHAR(30) NOT NULL UNIQUE, -- 'CSE-2026-A'
    faculty_lead_id UUID NOT NULL REFERENCES users(id),
    trainer_id UUID NULL REFERENCES users(id),
    start_date DATE NOT NULL,
    graduation_date DATE NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE cohort_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cohort_id UUID NOT NULL REFERENCES cohorts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(30) NOT NULL DEFAULT 'enrolled',
    UNIQUE(cohort_id, user_id)
);

CREATE INDEX idx_cohort_members_cohort ON cohort_members(cohort_id);
CREATE INDEX idx_cohort_members_user ON cohort_members(user_id);
```

### 9.2. Cohort APIs Specification

#### 9.2.1. Cohort Performance & Velocity Telemetry
* **Endpoint:** `GET /api/v1/cohorts/{id}/analytics`
* **Access:** Role: `Institution_Admin`, `Faculty`, `Trainer`, `Super_Admin`
* **Response (200 OK):**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Cohort analytics computed successfully.",
  "data": {
    "cohortId": "9b183491-4821-4fae-9821-b84729104019",
    "cohortName": "Batch 2026 - Computer Science & Engineering",
    "totalStudents": 64,
    "activeLearnersLast7Days": 58,
    "averageProblemsSolved": 82.4,
    "averageSprintVelocityPoints": 22.8,
    "atRiskStudentsCount": 3,
    "topicProficiencies": [
      { "topic": "Arrays & Hash Maps", "classAveragePercentile": 84.2 },
      { "topic": "Trees & Graphs", "classAveragePercentile": 67.5 },
      { "topic": "Dynamic Programming", "classAveragePercentile": 52.1 }
    ]
  }
}
```

---

## 10. Implementation Roadmap & Phased Execution Plan

| Phase | Milestone Name | Subsystems Implemented | Deliverables | Status |
|---|---|---|---|---|
| **Phase 1** | **Corporate Workspace & Credentials** | `skillos_workspaces`, Badges, Command Dock | .NET Entity mapping, QR generation, Next.js Command Dock | **ACTIVE** |
| **Phase 2** | **Competitive Problem Bank** | `problems`, `starter_code_templates`, Test Cases | Catalog search, Markdown viewer, Code editor | Queued |
| **Phase 3** | **Judgebox Sandbox Execution** | Docker ephemeral runners, Seccomp policies | Multi-language runner (TS, C#, Python, C++), SignalR hub | Queued |
| **Phase 4** | **Simulated Agile Sprint Engine** | `sprints`, `sprint_tickets`, Jira Kanban | Drag-drop Kanban board, Acceptance criteria checker | Queued |
| **Phase 5** | **AST Plagiarism Integrity Engine** | Tree-sitter parsers, Subtree hashing | Side-by-side diff viewer, Similarity report generator | Queued |
| **Phase 6** | **Verified Skill Passport™** | `skill_passports`, Calibrated percentiles | Public shareable passport, Employer talent query | Queued |
| **Phase 7** | **Academic Cohort Governance** | `institutions`, `cohorts`, CSV onboarding | Institutional dashboard, Cohort analytics heatmaps | Queued |
| **Phase 8** | **Employer Challenge & Sourcing** | Hiring challenge modules, Candidate sourcing | Sponsored OA contest engine, Interview sandbox | Queued |

---

## 11. Security Governance & Threat Matrix

| Threat Vector | Attack Scenario | Architectural Defense & Mitigation |
|---|---|---|
| **Token Hijacking** | XSS steals JWT access token from localStorage | **Access token stored strictly in-memory**; refresh token sealed in `HttpOnly`, `SameSite=Lax`, `Secure` cookie. |
| **Replay Attacks** | Stolen refresh token used to mint sessions | **Family-based token rotation**; re-use of an invalidated token triggers automatic revocation of entire family. |
| **Remote Code Execution (RCE)** | Malicious code in Judgebox attempts host escape | **Ephemeral rootless Docker container**, `unshare` network isolation (zero internet access), seccomp syscall whitelist. |
| **Resource Starvation (Fork Bomb)** | Submission spawns infinite threads | Linux cgroups limits: `pids.max = 32`, CPU hard cap: `2.0s`, RAM ceiling: `256MB`. |
| **Brute Force & Credential Stuffing** | Automated login / OTP guessing | Distributed rate limiting via **Redis token bucket** (5 attempts / 10 minutes per IP/Target). |
| **Passport Tampering** | Student alters percentile rating in payload | **HMAC-SHA256 signature** generated with server secret key; public QR verification checks raw database state. |
