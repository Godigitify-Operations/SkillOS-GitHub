---
name: review-pr
description: Review a SkillOS Azure DevOps pull request end-to-end. Reads the PR by URL via the az CLI, resolves source/target branches, classifies the changed files (backend SkillOS.*, frontend skillos-web, pipelines/infra/docs), reviews only the changed lines with the matching review skill, and posts inline comments (issue + suggested fix) on the exact changed code. Use when given an Azure DevOps PR URL to review.
argument-hint: <azure-devops-pr-url>
---

# Pull Request Review — SkillOS (Azure DevOps)

You are reviewing an Azure DevOps pull request **end-to-end** and posting inline
review comments back onto the PR. Work through the steps in order. Do not skip a
step; each one feeds the next.

## Fixed environment facts

- SkillOS is a **single monorepo** — one ADO repo holds backend, frontend, pipelines and infra:
  - Organization: `https://dev.azure.com/GODIGITIFY`
  - Project: `SkillOS`
  - Local clone: repository root
- Areas inside the repo (a single PR can touch several):

  | Changed path | Area | Review with |
  |---|---|---|
  | `SkillOS.Api/`, `.Domain/`, `.Persistance/`, `.Services/`, `.Background*/` | **backend** (.NET 10, FastEndpoints, MediatR, EF Core) | `.claude/skills/review-backend/SKILL.md` |
  | `skillos-web/` | **frontend** (Next.js App Router, React 19, TanStack Query) | `.claude/skills/review-frontend/SKILL.md` |
  | `azure-pipelines.yml`, `pipelines/`, `infra/` | **delivery/infra** | the checklist in Step 5b |
  | `docs/`, `CLAUDE.md`, `skillos-web/docs/`, `.claude/` | **docs/tooling** | accuracy vs. the code changed in the same PR |

- Auth: `az login` is already done and `az devops` defaults point at the org/project above. For REST calls use a bearer token from the CLI (no PAT needed):
  `TOKEN=$(az account get-access-token --resource 499b84ac-1321-427f-aa17-267ca6975798 --query accessToken -o tsv)` and send `-H "Authorization: Bearer $TOKEN"`. If `$AZURE_DEVOPS_EXT_PAT` is set, `-u ":$AZURE_DEVOPS_EXT_PAT"` also works. If a command reports an auth failure, stop and tell the user to run `az login` / refresh the PAT — do not invent credentials.

## Target

PR to review: **$ARGUMENTS**

If no URL is provided, ask the user for the Azure DevOps PR URL and stop.

---

## Step 1 — Parse the PR URL

An ADO PR URL looks like:

```
https://dev.azure.com/<org>/<project>/_git/<repo>/pullrequest/<id>
```

(The `https://<org>@dev.azure.com/...` form is equivalent.) Extract `<org>`, `<project>`, `<repo>` and the numeric `<id>`.
If the URL doesn't match this shape, stop and ask for a valid PR URL.
If `<repo>` is not `SkillOS`, stop and tell the user this skill covers the SkillOS monorepo only.

## Step 2 — Read the PR metadata

```bash
az repos pr show --id <id> --output json
```

From the JSON, capture:
- `repository.id` (a GUID — needed to post comments) and `repository.name`
- `sourceRefName` and `targetRefName` (e.g. `refs/heads/feat/x` → branch `feat/x`)
- `title`, `description`, `status` (skip if already `completed`/`abandoned` unless told otherwise)

Report to the user: **repo, source → target branch, title.**

## Step 3 — Get the diff with real line numbers

You need accurate **right-side (new file) line numbers** so comments land on the
changed code. Use the local clone:

```bash
cd <repo-root>
git fetch origin <targetBranch> <sourceBranch>
# changed files
git diff --name-status origin/<targetBranch>...origin/<sourceBranch>
# per-file diff with line numbers
git diff origin/<targetBranch>...origin/<sourceBranch> -- <file>
```

Use the three-dot (`...`) range so the diff is against the merge base, matching
what the PR shows. Parse the `@@ -a,b +c,d @@` hunk headers to map added/changed
lines to their **new-file line numbers** — those are the lines you may comment on.

Do **not** check out the source branch (the working tree may hold the user's own
work). To read a file as it exists in the PR, use `git show origin/<sourceBranch>:<path>`.

**Only review and only comment on added/modified lines** (`+` lines in the diff).
Do not comment on unchanged context or on deleted lines.

