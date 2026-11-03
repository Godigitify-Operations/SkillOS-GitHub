# SkillOS Catalog Maintenance & Data Harvesting

This directory contains one-off and periodic maintenance scripts used to harvest, curate, and normalize catalog datasets for SkillOS (institutions, courses, and tech roles).

## Overview

The backend catalog seed data resides in `SkillOS.Persistance/Seeding/Data/`:
- `institutions.json`: Curated list of premier and recognized colleges and universities (IITs, NITs, IIITs, central/state universities, and AISHE-indexed colleges).
- `courses.json`: Catalog of academic degrees and diplomas mapped to education stages (`School`, `Diploma`, `Undergraduate`, `Postgraduate`, `Working Professional`, `Career Switcher`).
- `roles.json`: Tech career roles mapped to software engineering categories.

The API serves these datasets through PostgreSQL (`SkillOS.Persistance/Seeding/CatalogDatabaseSeeder.cs`), so frontend clients never need to bundle large static datasets.

---

## Scripts

### 1. `harvest-india-institutions.mjs`
Curates premier Indian institutions (IITs, IIMs, IISc, NITs, IIITs, BITS, premier private and state universities) along with official AISHE college directories, enriching them with standardized short names, state/district metadata, and common acronyms/search aliases.

- **Prerequisites**: Node.js 18+ or Bun.
- **Invocation**:
  ```bash
  node scripts/maintenance/harvest-india-institutions.mjs
  # or
  bun run scripts/maintenance/harvest-india-institutions.mjs
  ```
- **Data Sources**:
  - Embedded premier institution directory (IITs, NITs, IIITs, IISERs, BITS, top universities).
  - Open AISHE data feed for state and engineering colleges.
- **Output**:
  - Overwrites `SkillOS.Persistance/Seeding/Data/institutions.json`.

---

### 2. `harvest-data.ts`
Scrapes and updates global technology universities from verified public repository feeds and audits catalog record counts.

- **Prerequisites**: Bun or `ts-node`.
- **Invocation**:
  ```bash
  # View catalog summary
  bun run scripts/maintenance/harvest-data.ts

  # Fetch live global university updates and merge
  bun run scripts/maintenance/harvest-data.ts --fetch-live
  ```
- **Data Sources**:
  - Hipo World Universities & Domains public repository (`world_universities_and_domains.json`).
- **Output**:
  - Enriches and validates `SkillOS.Persistance/Seeding/Data/institutions.json`.

---

## Verifying Database Seeding

After modifying the JSON datasets under `SkillOS.Persistance/Seeding/Data/`:
1. Delete or truncate the existing database catalog tables if re-seeding is required:
   ```sql
   TRUNCATE TABLE institutions, courses, tech_roles RESTART IDENTITY;
   ```
2. Run the API application:
   ```bash
   dotnet run --project SkillOS.Api
   ```
   `CatalogDatabaseSeeder` will automatically populate the database tables with the updated data.
