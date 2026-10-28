# SkillOS — Backend Architecture & Engineering Best Practices Guide
## Clean Architecture · CQRS with MediatR · Modular Endpoints · EF Core 10 & PostgreSQL

> **Document Version:** 2.0.0-PROD  
> **Status:** Official Backend Engineering Standard  
> **Target Framework:** .NET 10 (C# 13) · ASP.NET Core · Entity Framework Core 10 (Npgsql)  
> **Architecture Style:** 4-Layer Clean Architecture + CQRS + Modular `IEndpoint` Pattern

---

## Table of Contents
1. [Architectural Philosophy & Solution Topology](#1-architectural-philosophy--solution-topology)
2. [Layer-by-Layer Responsibilities & Reference Rules](#2-layer-by-layer-responsibilities--reference-rules)
3. [The Modular Endpoint Pattern (`IEndpoint`)](#3-the-modular-endpoint-pattern-iendpoint)
4. [CQRS Pattern with MediatR (Commands & Queries)](#4-cqrs-pattern-with-mediatr-commands--queries)
5. [Persistence & PostgreSQL Best Practices (EF Core 10)](#5-persistence--postgresql-best-practices-ef-core-10)
6. [Error Handling & Response Envelope Standards](#6-error-handling--response-envelope-standards)
7. [Dependency Injection & Auto-Registration](#7-dependency-injection--auto-registration)
8. [Coding Standards, Naming & Anti-Patterns to Avoid](#8-coding-standards-naming--anti-patterns-to-avoid)

---

## 1. Architectural Philosophy & Solution Topology

The backend is built upon **Clean Architecture** principles (Dependency Inversion), ensuring the core domain logic remains completely decoupled from external frameworks, databases, and transport mechanisms.

```
┌────────────────────────────────────────────────────────────────────────┐
│                          SkillOS.Api (Presentation)                    │
│      (Minimal APIs, IEndpoint Discovery, Swagger, Middlewares, DI)     │
└───────────────────┬────────────────────────────────┬───────────────────┘
                    │ references                     │ references
                    ▼                                ▼
┌────────────────────────────────────────┐  ┌────────────────────────────┐
│      SkillOS.Application (Use Cases)   │  │   SkillOS.Persistence (DB) │
│   (Commands, Queries, MediatR Handlers,│  │(DbContext, EF Migrations, │
│     DTOs, FluentValidation, Business)  │  │  snake_case, Configurations│
└───────────────────┬────────────────────┘  └──────────────┬─────────────┘
                    │ references                           │ references
                    └───────────────────┬──────────────────┘
                                        ▼
                    ┌────────────────────────────────────────┐
                    │          SkillOS.Domain (Core)         │
                    │   (Pure Entities, Enums, Value Objects)│
                    │      *** ZERO EXTERNAL PACKAGES ***    │
                    └────────────────────────────────────────┘
```

### Golden Dependency Rule:
> **All dependencies point INWARD towards Domain.**  
> * `Domain` knows about **nothing**.
> * `Application` knows only about `Domain`.
> * `Persistence` knows about `Domain` (and optionally interfaces from `Application`).
> * `Api` composes `Application`, `Persistence`, and `Domain`.
> * **Never create circular references** (e.g. Domain must never reference Persistence or Api).

---

## 2. Layer-by-Layer Responsibilities & Reference Rules

### 2.1. `SkillOS.Domain` (Core Business Objects)
* **What belongs here:**
  * Entities (e.g., `User`, `SkillOsWorkspace`, `Problem`, `SprintTicket`).
  * Enums (e.g., `SubmissionVerdict`, `UserRole`, `TicketStatus`).
  * Domain Events and Value Objects.
* **Strict Constraints:**
  * **Zero external NuGet dependencies** (no EF Core, no ASP.NET, no MediatR).
  * Pure C# standard types (`Guid`, `string`, `int`, `DateTime`).
  * Enforces business invariants and state transitions.

```csharp
// Example: Domain/Entities/SkillOsWorkspace.cs
namespace SkillOS.Domain.Entities;

public class SkillOsWorkspace
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public string CorporateId { get; set; } = string.Empty;
    public string CorporateEmail { get; set; } = string.Empty;
    public string ForwardingEmail { get; set; } = string.Empty;
    public string OrganizationName { get; set; } = "TechLearns Global, Inc.";
    public string JobTitle { get; set; } = "Software Development Engineer Intern";
    public string Status { get; set; } = "active";
    public string QrSignature { get; set; } = string.Empty;
    public DateTime IssuedAt { get; set; } = DateTime.UtcNow;
    public DateTime ValidUntil { get; set; } = DateTime.UtcNow.AddYears(1);
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
```

---

### 2.2. `SkillOS.Application` (Use Cases & Business Logic)
* **What belongs here:**
  * **Commands & Handlers** (Write operations: Create, Update, Delete, Transition).
  * **Queries & Handlers** (Read operations: GetAll, GetById, Search, Filter).
  * **DTOs & ViewModels** (Data contracts returned to presentation).
  * **FluentValidation Rules** (Validating request inputs before execution).
* **Strict Constraints:**
  * Uses `MediatR` (`IRequest<T>`, `IRequestHandler<TRequest, TResponse>`).
  * Never directly handles HTTP requests, status codes, or JSON formatting.

---

### 2.3. `SkillOS.Persistence` (Database & EF Core)
* **What belongs here:**
  * `ApplicationDbContext` inheriting from EF Core's `DbContext`.
  * Entity Type Configurations (`IEntityTypeConfiguration<T>`).
  * Database Migrations (`Migrations/`).
  * PostgreSQL `Npgsql` extensions and `snake_case` naming conventions.
* **Strict Constraints:**
  * Must never reference `SkillOS.Api`.

---

### 2.4. `SkillOS.Api` (Presentation & HTTP Transport)
* **What belongs here:**
  * Modular endpoints implementing `IEndpoint`.
  * `Program.cs` startup pipeline and dependency injection wiring.
  * Middlewares (Global Exception Handling, JWT Auth, Logging).
  * Swagger / OpenAPI specifications.
* **Strict Constraints:**
  * Endpoints are **ultra-thin** (Receive HTTP &rarr; Send MediatR &rarr; Return HTTP Result).
  * No database queries or business calculations directly in endpoints.

---

## 3. The Modular Endpoint Pattern (`IEndpoint`)

Instead of bloated MVC Controllers where multiple methods share a 500-line file, we use the **Modular Minimal API** pattern (`IEndpoint`).

### 3.1. The Contract: `IEndpoint.cs`
Placed in `SkillOS.Api/Endpoints/IEndpoint.cs`:
```csharp
namespace SkillOS.Api.Endpoints;

public interface IEndpoint
{
    void MapEndpoint(IEndpointRouteBuilder app);
}
```

### 3.2. Automated Auto-Discovery: `EndpointExtensions.cs`
Placed in `SkillOS.Api/Endpoints/EndpointExtensions.cs`:
```csharp
using System.Reflection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace SkillOS.Api.Endpoints;

public static class EndpointExtensions
{
    public static IServiceCollection AddEndpoints(this IServiceCollection services, Assembly assembly)
    {
        var endpointTypes = assembly.GetTypes()
            .Where(t => !t.IsAbstract && !t.IsInterface && typeof(IEndpoint).IsAssignableFrom(t));

        foreach (var type in endpointTypes)
        {
            services.TryAddEnumerable(ServiceDescriptor.Transient(typeof(IEndpoint), type));
        }

        return services;
    }

    public static IApplicationBuilder MapEndpoints(this WebApplication app)
    {
        var endpoints = app.Services.GetRequiredService<IEnumerable<IEndpoint>>();
        foreach (var endpoint in endpoints)
        {
            endpoint.MapEndpoint(app);
        }
        return app;
    }
}
```

### 3.3. How to Write an Endpoint File (Example: `CreateWorkspaceEndpoint.cs`)
```csharp
using MediatR;
using SkillOS.Api.Endpoints;
using SkillOS.Application.Workspace.Commands.ProvisionWorkspace;

namespace SkillOS.Api.Endpoints.Workspace.Commands;

public class ProvisionWorkspaceEndpoint : IEndpoint
{
    public void MapEndpoint(IEndpointRouteBuilder app)
    {
        app.MapPost("/api/v1/skillos/provision", async (ProvisionWorkspaceCommand command, ISender mediator, CancellationToken ct) =>
        {
            var result = await mediator.Send(command, ct);
            return Results.Created($"/api/v1/skillos/workspace", result);
        })
        .WithName("ProvisionSkillOsWorkspace")
        .WithTags("SkillOS Workspace")
        .Produces(StatusCodes.Status201Created)
        .Produces(StatusCodes.Status400BadRequest);
    }
}
```

---

## 4. CQRS Pattern with MediatR (Commands & Queries)

Every action in the system is either a **Command** (State Changer) or a **Query** (Data Reader).

### 4.1. File Structure for Features
Group your CQRS handlers cleanly by feature:

```
SkillOS.Application/
└── Workspace/
    ├── Commands/
    │   ├── ProvisionWorkspace/
    │   │   ├── ProvisionWorkspaceCommand.cs
    │   │   ├── ProvisionWorkspaceCommandHandler.cs
    │   │   └── ProvisionWorkspaceValidator.cs
    │   └── UpdateTelemetry/
    └── Queries/
        ├── GetWorkspaceProfile/
        │   ├── GetWorkspaceProfileQuery.cs
        │   └── GetWorkspaceProfileQueryHandler.cs
        └── GetCommandDock/
```

### 4.2. Command Pattern Example (Writing Data)
Use C# `record` for commands — immutable, concise, and built-in equality comparison:

```csharp
// 1. The Command (Request)
using MediatR;
using SkillOS.Domain.Entities;

namespace SkillOS.Application.Workspace.Commands.ProvisionWorkspace;

public record ProvisionWorkspaceCommand(
    Guid UserId,
    string Track,
    string PersonalEmail,
    string FullName
) : IRequest<SkillOsWorkspace>;

// 2. The Handler (Business Logic)
public class ProvisionWorkspaceCommandHandler : IRequestHandler<ProvisionWorkspaceCommand, SkillOsWorkspace>
{
    private readonly ApplicationDbContext _db;

    public ProvisionWorkspaceCommandHandler(ApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<SkillOsWorkspace> Handle(ProvisionWorkspaceCommand request, CancellationToken ct)
    {
        // Generate corporate ID: e.g. TL-2026-DEV-8492
        var randomNum = new Random().Next(1000, 9999);
        var corporateId = $"TL-2026-{request.Track.ToUpper()}-{randomNum}";
        
        // Generate corporate alias: e.g. spaul@techlearns.corp
        var alias = $"{request.FullName.ToLower().Replace(" ", ".")}@techlearns.corp";

        var workspace = new SkillOsWorkspace
        {
            UserId = request.UserId,
            CorporateId = corporateId,
            CorporateEmail = alias,
            ForwardingEmail = request.PersonalEmail,
            QrSignature = Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(
                System.Text.Encoding.UTF8.GetBytes(corporateId + request.UserId)))
        };

        _db.SkillOsWorkspaces.Add(workspace);
        await _db.SaveChangesAsync(ct);

        return workspace;
    }
}
```

### 4.3. Query Pattern Example (Reading Data)
> [!TIP]
> Always use `.AsNoTracking()` for queries! It bypasses EF Core change tracking, cutting RAM usage and boosting query performance by 40–60%.

```csharp
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Domain.Entities;

namespace SkillOS.Application.Workspace.Queries.GetWorkspaceProfile;

public record GetWorkspaceProfileQuery(Guid UserId) : IRequest<SkillOsWorkspace?>;

public class GetWorkspaceProfileQueryHandler : IRequestHandler<GetWorkspaceProfileQuery, SkillOsWorkspace?>
{
    private readonly ApplicationDbContext _db;

    public GetWorkspaceProfileQueryHandler(ApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<SkillOsWorkspace?> Handle(GetWorkspaceProfileQuery request, CancellationToken ct)
    {
        return await _db.SkillOsWorkspaces
            .AsNoTracking()
            .FirstOrDefaultAsync(w => w.UserId == request.UserId, ct);
    }
}
```

---

## 5. Persistence & PostgreSQL Best Practices (EF Core 10)

### 5.1. Global `snake_case` Naming
PostgreSQL best practice requires lowercase table and column names (e.g. `skillos_workspaces`, `created_at`).

Always configure this in `ApplicationDbContext.cs`:
```csharp
protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
{
    base.OnConfiguring(optionsBuilder);
    // Automatically transforms PascalCase (CreatedAt) -> snake_case (created_at)
    optionsBuilder.UseSnakeCaseNamingConvention();
}
```

### 5.2. Mandatory UTC DateTime Converter
PostgreSQL `timestamptz` (Timestamp with Time Zone) strictly rejects non-UTC `DateTime` kinds in .NET.

Add this model configuration to ensure all `DateTime` properties are saved and read as UTC:
```csharp
protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
{
    configurationBuilder
        .Properties<DateTime>()
        .HaveConversion<UtcValueConverter>();
}

public class UtcValueConverter : Microsoft.EntityFrameworkCore.Storage.ValueConversion.ValueConverter<DateTime, DateTime>
{
    public UtcValueConverter() : base(
        v => v.Kind == DateTimeKind.Utc ? v : DateTime.SpecifyKind(v, DateTimeKind.Utc),
        v => DateTime.SpecifyKind(v, DateTimeKind.Utc))
    {
    }
}
```

### 5.3. Avoid N+1 Query Traps
* Never query inside a loop (`foreach (var user in users) { db.Workspaces.Find(user.Id); }`).
* Use `.Include()` eagerly or project into DTOs using `.Select()`:
```csharp
var workspaces = await _db.SkillOsWorkspaces
    .AsNoTracking()
    .Select(w => new WorkspaceSummaryDto(w.CorporateId, w.CorporateEmail, w.Status))
    .ToListAsync(ct);
```

---

## 6. Error Handling & Response Envelope Standards

### 6.1. Standard Response Envelope
All endpoints return predictable envelopes so the frontend can handle state declaratively:

```csharp
public record ApiResponse<T>(
    bool Success,
    int StatusCode,
    string Message,
    T? Data,
    string TraceId
);
```

### 6.2. Global Exception Middleware
Never let unhandled 500 exceptions leak internal stack traces to the client:
```csharp
app.UseExceptionHandler(errorApp =>
{
    errorApp.Run(async context =>
    {
        context.Response.StatusCode = StatusCodes.Status500InternalServerError;
        context.Response.ContentType = "application/json";

        var response = new {
            success = false,
            statusCode = 500,
            message = "An unexpected error occurred. Please contact support.",
            traceId = context.TraceIdentifier
        };

        await context.Response.WriteAsJsonAsync(response);
    });
});
```

---

## 7. Dependency Injection & Auto-Registration (`Program.cs`)

Your `Program.cs` stays clean and scalable regardless of how many hundreds of endpoints and handlers you create:

```csharp
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Endpoints;
using SkillOS.Persistence;

var builder = WebApplication.CreateBuilder(args);

// 1. PostgreSQL Database Configuration
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection"))
           .UseSnakeCaseNamingConvention());

// 2. MediatR Auto-Registration (Scans Application Assembly)
builder.Services.AddMediatR(cfg =>
    cfg.RegisterServicesFromAssembly(typeof(SkillOS.Application.AssemblyMarker).Assembly));

// 3. IEndpoint Auto-Discovery (Scans Api Assembly)
builder.Services.AddEndpoints(typeof(Program).Assembly);

// 4. Swagger UI Documentation
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new() { Title = "SkillOS Master Web API", Version = "v1" });
});

var app = builder.Build();

// 5. Middleware Pipeline
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();

// 6. Map All Discovered Endpoints
app.MapEndpoints();

app.Run();
```

---

## 8. Coding Standards, Naming & Anti-Patterns to Avoid

### 8.1. Golden Rules Checklist
* [x] **Always propagate `CancellationToken ct`:** Every async endpoint and EF Core query (`SaveChangesAsync(ct)`, `FirstOrDefaultAsync(ct)`) must accept the cancellation token to abort runaway queries when clients disconnect.
* [x] **Use `record` for DTOs and Requests:** Commands, queries, and DTOs should be immutable C# records.
* [x] **Use `.AsNoTracking()` on all read operations.**
* [x] **Never expose Database Entities directly in API Responses:** Always map to a response DTO or record so internal schema changes don't break frontend contracts.
* [x] **Never use `DateTime.Now`:** Always use `DateTime.UtcNow`.

### 8.2. Anti-Patterns to Avoid
| Anti-Pattern | Why it's harmful | Correct Practice |
|---|---|---|
| **Fat Controllers** | 1000-line controller handling 20 routes | Use **`IEndpoint`** (1 endpoint = 1 file). |
| **Logic in Endpoints** | Endpoints doing DB queries or math | Delegate everything to **MediatR Handlers**. |
| **Bypassing Cancellation** | `await _db.SaveChangesAsync()` | `await _db.SaveChangesAsync(ct)`. |
| **Tracking in Read Queries**| `_db.Problems.Where(...)` | `_db.Problems.AsNoTracking().Where(...)`. |
| **Raw SQL String Concat** | `_db.FromSqlRaw($"SELECT * WHERE id = {id}")` | Use LINQ parameterized queries (prevents SQL injection). |
| **Direct Entity Returns** | Returning `User` with password hash | Project to clean `UserResponseDto`. |