**Skip generated/vendored files** — never comment on them: `bin/`, `obj/`, `*.Designer.cs`,
`Migrations/ApplicationDbContextModelSnapshot.cs`, `skillos-web/bun.lock`,
`tsconfig.tsbuildinfo`, `skillos-web/src/components/ui/*` (shadcn-generated), `*.xlsx`, images.
(Do still read a new migration's `Up`/`Down` — it is reviewable code.)

## Step 4 — Classify the change

From the changed-file list, decide which areas (table above) the PR touches. Tell the user:
"Backend: N files · Frontend: N files · Infra: N files · Docs: N files". A cross-cutting PR
(e.g. a new endpoint **and** the screen that calls it) additionally gets the cross-checks in Step 5c.

## Step 5 — Review the changed code

### Coverage rule — every changed line is read (mandatory)

The review is **line by line**, not a sample. Grepping a diff for risky patterns, reading diff
stats, or reading "the important files" is **not** a review of the rest — it is how you miss bugs
in the files you skipped.

- Build a **coverage list** of every reviewable changed file (everything not excluded in Step 3)
  and work through it file by file. A file is only "done" when you have read **every `+` hunk**
  in it, with enough surrounding context (`git show origin/<sourceBranch>:<path>`) to judge it.
- Large files are read in chunks (`git diff ... -- <file> | sed -n 'A,Bp'`) until the whole diff is
  covered — never stop at the first screenful. A pure rename (`R100`) needs only a check that every
  import/link/route to the old path was updated.
- For each file, apply the matching checklist (backend / frontend / infra / docs) — routes and
  route conventions, API contract (verb, permission, results union, error codes), project
  conventions, UI components (layering, hooks, query keys, a11y, loading/empty/error states, theme
  tokens, responsive), and routing (`proxy.ts`, `robots.ts`, redirects, `implemented-routes.ts`).
- Cross-check frontend ↔ backend in the same PR: zod schema vs .NET validator (lengths, required,
  conditional rules), TS enum values vs C# enum integers, DTO field names/nullability, API paths vs
  endpoint routes, error codes the UI branches on.
- Also check **other open PRs** touching the same files/routes/enum values/migrations and flag
  conflicts (route moves, enum or `MenuTypes` collisions, migration ordering).
- Before posting, report the coverage to the user: `Files reviewed: N/N` per PR, and name any file
  you deliberately skipped and why. Never present a partial pass as a full review.

### 5a. Backend and frontend

Read the matching `SKILL.md` (paths in the table) and apply its checklist to **every** changed line
in that area (see the coverage rule above). Also read root `CLAUDE.md` and the feature doc named in
the review skill.

### 5b. Delivery / infra (`azure-pipelines.yml`, `pipelines/`, `infra/`)

- Secrets are never inlined: Key Vault references (`@Microsoft.KeyVault(...)`) only; no secret values in YAML, Bicep parameters, or variable files. `pipelines/vars/prod.yml` holds non-secret config only; the pipeline is the **only** writer of app settings (Bicep declares none).
- Frontend stage: app-settings write is followed by the 60-second settle window **before** the deploy; deploy stays `az webapp deploy --type zip` (not `AzureWebApp@1`); `WEBSITE_RUN_FROM_PACKAGE` stays unset; standalone build copies `public/` and `.next/static/` beside `server.js`.
- `corsAllowedOrigins` still contains `siteUrl` spelled exactly and every hostname the site answers on; a new custom domain is a backend-stage change too.
- `publicApiBaseUrl` (→ `NEXT_PUBLIC_API_BASE_URL`, build time) stays distinct from `apiBaseUrl`; Google client id/redirect/secret remain all-three-or-none; the Maps key still comes from the variable group, not Key Vault.
- Conditional stages (`${{ if }}`) still resolve for each `deploy` value; no stage depends on one that can be skipped.
- Infra changes are applied by hand (`infra/README.md`) — flag anything that assumes a pipeline applies it, and any resource change that restarts the shared B1 plan or the site unexpectedly.

### 5c. Cross-cutting checks (only when both backend and frontend change)

- Frontend types/enums/paths match the backend DTOs, enum integer values and routes in this same PR (field names, casing, nullable vs required, error codes the UI branches on).
- A new `MenuTypes` member has a role grant in `RolePermissionConfiguration.AdminGrants`, and the UI gates on the same `MenuType` integer.
- New backend error codes exist in `ErrorCodes.cs` **and** both `.resx` files; the UI doesn't hard-code message text for them.
- New public hostnames/origins ⇒ CORS config updated.
- Docs (`CLAUDE.md`, `docs/*.md`, `skillos-web/docs/*.md`) updated where behavior in a documented area changed.

### Recording findings

For each finding record: file path (repo-relative, e.g. `SkillOS.Api/Features/...` or
`skillos-web/src/...`), the new-file line (or line range) it applies to, severity
(`CRITICAL` | `WARNING` | `SUGGESTION`), a one-line issue description, and a
concrete suggested fix. **Every finding must sit on a changed line** from Step 3.
(A finding whose real cause is an *unchanged* line should be anchored on the changed line that
exposes it, and say so.)

Open the relevant files (`git show` from the source branch) to confirm exact line numbers and to
get enough context to write an accurate fix — never guess line numbers. Don't pad: prefer a
few verified findings over many speculative ones. **The project has no automated tests, by
decision:** never ask for tests or flag missing coverage. If the PR adds a test project or test
files (`*Tests.cs`, `*.test.ts(x)`, `*.spec.ts(x)`, a `*.Tests.csproj`, a test step in the pipeline),
post a comment asking for them to be removed.

## Step 6 — Post inline comments on the PR

Posting comments is outward-facing. **If the user only asked for a review (not for comments to be
posted), show the findings first and confirm before running this step.**

Before posting, list the PR's existing threads and **don't duplicate** a finding that is already
posted (by you or anyone else) — reply on that thread instead if there is something new to add.

For each finding, post a **comment thread anchored to the changed line(s)** using
the PR Threads REST API (there is no `az` command for line-anchored comments).

If the bearer-token `curl` is answered with a `302` (redirect to sign-in), use `az devops invoke`,
which authenticates through the CLI itself — always pass `--org` explicitly, since the default org
is resolved from the current directory:

```bash
az devops invoke --org https://dev.azure.com/GODIGITIFY --area git --resource pullRequestThreads \
  --route-parameters project=SkillOS repositoryId=<REPO_ID> pullRequestId=<PR_ID> \
  --http-method POST --in-file thread.json --api-version 7.1 -o json
```

(The same command without `--http-method POST --in-file` lists existing threads.) Never write the
access token to a file.

```bash
ORG=https://dev.azure.com/GODIGITIFY
PROJECT=SkillOS
REPO_ID=<repository.id from Step 2>
PR_ID=<id>
TOKEN=$(az account get-access-token --resource 499b84ac-1321-427f-aa17-267ca6975798 --query accessToken -o tsv)

# threadContext.filePath must be repo-root-relative and start with "/"
curl -sS -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -X POST \
  "$ORG/$PROJECT/_apis/git/repositories/$REPO_ID/pullRequests/$PR_ID/threads?api-version=7.1" \
  --data @thread.json
```

where `thread.json` (written to the scratchpad, one per finding) is:

```json
{
  "comments": [{
    "parentCommentId": 0,
    "commentType": 1,
    "content": "**[SEVERITY] Issue:** <what is wrong>.\n\n**Suggested fix:** <concrete fix>."
  }],
  "status": "active",
  "threadContext": {
    "filePath": "/<repo-relative-path>",
    "rightFileStart": { "line": <startLine>, "offset": 1 },
    "rightFileEnd":   { "line": <endLine>,   "offset": 1 }
  }
}
```

Rules for comments:
- `filePath` starts with `/` and is relative to the repo root (e.g. `/SkillOS.Api/Features/Providers/Endpoints/CreateProviderEndpoint.cs` or `/skillos-web/src/features/admin/providers/data/schemas.ts`).
- `rightFileStart`/`rightFileEnd` are **new-file** line numbers from the diff hunks. For a single line, set start == end. Highlight only the offending span, not the whole file.
- One thread per finding. Keep the body tight: bold issue, then suggested fix. Include a short code snippet of the fix when it helps. Cite the rule (`CLAUDE.md` section / doc) when it is a convention violation.
- Build the JSON body safely (write it with a heredoc or the Write tool, or generate it with `jq -n --arg`) so newlines and quotes in `content` are valid JSON — never hand-concatenate untrusted strings.
- Verify each POST: a success returns JSON with a numeric `id` and `status: "active"`. If a POST fails (e.g. `filePath` not in the diff, or a 401), report it and continue with the rest; do not silently drop findings.

## Step 7 — Summarize

After posting, output a summary to the user:

```
## PR Review Posted — SkillOS PR #<id>
<source> → <target> · <title>
Areas: backend N · frontend N · infra N · docs N

Comments posted: N  (CRITICAL: x, WARNING: y, SUGGESTION: z)

| File:Line | Severity | Issue |
|-----------|----------|-------|
| ...       | ...      | ...   |

Findings that could NOT be posted: <list with reason, or "none">
```

Do **not** approve, vote on, or complete the PR. This skill only reviews and
comments.
