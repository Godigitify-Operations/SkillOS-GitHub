---
name: new-endpoint
description: Scaffold a FastEndpoints endpoint for the SkillOS backend following all project conventions — SkillOSAccess attribute, ResponseHandler, MediatR, typed Results, ApiResponse wrapper. Use when adding any new HTTP endpoint.
argument-hint: "[create|update|delete|getbyid|getall|status] [EntityName] [Feature] [MenuType]"
disable-model-invocation: false
allowed-tools: Read, Glob, Grep, Write, Edit
---

# New Endpoint Scaffold — SkillOS Backend

You are creating a **FastEndpoints** endpoint for the **SkillOS** backend (.NET 10, FastEndpoints, MediatR, ErrorOr).

## Arguments

- `$ARGUMENTS[0]` = **OperationType** — one of: `create`, `update`, `delete`, `getbyid`, `getall`, `status`
  (or any custom verb — use best judgement for HTTP method and response shape)
- `$ARGUMENTS[1]` = **EntityName** — PascalCase entity name, e.g. `User`, `Role`, `Menu`
- `$ARGUMENTS[2]` = **Feature** — the folder under `SkillOS.Api/Features/`, e.g. `Users`, `InstituteCourses`
- `$ARGUMENTS[3]` = **MenuType** — `MenuTypes.{X}` value, e.g. `ManageUsers`, `InstituteCourses`

There is no Swagger-tag argument: the feature's `{Feature}Group` owns the tag and the route prefix.

Operation: **$ARGUMENTS[0]**
Entity: **$ARGUMENTS[1]**
Feature: **$ARGUMENTS[2]**
MenuType: **$ARGUMENTS[3]**

---

## Step 1 — Read project context

Before writing anything, read these files to confirm namespaces, existing types, and import paths:

1. List `SkillOS.Api/Features/$ARGUMENTS[2]/` to find existing Commands, Queries, DTOs, and Endpoints folders, and
   read its `{Feature}Group.cs` for the route prefix. A new feature folder needs one first — copy any
   existing group (e.g. `Features/Users/UsersGroup.cs`) and change the class, prefix and tag.
2. Read the **Command or Query** file that this endpoint will invoke (e.g. `Create{Entity}Command.cs`, `Get{Entity}ByIdQuery.cs`)
3. Read the **Response DTO** (e.g. `{Entity}Response.cs` or `{Entity}FullResponse.cs`)
4. Read one existing endpoint in the same domain folder for exact import style
5. Read `SkillOS.Api/Shared/ResponseHandler.cs` (or `SkillOS.Api/Utilities/ResponseHandler.cs`) to confirm available `ProcessErrorOr*` methods

---

## Step 2 — Determine the endpoint shape

Use the operation type to pick the correct pattern:

### `create` → POST, returns 201 Created

```csharp
[SkillOSAccess(MenuTypes.{MenuType}, PermissionType.Add)]
public class Create{Entity}Endpoint
    : Endpoint<Create{Entity}Command,
        Results<
            Created<ApiResponse<{Entity}Response>>,
            BadRequest<ApiErrorResponse>,
            Conflict<ApiErrorResponse>,
            NotFound<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Post("/");
        Group<{Feature}Group>();
        Summary(s => s.Summary = "Create a new {entity}");
    }

    public override async Task<...> ExecuteAsync(Create{Entity}Command req, CancellationToken ct)
    {
        var mediator = Resolve<IMediator>();
        var result = await mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrCreated(result, $"/api/{prefix}/{result.Value?.Id}");
    }
}
```

### `update` → PUT `/{id:guid}`, returns 200 OK

```csharp
[SkillOSAccess(MenuTypes.{MenuType}, PermissionType.Edit)]
public class Update{Entity}Endpoint
    : Endpoint<Update{Entity}Command,
        Results<
            Ok<ApiResponse<{Entity}Response>>,
            BadRequest<ApiErrorResponse>,
            NotFound<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Put("{id:guid}");
        Group<{Feature}Group>();
        Summary(s => s.Summary = "Update {entity}");
    }

    public override async Task<...> ExecuteAsync(Update{Entity}Command req, CancellationToken ct)
    {
        var mediator = Resolve<IMediator>();
        var result = await mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
```

### `delete` → DELETE `/{id:guid}`, returns 204 No Content

```csharp
[SkillOSAccess(MenuTypes.{MenuType}, PermissionType.Delete)]
public class Delete{Entity}Endpoint
    : Endpoint<Delete{Entity}Command,
        Results<
            NoContent,
            BadRequest<ApiErrorResponse>,
            NotFound<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Delete("{id:guid}");
        Group<{Feature}Group>();
        Summary(s => s.Summary = "Delete {entity}");
    }

    public override async Task<...> ExecuteAsync(Delete{Entity}Command req, CancellationToken ct)
    {
        var mediator = Resolve<IMediator>();
        var result = await mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrNoContentWithoutConflict(result);
    }
}
```

### `getbyid` → GET `/{id:guid}`, returns 200 OK — uses `EndpointWithoutRequest`

```csharp
[SkillOSAccess(MenuTypes.{MenuType}, PermissionType.View)]
public class Get{Entity}ByIdEndpoint
    : EndpointWithoutRequest<
        Results<
            Ok<ApiResponse<{Entity}Response>>,
            BadRequest<ApiErrorResponse>,
            NotFound<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Get("{id:guid}");
        Group<{Feature}Group>();
        Summary(s => s.Summary = "Get {entity} by ID");
    }

    public override async Task<...> ExecuteAsync(CancellationToken ct)
    {
        var id = Route<Guid>("id");
        var mediator = Resolve<IMediator>();
        var result = await mediator.Send(new Get{Entity}ByIdQuery(id), ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
```

