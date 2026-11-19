---
name: add-entity
description: Add a new Domain entity to the SkillOS following DDD patterns. Use when creating a new aggregate root, sub-entity, or value object. Creates the domain class, EF Core entity configuration, repository interface, repository implementation, and registers it in ApplicationDbContext.
argument-hint: [EntityName] [AggregateName]
disable-model-invocation: false
allowed-tools: Read, Glob, Grep, Write, Edit
---

# Add Domain Entity — SkillOS Backend

You are adding a new domain entity to the **SkillOS** project. This is a .NET 10 DDD project with EF Core (Npgsql/PostgreSQL), snake_case column naming, and a Repository pattern.

## Arguments

- `$ARGUMENTS[0]` = **EntityName** — the C# class name (e.g. `Role`, `Menu`, `Permission`)
- `$ARGUMENTS[1]` = **AggregateName** (optional) — parent aggregate if this is a sub-entity (e.g. `User`, `Role`). Leave blank if this is a new aggregate root.

Entity: **$ARGUMENTS[0]**
Aggregate: **$ARGUMENTS[1]**

---

## Step 1 — Read existing domain patterns

Before writing any code, read these files to understand the existing domain patterns:

1. `SkillOS.Domain/Base/` — read ALL files to understand DomainEntity, base classes, domain events
2. `SkillOS.Domain/Data/` or `SkillOS.Domain/User/` — read an existing entity (e.g. `User.cs`)
3. `SkillOS.Domain/Events/` — read domain event classes
4. `SkillOS.Persistance/ApplicationDbContext.cs` — understand DbSet registration and domain event dispatch
5. `SkillOS.Persistance/Configuration/` — read one existing entity configuration
6. `SkillOS.Persistance/Implementations/BaseRepository.cs` — understand base repository
7. `SkillOS.Persistance/Interfaces/` — read an existing repository interface

---

## Step 2 — Create the Domain Entity

**Path:** `SkillOS.Domain/{EntityName}/{EntityName}.cs`

```csharp
// Namespace: SkillOS.Domain.{EntityName}
// Inherit from DomainEntity (or appropriate base from SkillOS.Domain.Base)
// Properties:
//   - Use auto-properties with { get; private set; }
//   - Provide a static factory method: public static {EntityName} Create(...)
//   - In Create(), raise domain events: AddDomainEvent(new EntityCreatedEvent(this))
//   - Provide Update() method that raises EntityUpdatedEvent
//   - NO public setters on Id or audit fields — let the base class manage them
// Enums:
//   - If the entity has status/type enums, create them in SkillOS.Domain/Enum/
```

---

## Step 3 — Create EF Core Entity Configuration

**Path:** `SkillOS.Persistance/Configuration/{EntityName}Configuration.cs`

```csharp
// Namespace: SkillOS.Persistance.Configuration
// Implements IEntityTypeConfiguration<{EntityName}>
// Follow snake_case convention for column names (e.g. ToTable("entity_name"))
// Configure:
//   - HasKey(x => x.Id)
//   - Property mappings with .HasColumnName("column_name")
//   - Required/optional constraints
//   - String length limits: .HasMaxLength(N)
//   - Relationships: HasOne/HasMany with foreign keys
//   - Indexes: HasIndex for frequently queried fields
// DO NOT use data annotations — use fluent API only
```

---

## Step 4 — Register in ApplicationDbContext

**Path:** `SkillOS.Persistance/ApplicationDbContext.cs`

Add the DbSet property:
```csharp
public DbSet<{EntityName}> {EntityName}s { get; set; }
```

If the configuration file is auto-discovered via `ApplyConfigurationsFromAssembly`, no additional registration is needed — verify this pattern in the existing DbContext.

---

## Step 5 — Create Repository Interface

**Path:** `SkillOS.Persistance/Interfaces/I{EntityName}Repository.cs`

```csharp
// Namespace: SkillOS.Persistance.Interfaces
// Extends IBaseRepository<{EntityName}> (or equivalent base interface)
// Add domain-specific query methods:
//   - Task<{EntityName}?> GetByNameAsync(string name, CancellationToken ct)
//   - Task<bool> ExistsAsync(Guid id, CancellationToken ct)
//   - Task<IReadOnlyList<{EntityName}>> GetAllByAggregateAsync(Guid aggregateId, CancellationToken ct)
// Only add methods that will actually be used — do not add speculative methods
```

---

## Step 6 — Create Repository Implementation

**Path:** `SkillOS.Persistance/Implementations/{EntityName}Repository.cs`

```csharp
// Namespace: SkillOS.Persistance.Implementations
// Extends BaseRepository<{EntityName}> and implements I{EntityName}Repository
// Constructor injects ApplicationDbContext
// Implement all methods from the interface using EF Core LINQ queries
// Use async/await everywhere — no synchronous DB calls
// Use .AsNoTracking() for read-only queries
```

---

## Step 7 — Register in DI

Find the service registration extension (likely in `SkillOS.Persistance/Extensions/` or `Program.cs`) and register:

```csharp
services.AddScoped<I{EntityName}Repository, {EntityName}Repository>();
```

If Scrutor assembly scanning is configured, verify if it picks this up automatically (check existing registration code).

---

## Step 8 — Verify checklist

- [ ] Entity inherits from `DomainEntity` (or appropriate base)
- [ ] Static factory `Create()` method raises `EntityCreatedEvent`
- [ ] Update method raises `EntityUpdatedEvent`
- [ ] EF Core config uses fluent API only (no data annotations)
- [ ] All column names use `snake_case`
- [ ] Repository interface only declares methods that will be used
- [ ] Repository implementation uses async EF Core queries
- [ ] DbSet registered in `ApplicationDbContext`
- [ ] No test files or test project created — the project has no automated tests, by decision

---

## Step 9 — Report

Output a summary of all created/modified files, then say:
"Run `/add-migration Add{EntityName}Table` to generate the EF Core migration for this entity."
