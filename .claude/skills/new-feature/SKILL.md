---
name: new-feature
description: Scaffold a complete vertical CQRS feature slice for this .NET SkillOS project. Use when adding a new API capability, implementing a new business operation, or creating a new command or query. Covers Command, Handler, Validator, DTO, and FastEndpoints endpoint.
argument-hint: [FeatureName] [DomainName] [http-method]
disable-model-invocation: false
allowed-tools: Read, Glob, Grep, Write, Edit
---

# New Feature Scaffold — SkillOS Backend

You are scaffolding a new vertical CQRS feature slice for the **SkillOS** backend. This is a .NET 10 project using **FastEndpoints**, **MediatR**, **FluentValidation**, **ErrorOr**, and **Mapster**.

## Arguments

- `$ARGUMENTS[0]` = **FeatureName** (e.g. `CreateRole`, `UpdateMenu`, `GetUserPermissions`)
- `$ARGUMENTS[1]` = **DomainName** (e.g. `Students`, `Institutes`, `Users`) — maps to the `SkillOS.Api/Features/{DomainName}/` folder
- `$ARGUMENTS[2]` = **HTTP Method** (e.g. `POST`, `PUT`, `GET`, `DELETE`) — defaults to `POST` if omitted

Feature: **$ARGUMENTS[0]**
Domain: **$ARGUMENTS[1]**
Method: **$ARGUMENTS[2]**

---

## Step 1 — Read existing examples

Before writing any file, read at least ONE existing feature for reference:

1. Read the directory listing: `SkillOS.Api/Features/Users/Commands/CreateUser/`
2. Read all files inside it to understand the exact pattern used
3. Read `SkillOS.Api/Features/Institutes/` for another example if needed
4. Read `SkillOS.Api/Utilities/ResponseHandler.cs` to understand error handling
5. Read `SkillOS.Domain/Base/` for DomainEntity base class

---

## Step 2 — Determine folder structure

The feature lives at:
```
SkillOS.Api/Features/{DomainName}/Commands/{FeatureName}/
```

If the HTTP method is `GET`, place it under `Queries/` instead of `Commands/`:
```
SkillOS.Api/Features/{DomainName}/Queries/{FeatureName}/
```

---

## Step 3 — Create the files

Create ALL of the following files. Match the namespace, using statements, and coding style exactly as in the existing features you read.

### 3a. Command (or Query) — `{FeatureName}Command.cs`

```csharp
// Namespace: SkillOS.Api.Features.{DomainName}.Commands.{FeatureName}
// Implement IRequest<ErrorOr<{FeatureName}Response>>
// Properties should be minimal — only what the endpoint receives
```

### 3b. Request DTO — `{FeatureName}Request.cs`

```csharp
// Namespace: SkillOS.Api.Features.{DomainName}.Commands.{FeatureName}
// Properties matching the JSON request body
// Used by FastEndpoints — NOT the MediatR command directly
```

### 3c. Response DTO — `{FeatureName}Response.cs`

```csharp
// Namespace: SkillOS.Api.Features.{DomainName}.Commands.{FeatureName}
// Represents the API response payload
// Keep it flat and serialization-friendly
```

### 3d. Validator — `{FeatureName}Validator.cs`

```csharp
// Namespace: SkillOS.Api.Features.{DomainName}.Commands.{FeatureName}
// Extends AbstractValidator<{FeatureName}Command>
// Use FluentValidation rules: NotEmpty, MaximumLength, EmailAddress, etc.
// Reference IStringLocalizer for error messages if needed
```

### 3e. Handler — `{FeatureName}CommandHandler.cs`

```csharp
// Namespace: SkillOS.Api.Features.{DomainName}.Commands.{FeatureName}
// Implements IRequestHandler<{FeatureName}Command, ErrorOr<{FeatureName}Response>>
// Use ErrorOr<T> for return: return Error.Conflict(...) or Result for success
// Inject repositories via constructor, use IUnitOfWork if mutations needed
// Use Mapster for mapping: command.Adapt<EntityType>()
```

### 3f. Endpoint — `{FeatureName}Endpoint.cs`

```csharp
// Namespace: SkillOS.Api.Features.{DomainName}.Commands.{FeatureName}
// Extends Endpoint<{FeatureName}Request, ApiResponse<{FeatureName}Response>>
// OR Endpoint<{FeatureName}Request> for non-returning endpoints
// Configure():
//   - Verbs(Http.{METHOD})
//   - Routes("{api-route}")
//   - Policies(SkillOSAccessAttribute.Policy) for protected routes
//   - AllowAnonymous() for public routes
// HandleAsync():
//   - Map request to command using Mapster or manual mapping
//   - Send via mediator.Send(command, ct)
//   - Use ResponseHandler to convert ErrorOr result to HTTP response
```

---

## Step 4 — Verify conventions

After creating all files, verify:
- [ ] Namespaces follow pattern `SkillOS.Api.Features.{DomainName}.Commands.{FeatureName}`
- [ ] All files use `global using` directives (no explicit `using` needed for common namespaces — check `GlobalUsings.cs`)
- [ ] Handler returns `ErrorOr<T>` — never throws exceptions
- [ ] Endpoint uses `ResponseHandler` utilities (e.g., `SendCreatedAsync`, `SendBadRequestAsync`)
- [ ] Validator inherits `AbstractValidator<{FeatureName}Command>` (NOT the request)
- [ ] No `async void` — all async methods return `Task` or `Task<T>`
- [ ] Route follows REST conventions (e.g., `/api/students`, `/api/students/{id}`)
- [ ] No test files or test project created — the project has no automated tests, by decision

---

## Step 5 — Report

After creating all files, output a summary table:

| File | Path | Status |
|------|------|--------|
| Command | SkillOS.Api/Features/{DomainName}/Commands/{FeatureName}/{FeatureName}Command.cs | ✓ Created |
| Request DTO | ... | ✓ Created |
| Response DTO | ... | ✓ Created |
| Validator | ... | ✓ Created |
| Handler | ... | ✓ Created |
| Endpoint | ... | ✓ Created |

Then ask: "Do you want me to also create the domain entity or repository for this feature?"