### `getall` → GET (paginated list), returns 200 OK — binds `SearchQuery` / custom query from request

```csharp
[SkillOSAccess(MenuTypes.{MenuType}, PermissionType.View)]
public class Get{Entity}sEndpoint
    : Endpoint<Get{Entity}sQuery,
        Results<
            Ok<ApiResponse<PagedResult<{Entity}Response>>>,
            BadRequest<ApiErrorResponse>,
            NotFound<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Get("/");
        Group<{Feature}Group>();
        Summary(s => s.Summary = "Get {entity} list");
    }

    public override async Task<...> ExecuteAsync(Get{Entity}sQuery req, CancellationToken ct)
    {
        var mediator = Resolve<IMediator>();
        var result = await mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
```

### `status` → PUT `/{id:guid}/status`, returns 200 OK (change IsActive or similar status field)

```csharp
[SkillOSAccess(MenuTypes.{MenuType}, PermissionType.Edit)]
public class Change{Entity}StatusEndpoint
    : Endpoint<Change{Entity}StatusCommand,
        Results<
            Ok<ApiResponse<{Entity}Response>>,
            BadRequest<ApiErrorResponse>,
            NotFound<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Put("{id:guid}/status");
        Group<{Feature}Group>();
        Summary(s => s.Summary = "Enable or disable a {entity}");
    }

    public override async Task<...> ExecuteAsync(Change{Entity}StatusCommand req, CancellationToken ct)
    {
        var mediator = Resolve<IMediator>();
        var result = await mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
```

---

## Step 3 — Apply exact conventions

When generating the file:

1. **Namespace** — always `SkillOS.Api.Features.{Feature}.Endpoints`. The group class lives one level
   up, in `SkillOS.Api.Features.{Feature}`, so it needs no `using`.

2. **Usings** — always include all of these (match exact casing from existing endpoints):
   ```csharp
   using SkillOS.Api.Attributes;
   using SkillOS.Api.Features.{Domain}.Commands.{CommandFolder};   // or Queries
   using SkillOS.Api.Features.{Domain}.DTOs;
   using SkillOS.Api.Shared;
   using SkillOS.Api.Shared.Response;
   using SkillOS.Domain.Common;          // only for getall (PagedResult)
   using SkillOS.Domain.Enum;
   using FastEndpoints;
   using MediatR;
   using Microsoft.AspNetCore.Http.HttpResults;
   ```

3. **SkillOSAccess attribute** — always the first thing before the class declaration:
   ```csharp
   [SkillOSAccess(MenuTypes.{MenuType}, PermissionType.{Add|Edit|View|Delete})]
   ```
   - `create` → `PermissionType.Add`
   - `update` / `status` → `PermissionType.Edit`
   - `getbyid` / `getall` → `PermissionType.View`
   - `delete` → `PermissionType.Delete`

4. **Routes are relative to the group, and there is exactly one.** Write `Get("{id:guid}")`, not
   `Get("/api/users/{id:guid}")`; `"/"` is the group root. Never pass a second route or call
   `Verbs()` with two verbs — an alias is a second URL to secure and a second row in Swagger. Never
   set tags on the endpoint: the group sets the tag. Path segments are kebab-case; collections are
   plural. Caller-scoped resources use `me` (`me`, `me/permissions`). Don't put a fixed segment
   beside a parameter (`courses/university` next to `courses/{slug}`): the fixed word becomes a slug
   that can never be fetched.

5. **Route parameters are camelCase** — `{id:guid}`, `{courseSlug}`, `{labId}`. FastEndpoints binds
   them to the request's `Id` / `CourseSlug` / `LabId` properties case-insensitively. For
   `EndpointWithoutRequest`, read them with `Route<Guid>("id")`.

6. **Summary block** — use a single-line `Summary(s => s.Summary = "...")` for simple endpoints. Use the multi-line block when adding a `Description`:
   ```csharp
   Summary(s =>
   {
       s.Summary = "Short title";
       s.Description = "Longer explanation of the operation";
   });
   ```

7. **No constructor injection** — `IMediator` is always resolved via `Resolve<IMediator>()` inside `ExecuteAsync`, never injected through the constructor.

8. **Conflict response** — only add `Conflict<ApiErrorResponse>` to the Results union when the operation can logically produce a duplicate/conflict (typically `create` and sometimes `update`). Do NOT add it to `delete`, `getbyid`, `getall`, or `status` endpoints.

9. **File location** — always `SkillOS.Api/Features/{Feature}/Endpoints/{OperationType}{Entity}Endpoint.cs`, one endpoint class per file

---

## Step 4 — Write the file

Create the single endpoint file. Do not create the Command, Handler, DTO, or Validator — those already exist (or will be created by `/new-feature`). Do not write tests: the project has no automated tests, by decision.

---

## Step 5 — Report

Output:

```
✓ Created: SkillOS.Api/Features/{Feature}/Endpoints/{ClassName}.cs
```

Then show the complete generated file content so the user can review it.

If the MenuType argument was missing or unclear, remind the user:
> "Set the correct `MenuTypes.X` value — check `SkillOS.Domain/Enum/MenuTypes.cs` for the full list."
