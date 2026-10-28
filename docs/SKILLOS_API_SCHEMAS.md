# SkillOS — Comprehensive API Schemas & Data Contracts

> **Document Version:** 2.0.0-PROD  
> **Status:** Active API Specification & Engineering Baseline  
> **Target Framework:** .NET 10 Web API (FastEndpoints + MediatR) & Next.js 16 (React 19 + TypeScript 5.x)  
> **Base URL:** `https://api.skillos.dev/api/v1` (Local: `http://localhost:5000/api/v1`)  
> **Real-Time Hub:** `wss://api.skillos.dev/hubs/judgebox` (Local: `ws://localhost:5000/hubs/judgebox`)

---

## Table of Contents

- [1. Global API Standards & Response Envelopes](#1-global-api-standards--response-envelopes)
  - [1.1. Common Request Headers](#11-common-request-headers)
  - [1.2. Standard Response Envelopes](#12-standard-response-envelopes)
  - [1.3. HTTP Status Codes & Error Semantics](#13-http-status-codes--error-semantics)
- [2. Authentication & Identity Management](#2-authentication--identity-management)
  - [2.1. Authentication Architecture Flow](#21-authentication-architecture-flow)
  - [2.2. Dispatch Verification OTP](#22-dispatch-verification-otp)
  - [2.3. Verify OTP & Issue Proof Token](#23-verify-otp--issue-proof-token)
  - [2.4. User Registration (`signup`)](#24-user-registration-signup)
  - [2.5. User Sign In (`signin`)](#25-user-sign-in-signin)
  - [2.6. Session Refresh & Token Rotation](#26-session-refresh--token-rotation)
  - [2.7. Password Reset & Proof Verification](#27-password-reset--proof-verification)
- [3. SkillOS™ Corporate Workspace & Credentials Engine](#3-skillos-corporate-workspace--credentials-engine)
  - [3.1. Get Corporate Workspace Profile](#31-get-corporate-workspace-profile)
  - [3.2. Get Command Dock Telemetry](#32-get-command-dock-telemetry)
  - [3.3. Verify Corporate ID Badge (Public)](#33-verify-corporate-id-badge-public)
- [4. Competitive Programming Arena & Problem Bank](#4-competitive-programming-arena--problem-bank)
  - [4.1. List & Filter Problems](#41-list--filter-problems)
  - [4.2. Get Problem by Slug](#42-get-problem-by-slug)
  - [4.3. Get Problem of the Day (POTD)](#43-get-problem-of-the-day-potd)
- [5. Judgebox Code Execution Sandbox Engine](#5-judgebox-code-execution-sandbox-engine)
  - [5.1. Execution Workflow Architecture](#51-execution-workflow-architecture)
  - [5.2. Submit Code for Grading](#52-submit-code-for-grading)
  - [5.3. Get Submission Telemetry](#53-get-submission-telemetry)
  - [5.4. Run Custom Test Code](#54-run-custom-test-code)
  - [5.5. Real-Time SignalR Hub (`/hubs/judgebox`)](#55-real-time-signalr-hub-hubsjudgebox)
- [6. Corporate Agile Sprint & Jira Engine](#6-corporate-agile-sprint--jira-engine)
  - [6.1. Get Active Sprint Board](#61-get-active-sprint-board)
  - [6.2. Transition Ticket Status](#62-transition-ticket-status)
- [7. AST Plagiarism & Code Integrity Engine](#7-ast-plagiarism--code-integrity-engine)
  - [7.1. Trigger Cohort Code Scan](#71-trigger-cohort-code-scan)
  - [7.2. Get Plagiarism Report Details](#72-get-plagiarism-report-details)
- [8. Verified Skill Passport™ & Employer Search](#8-verified-skill-passport---employer-search)
  - [8.1. Public Verified Passport Profile](#81-public-verified-passport-profile)
  - [8.2. Employer Talent Search & Filter](#82-employer-talent-search--filter)
- [9. Academic Cohort & Institutional Governance](#9-academic-cohort--institutional-governance)
  - [9.1. Get Cohort Performance & Analytics](#91-get-cohort-performance--analytics)
  - [9.2. Bulk Member Onboarding](#92-bulk-member-onboarding)

---

## 1. Global API Standards & Response Envelopes

### 1.1. Common Request Headers

| Header | Required | Format / Type | Description |
|---|---|---|---|
| `Content-Type` | Yes (for POST/PUT/PATCH) | `application/json` | Request payload format. |
| `Accept` | Yes | `application/json` | Client accepted response format. |
| `Authorization` | Yes (Protected routes) | `Bearer <JWT>` | Short-lived RS256 JWT access token (15-min TTL). |
| `X-Request-Id` | Optional | `UUIDv4` | Client-generated tracing identifier for distributed idempotency. |
| `X-Tenant-Id` | Optional | `string` | Institutional partition key (e.g. `inst_mit_2026`). |

---

### 1.2. Standard Response Envelopes

#### 1.2.1. Standard Success Envelope (`ApiResponse<T>`)
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Resource retrieved successfully.",
  "data": {},
  "meta": {
    "page": 1,
    "pageSize": 20,
    "totalCount": 100,
    "totalPages": 5
  },
  "timestamp": "2026-10-26T17:35:00.000Z",
  "traceId": "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01"
}
```

#### 1.2.2. Standard Error Envelope (`ApiErrorResponse`)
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

---

### 1.3. HTTP Status Codes & Error Semantics

| Code | Status Phrase | Meaning & Recommended Client Behavior |
|---|---|---|
| `200` | OK | Request succeeded; payload delivered in `data`. |
| `201` | Created | Resource successfully persisted; returns newly created resource. |
| `202` | Accepted | Request accepted for asynchronous processing (e.g. Judgebox queue). |
| `204` | No Content | Action succeeded; no body payload returned. |
| `400` | Bad Request | Syntax or semantic validation failure (`VALIDATION_ERROR`). |
| `401` | Unauthorized | Missing, expired, or invalid JWT access token. Trigger refresh flow. |
| `403` | Forbidden | Authenticated user lacks RBAC permission or tenant boundary access. |
| `404` | Not Found | Requested entity does not exist. |
| `409` | Conflict | State conflict or duplicate unique key (e.g. duplicate email/handle). |
| `422` | Unprocessable | Well-formed JSON but business domain invariants failed. |
| `429` | Too Many Requests | Rate limit exceeded; inspect `Retry-After` header. |
| `500` | Internal Error | Unhandled server exception. Report with `traceId`. |

---

## 2. Authentication & Identity Management

### 2.1. Authentication Architecture Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as Learner / User
    participant Web as Next.js Web Client
    participant API as .NET 10 Web API
    participant DB as PostgreSQL
    participant Cache as Redis

    User->>Web: Enter Email / Phone
    Web->>API: POST /api/v1/auth/otp/dispatch
    API->>Cache: Rate limit check (Token Bucket: 5 / 10 min)
    API->>DB: Save hashed OTP & expiry (10 min)
    API-->>Web: 200 OK (Verification code sent)
    User->>Web: Enter 6-digit Code
    Web->>API: POST /api/v1/auth/otp/verify
    API->>DB: Validate OTP hash & consume
    API->>DB: Mint single-use Proof Token (10-min TTL)
    API-->>Web: 200 OK (Return Proof Token)
    User->>Web: Enter Password & Details
    Web->>API: POST /api/v1/auth/signup (Proof Token + Password)
    API->>DB: Validate & burn Proof Token
    API->>DB: Hash Password (Argon2id) & create User
    API-->>Web: 201 Created (In-Memory JWT + HttpOnly Refresh Cookie)
```

---

### 2.2. Dispatch Verification OTP

`POST /api/v1/auth/otp/dispatch`

> [!NOTE]
> Anonymous access. Protected by distributed Redis rate-limiting (maximum 5 dispatch calls per 10 minutes per IP/Target).

#### Request Headers
```http
Content-Type: application/json
Accept: application/json
```

#### Request Payload
```json
{
  "recipient": "learner@university.edu",
  "channel": "email",
  "purpose": "signup"
}
```

#### Field Specifications & Rules
| Field | Type | Required | Constraints / Validation |
|---|---|---|---|
| `recipient` | `string` | Yes | Valid email format (`^[^\s@]+@[^\s@]+\.[^\s@]+$`) or E.164 phone (`^\+[1-9]\d{1,14}$`). |
| `channel` | `string` | Yes | Enum: `"email"` \| `"sms"`. |
| `purpose` | `string` | Yes | Enum: `"signup"` \| `"forgot_password"` \| `"two_factor"`. |

#### Response (200 OK)
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Verification code dispatched successfully.",
  "data": {
    "recipient": "le***@university.edu",
    "expiresInSeconds": 600,
    "resendCooldownSeconds": 60
  },
  "timestamp": "2026-10-26T17:35:00.000Z",
  "traceId": "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01"
}
```

---

### 2.3. Verify OTP & Issue Proof Token

`POST /api/v1/auth/otp/verify`

#### Request Payload
```json
{
  "recipient": "learner@university.edu",
  "code": "482915",
  "purpose": "signup"
}
```

#### Field Specifications & Rules
| Field | Type | Required | Constraints / Validation |
|---|---|---|---|
| `recipient` | `string` | Yes | Target identifier matching dispatch call. |
| `code` | `string` | Yes | Exactly 6 numeric digits (`^\d{6}$`). |
| `purpose` | `string` | Yes | Enum matching the original dispatch purpose. |

#### Response (200 OK)
```json
{
  "success": true,
  "statusCode": 200,
  "message": "OTP verified successfully.",
  "data": {
    "proofToken": "prf_8f7b2a64c019409892cfa72439d5e1f0",
    "expiresAt": "2026-10-26T17:45:00.000Z",
    "purpose": "signup"
  },
  "timestamp": "2026-10-26T17:35:00.000Z"
}
```

#### Error Response (400 Bad Request)
```json
{
  "success": false,
  "statusCode": 400,
  "errorCode": "INVALID_OTP",
  "message": "The verification code provided is invalid or expired. 2 attempts remaining.",
  "timestamp": "2026-10-26T17:35:00.000Z"
}
```

---

### 2.4. User Registration (`signup`)

`POST /api/v1/auth/signup`

#### Request Payload
```json
{
  "fullName": "Siddharth Paul",
  "email": "learner@university.edu",
  "password": "CorrectHorseBatteryStaple!2026",
  "proofToken": "prf_8f7b2a64c019409892cfa72439d5e1f0",
  "institutionCode": "MIT-ENG-2026",
  "acceptTerms": true
}
```

#### Field Specifications & Rules
| Field | Type | Required | Constraints / Validation |
|---|---|---|---|
| `fullName` | `string` | Yes | 2 to 120 characters; letters, spaces, hyphens only. |
| `email` | `string` | Yes | Valid email address; must match recipient on `proofToken`. |
| `password` | `string` | Yes | Min 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 symbol. |
| `proofToken` | `string` | Yes | Valid, unconsumed token with `purpose == "signup"`. |
| `institutionCode`| `string` | No | Valid institution batch identifier code. |
| `acceptTerms` | `boolean` | Yes | Must be strictly `true`. |

#### Response (201 Created)
* **Response Headers:**
  * `Set-Cookie`: `skillos_refresh_token=rt_9fa8...; HttpOnly; Secure; SameSite=Lax; Path=/api/v1/auth; Max-Age=604800`

```json
{
  "success": true,
  "statusCode": 201,
  "message": "Account created successfully.",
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
  },
  "timestamp": "2026-10-26T17:35:00.000Z"
}
```

---

### 2.5. User Sign In (`signin`)

`POST /api/v1/auth/signin`

#### Request Payload
```json
{
  "email": "learner@university.edu",
  "password": "CorrectHorseBatteryStaple!2026",
  "rememberMe": true
}
```

#### Response (200 OK)
* **Response Headers:**
  * `Set-Cookie`: `skillos_refresh_token=rt_9fa8...; HttpOnly; Secure; SameSite=Lax; Path=/api/v1/auth; Max-Age=604800`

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
  },
  "timestamp": "2026-10-26T17:35:00.000Z"
}
```

#### Error Response (401 Unauthorized)
```json
{
  "success": false,
  "statusCode": 401,
  "errorCode": "INVALID_CREDENTIALS",
  "message": "Invalid email address or password provided.",
  "timestamp": "2026-10-26T17:35:00.000Z"
}
```

---

### 2.6. Session Refresh & Token Rotation

`POST /api/v1/auth/refresh`

> [!IMPORTANT]
> Reads `skillos_refresh_token` from `HttpOnly` cookie. Implements **Refresh Token Family Rotation**. If a revoked or already rotated token is re-submitted, the server immediately revokes all descendant tokens in the family to block stolen token replay attacks.

#### Response (200 OK)
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Session renewed successfully.",
  "data": {
    "accessToken": "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expiresIn": 900
  },
  "timestamp": "2026-10-26T17:35:00.000Z"
}
```

---

### 2.7. Password Reset & Proof Verification

`POST /api/v1/auth/password/reset`

#### Request Payload
```json
{
  "proofToken": "prf_8f7b2a64c019409892cfa72439d5e1f0",
  "newPassword": "SecureModernPassword#2026",
  "confirmPassword": "SecureModernPassword#2026"
}
```

#### Response (200 OK)
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Password updated successfully. Please sign in with your new credentials.",
  "timestamp": "2026-10-26T17:35:00.000Z"
}
```

---

## 3. SkillOS™ Corporate Workspace & Credentials Engine

### 3.1. Get Corporate Workspace Profile

`GET /api/v1/workspace/me`

#### Request Headers
```http
Authorization: Bearer <JWT_ACCESS_TOKEN>
Accept: application/json
```

#### Response (200 OK)
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Corporate workspace profile loaded.",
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
      "qrSignature": "8f3b019842afeb90d29487c8e71c",
      "badgeDownloadUrl": "https://cdn.skillos.dev/badges/SKL-94820.svg"
    },
    "simulatedTools": {
      "githubRepo": "https://github.com/techlearns-corp/student-spaul-sde",
      "jiraProjectKey": "SKLPRJ",
      "slackChannel": "#cohort-2026-engineering"
    }
  },
  "timestamp": "2026-10-26T17:35:00.000Z"
}
```

---

### 3.2. Get Command Dock Telemetry

`GET /api/v1/workspace/command-dock`

#### Response (200 OK)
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
  },
  "timestamp": "2026-10-26T17:35:00.000Z"
}
```

---

## 4. Competitive Programming Arena & Problem Bank

### 4.1. List & Filter Problems

`GET /api/v1/problems`

#### Query Parameters
| Parameter | Type | Required | Description / Allowed Values |
|---|---|---|---|
| `page` | `integer` | No | Page number (default: `1`). |
| `pageSize` | `integer` | No | Items per page (default: `20`, max: `100`). |
| `difficulty` | `string` | No | Enum: `"Easy"` \| `"Medium"` \| `"Hard"`. |
| `tags` | `string` | No | Comma-separated tags (e.g. `arrays,dp,trees`). |
| `search` | `string` | No | Substring search on title and description. |
| `status` | `string` | No | User-specific status filter: `"todo"` \| `"solved"` \| `"attempted"`. |

#### Response (200 OK)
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
  },
  "timestamp": "2026-10-26T17:35:00.000Z"
}
```

---

### 4.2. Get Problem by Slug

`GET /api/v1/problems/{slug}`

#### Response (200 OK)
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
    "descriptionMarkdown": "Given an array of integers `nums` and an integer `target`, return indices of the two numbers such that they add up to target.",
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
  },
  "timestamp": "2026-10-26T17:35:00.000Z"
}
```

---

## 5. Judgebox Code Execution Sandbox Engine

### 5.1. Execution Workflow Architecture

```mermaid
sequenceDiagram
    autonumber
    actor Learner
    participant Client as Next.js Web
    participant Hub as SignalR WebSocket Hub
    participant API as .NET 10 API
    participant Queue as Redis Execution Queue
    participant Box as Judgebox Docker Runner

    Learner->>Client: Click "Submit Solution"
    Client->>API: POST /api/v1/judgebox/submissions
    API->>Queue: Push Submission Job
    API-->>Client: 202 Accepted (submissionId: "8d3e9112...")
    Client->>Hub: SubscribeToSubmission("8d3e9112...")
    Queue->>Box: Dispatch Container Run
    Box-->>Hub: Emit "OnStateChange" (Running)
    Hub-->>Client: Stream State: Running
    loop For Each Test Case
        Box-->>Hub: Emit "OnTestCaseEvaluated" (Passed: true, 42ms)
        Hub-->>Client: Live Progress Update
    end
    Box->>API: Store Final Verdict & Telemetry
    Box-->>Hub: Emit "OnSubmissionComplete" (Verdict: Accepted)
    Hub-->>Client: Celebration & Stats Dialog
```

---

### 5.2. Submit Code for Grading

`POST /api/v1/judgebox/submissions`

#### Request Payload
```json
{
  "problemSlug": "two-sum",
  "languageId": "typescript",
  "sourceCode": "function twoSum(nums: number[], target: number): number[] {\n    const map = new Map<number, number>();\n    for (let i = 0; i < nums.length; i++) {\n        const complement = target - nums[i];\n        if (map.has(complement)) return [map.get(complement)!, i];\n        map.set(nums[i], i);\n    }\n    return [];\n}"
}
```

#### Response (202 Accepted)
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
  },
  "timestamp": "2026-10-26T17:35:00.000Z"
}
```

---

### 5.3. Get Submission Telemetry

`GET /api/v1/judgebox/submissions/{id}`

#### Response (200 OK - Finished State)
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
  },
  "timestamp": "2026-10-26T17:35:00.000Z"
}
```

---

### 5.4. Real-Time SignalR Hub (`/hubs/judgebox`)

Clients subscribe over WebSocket to receive streaming execution updates.

#### Client Invocations
```typescript
await hubConnection.invoke("SubscribeToSubmission", "8d3e9112-9840-41fa-8fbc-b4018274d812");
```

#### Server-Sent Events

1. **`OnStateChange`**
```json
{
  "submissionId": "8d3e9112-9840-41fa-8fbc-b4018274d812",
  "state": "Running",
  "timestamp": "2026-10-26T17:35:02.100Z"
}
```

2. **`OnTestCaseEvaluated`**
```json
{
  "submissionId": "8d3e9112-9840-41fa-8fbc-b4018274d812",
  "testCaseIndex": 14,
  "passed": true,
  "runtimeMs": 42,
  "memoryKb": 39400
}
```

3. **`OnSubmissionComplete`**
```json
{
  "submissionId": "8d3e9112-9840-41fa-8fbc-b4018274d812",
  "verdict": "Accepted",
  "runtimeMs": 62,
  "runtimePercentile": 88.4,
  "passedTestCases": 56,
  "totalTestCases": 56
}
```

---

## 6. Corporate Agile Sprint & Jira Engine

### 6.1. Get Active Sprint Board

`GET /api/v1/sprints/active`

#### Response (200 OK)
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
  },
  "timestamp": "2026-10-26T17:35:00.000Z"
}
```

---

### 6.2. Transition Ticket Status

`PATCH /api/v1/sprints/tickets/{ticketKey}/transition`

#### Request Payload
```json
{
  "targetStatus": "in_review",
  "linkedPrUrl": "https://github.com/techlearns-corp/student-spaul-sde/pull/4",
  "notes": "Ready for automated CI review."
}
```

#### Response (200 OK)
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Ticket transitioned to in_review successfully.",
  "data": {
    "ticketKey": "SKL-102",
    "status": "in_review",
    "updatedAt": "2026-10-26T17:35:00Z"
  },
  "timestamp": "2026-10-26T17:35:00.000Z"
}
```

---

## 7. AST Plagiarism & Code Integrity Engine

### 7.1. Trigger Cohort Code Scan

`POST /api/v1/integrity/scan`

> [!CAUTION]
> Restricted to roles: `Super_Admin`, `Faculty`, `Trainer`.

#### Request Payload
```json
{
  "problemSlug": "two-sum",
  "cohortId": "9b183491-4821-4fae-9821-b84729104019",
  "thresholdPercentage": 75.0
}
```

#### Response (200 OK)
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
  },
  "timestamp": "2026-10-26T17:35:00.000Z"
}
```

---

## 8. Verified Skill Passport™ & Employer Search

### 8.1. Public Verified Passport Profile

`GET /api/v1/passports/{handle}`

#### Response (200 OK)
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
      "hmac": "9fa1b849204...e71c",
      "signedAt": "2026-10-26T12:00:00Z",
      "issuer": "SkillOS Cryptographic Trust Root"
    }
  },
  "timestamp": "2026-10-26T17:35:00.000Z"
}
```

---

### 8.2. Employer Talent Search & Filter

`POST /api/v1/employers/candidates/search`

#### Request Payload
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

#### Response (200 OK)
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
  },
  "timestamp": "2026-10-26T17:35:00.000Z"
}
```

---

## 9. Academic Cohort & Institutional Governance

### 9.1. Get Cohort Performance & Analytics

`GET /api/v1/cohorts/{id}/analytics`

#### Response (200 OK)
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
  },
  "timestamp": "2026-10-26T17:35:00.000Z"
}
```
