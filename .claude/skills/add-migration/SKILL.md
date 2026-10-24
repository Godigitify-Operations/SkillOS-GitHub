---
name: add-migration
description: Generate and apply an Entity Framework Core migration for the SkillOS PostgreSQL database. Use when a domain entity or configuration has changed and the database schema needs to be updated.
argument-hint: [MigrationName]
disable-model-invocation: true
allowed-tools: Bash(dotnet *), Read, Grep
---

# Add EF Core Migration — SkillOS Backend

You are generating an EF Core database migration for the **SkillOS** project targeting **PostgreSQL via Npgsql**.

## Argument

- `$ARGUMENTS[0]` = **MigrationName** — descriptive PascalCase name (e.g. `AddRoleTable`, `AddEmailToUser`, `CreateMenuIndex`)

Migration name: **$ARGUMENTS[0]**

---

## Step 1 — Pre-migration checks

Before running any commands:

1. Read `SkillOS.Persistance/ApplicationDbContext.cs` — confirm the new DbSet is registered
2. Read `SkillOS.Api/appsettings.json` — confirm the connection string is present
3. Confirm the entity configuration file exists in `SkillOS.Persistance/Configuration/`
4. Grep for any `TODO` markers in changed entity/configuration files

If any check fails, stop and report the issue before proceeding.

---

## Step 2 — Generate the migration

Run from the **solution root** (`SkillOS/`):

```bash
dotnet ef migrations add $ARGUMENTS[0] \
  --project SkillOS.Persistance \
  --startup-project SkillOS.Api \
  --output-dir Migrations
```

If `dotnet ef` is not installed globally, prefix with:
```bash
dotnet tool run dotnet-ef migrations add ...
```

---

## Step 3 — Review the generated migration

After generation, read the new migration file in `SkillOS.Persistance/Migrations/` and verify:

- All new tables use `snake_case` naming (matching PostgreSQL convention)
- Column types are correct (`uuid` for GUIDs, `text` for strings, `timestamptz` for timestamps)
- No accidental column drops or renames from unrelated entity changes
- Foreign key constraints and indexes are correct

If anything looks wrong, fix the entity configuration, delete the bad migration file, and re-run Step 2.

---

## Step 4 — Apply (optional)

Ask the user: "Do you want me to apply the migration to the database now?"

If yes:
```bash
dotnet ef database update \
  --project SkillOS.Persistance \
  --startup-project SkillOS.Api
```

---

## Step 5 — Report

Output:
- Migration file path
- Tables/columns created, altered, or dropped
- Whether migration was applied to the database
- Any manual review items

---

## Common issues

| Issue | Fix |
|-------|-----|
| `Unable to create DbContext` | Ensure `appsettings.json` is accessible from startup project |
| Snapshot merge conflict | Resolve `ApplicationDbContextModelSnapshot.cs` manually before regenerating |
| Wrong column type | Add explicit `.HasColumnType("uuid")` etc. in entity configuration |
