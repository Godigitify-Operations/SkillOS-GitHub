---
name: new-feature
description: Scaffold a complete vertical CQRS feature slice for this .NET SkillOS project. Use when adding a new API capability, implementing a new business operation, or creating a new command or query. Covers Command, Handler, Validator, DTO, and FastEndpoints endpoint.
argument-hint: [OperationName] [Feature] [http-method]
disable-model-invocation: false
allowed-tools: Read, Glob, Grep, Write, Edit
---

# New Feature Scaffold — SkillOS Backend

You are scaffolding a new vertical CQRS slice for the **SkillOS** backend. This is a .NET 10 project using **FastEndpoints**, **MediatR**, **FluentValidation**, **ErrorOr**, and **Mapster**.

## Arguments

- `$ARGUMENTS[0]` = **OperationName** (e.g. `CreateRole`, `UpdateMenu`, `GetUserPermissions`)
- `$ARGUMENTS[1]` = **Feature** (e.g. `Users`, `InstituteCourses`) — the `SkillOS.Api/Features/{Feature}/` folder
- `$ARGUMENTS[2]` = **HTTP Method** (e.g. `POST`, `PUT`, `GET`, `DELETE`) — defaults to `POST` if omitted

Operation: **$ARGUMENTS[0]**
Feature: **$ARGUMENTS[1]**
Method: **$ARGUMENTS[2]**

---

## The layout every feature follows

```
SkillOS.Api/Features/{Feature}/
  {Feature}Group.cs               route prefix + Swagger tag for every endpoint in the folder
  Commands/{Op}/                  {Op}Command.cs · {Op}Handler.cs · {Op}Validator.cs
  Queries/{Op}/                   {Op}Query.cs   · {Op}Handler.cs · {Op}Validator.cs
                                  (+ {Op}Request.cs when the endpoint binds a different shape)
  DTOs/                           response DTOs and the feature's Mapster config
  Endpoints/                      {Op}Endpoint.cs — one endpoint class per file
  Shared/                         helpers used by more than one operation in this feature
```

- Namespace = folder: `SkillOS.Api.Features.{Feature}.Commands.{Op}`, `...{Feature}.DTOs`, and so on.
- One folder is one Swagger group is one route prefix. An operation that belongs to another group
  belongs in that folder — sign-in lives in `Auth`, not `Users`, because its routes are `/api/auth/*`.
- Handlers are always `{Op}Handler` — never `{Op}CommandHandler` / `{Op}QueryHandler`.
- One top-level type per file, except that a response DTO may keep the child types only it uses.

---

## Step 1 — Read existing examples

Before writing any file, read one existing slice end to end:

1. `SkillOS.Api/Features/Users/Commands/CreateUser/` (a command) or
   `SkillOS.Api/Features/Users/Queries/GetUserById/` (a query) — every file in it
2. `SkillOS.Api/Features/Users/Endpoints/CreateUserEndpoint.cs` and `SkillOS.Api/Features/Users/UsersGroup.cs`
3. `SkillOS.Api/Shared/Response/ResponseHandler.cs` for the `ProcessErrorOr*` helpers
4. `SkillOS.Domain/Base/` for the `DomainEntity` base class

---

## Step 2 — Determine the folder

`POST` / `PUT` / `PATCH` / `DELETE` → `SkillOS.Api/Features/{Feature}/Commands/{OperationName}/`

`GET` → `SkillOS.Api/Features/{Feature}/Queries/{OperationName}/`

If `Features/{Feature}/` does not exist yet, create `{Feature}Group.cs` first by copying
`Features/Users/UsersGroup.cs` and changing the class name, the prefix (`api/{kebab-feature}`) and
the tag.

---

## Step 3 — Create the files

Match the namespaces, usings and style of the slice you read.

### 3a. Command (or Query) — `Commands/{Op}/{Op}Command.cs`

```csharp
// Namespace: SkillOS.Api.Features.{Feature}.Commands.{Op}
// Implements IRequest<ErrorOr<{Response}>>
// Properties: only what the endpoint receives. Route values (Id, Slug…) are properties too.
```

### 3b. Validator — `Commands/{Op}/{Op}Validator.cs`

```csharp
// Namespace: SkillOS.Api.Features.{Feature}.Commands.{Op}
// Extends AbstractValidator<{Op}Command>; messages are ErrorCodes keys (see CLAUDE.md)
```

### 3c. Handler — `Commands/{Op}/{Op}Handler.cs`

```csharp
// Namespace: SkillOS.Api.Features.{Feature}.Commands.{Op}
// Implements IRequestHandler<{Op}Command, ErrorOr<{Response}>>
// Returns ErrorOr — never throws for an expected failure
// Repositories via constructor; Mapster for mapping
```

### 3d. Response DTO — `DTOs/{Response}.cs` (only if no existing DTO fits)

```csharp
// Namespace: SkillOS.Api.Features.{Feature}.DTOs
// Flat and serialization-friendly
```

### 3e. Endpoint — `Endpoints/{Op}Endpoint.cs`

Use `/new-endpoint` for the exact template. In short:

```csharp
// Namespace: SkillOS.Api.Features.{Feature}.Endpoints
// [SkillOSAccess(MenuTypes.X, PermissionType.Y)], [SkillOSAuthenticated], or AllowAnonymous()
// Configure():
//   Post("relative/route");        // exactly one route, relative to the group prefix
//   Group<{Feature}Group>();       // never WithTags — the group owns the tag
//   Summary(...)
// ExecuteAsync(): mediator.Send(...) then ResponseHandler.ProcessErrorOr*
```

---

## Step 4 — Verify conventions

- [ ] Files sit in `Commands/{Op}/` or `Queries/{Op}/`, and namespaces match the folders
- [ ] Handler is named `{Op}Handler` and returns `ErrorOr<T>`
- [ ] Validator targets the command/query, not a request class
- [ ] Endpoint has one route, relative to its group, and no `WithTags`
- [ ] A protected endpoint's menu is granted to some role (`RolePermissionConfiguration`) — see CLAUDE.md
- [ ] `dotnet build` is clean and the endpoint appears once, under its group, in `/swagger`
- [ ] No test files or test project created — the project has no automated tests, by decision

---

## Step 5 — Report

After creating all files, output a summary table:

| File | Path | Status |
|------|------|--------|
| Command | SkillOS.Api/Features/{Feature}/Commands/{Op}/{Op}Command.cs | ✓ Created |
| Validator | ... | ✓ Created |
| Handler | ... | ✓ Created |
| Response DTO | ... | ✓ Created / reused |
| Endpoint | ... | ✓ Created |

Then ask: "Do you want me to also create the domain entity or repository for this feature?"
