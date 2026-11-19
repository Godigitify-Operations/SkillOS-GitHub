# Code Studio — Implementation Approach

> Status: **proposal**, not built. Reviewed against the Figma designs on 2026-11-03.
> Figma file: [Techlearns](https://www.figma.com/design/WtCEOIgu3f0VgVfEkYHfAI/Techlearns) —
> frames `452-3081` (section title), `452-895` (Code Studio home), `452-2657` (editor).

Code Studio is a code editor and real-time collaboration space for working professionals:
projects with multiple files, live co-editing, running code, a terminal, practice problems and an
AI assistant.

## Designs

### Code Studio home (`452-895`)

![Code Studio home](images/code-studio-home.png)

- Entry cards: **Code Editor** ("50+ languages"), **Practice Problems**, **AI Assistant**
- **Recent Projects** with language tags and collaborator avatars
- **Quick Start**: start from a template, join via invite link, import from GitHub, try a practice problem

### Editor (`452-2657`)

![Code editor](images/code-editor.png)

- Workspace sidebar: file tree, multi-file projects, workspace storage meter (10 GB)
- **Collaborators** panel (owner, online presence, invite people) and **live cursors** in the editor
- Language selector, **Run**, share
- Bottom panel: **Output**, **Terminal**, **Problems**, **Console**

## The key finding

The flagship example in the editor is a Python AI agent that:

| The code does | So the runtime needs |
|---|---|
| `from openai import OpenAI` | package installs (`pip install -r requirements.txt`) |
| calls the OpenAI API | outbound internet access |
| `os.getenv("OPENAI_API_KEY")` | per-project secrets |
| `input("Ask something: ")` + a **Terminal** tab | an interactive shell |

A judge service (Judge0/Piston: stdin given up front, no network) cannot do this, and neither can an
in-browser runtime. **Projects need a real, isolated sandbox per session from day one.** Build it on a
managed sandbox provider — **E2B** (built for AI-agent code: pip, internet, terminal) or Daytona —
rather than running containers ourselves.

## Execution levels

| Level | What users get | Technology | Cost / risk |
|---|---|---|---|
| **L0** Co-edit | Shared files, live cursors, presence, comments | Monaco + Yjs + Hocuspocus sync server | Low |
| **L1** Single-file run | Run one file, stdin/stdout, test cases | Judge0 (~60 languages) or Piston | Low–medium |
| **L2** In-browser full stack | JS frontend + Node backend + DB with live preview | WebContainers / Sandpack + PGlite | Low server cost; WebContainers needs a commercial licence |
| **L3** Real sandbox | Any stack, pip/npm, internet, terminal, preview URLs | E2B / Daytona (micro-VM per session) | High — billed per second, abuse surface |

## Mapping the design to levels

| Design element | Level | Implementation |
|---|---|---|
| File tree, tabs, multi-file projects | L0 | Monaco; files persisted via the API + Blob Storage (`Services/Storage/`) |
| Collaborators, live cursors, invite link, share | L0 | Yjs + Hocuspocus; invite tokens issued by the SkillOS API |
| Run + Output — Practice Problems | L1 | Judge0 with hidden test cases |
| Run + Output — Projects | L3 | Sandbox runs the project's run command |
| **Terminal** tab | L3 | Sandbox shell streamed to xterm.js |
| Problems tab | L0 | Monaco diagnostics for JS/TS; Pyright in a web worker for Python |
| "50+ languages" | L1 | Only honest via Judge0, and as single-file runs |
| AI Assistant | — | Claude API called from the backend; keys never reach the browser |
| Start from a Template | L3 | Each template is a pre-built sandbox image (also makes start-up fast) |
| Import from GitHub | L3 | Clone inside the sandbox; private repos need a GitHub OAuth app |

## Design changes to request

1. **Run is per project, not per file.** The AI-Agent project is tagged Python + JavaScript, so a
   per-file language dropdown beside Run doesn't fit. Projects get a run command / entry point
   (e.g. `python src/main.py`); keep the language dropdown for practice mode only.
2. **"Web Dashboard" card** shows a JS icon but a Python tag — one is wrong.
3. **10 GB workspace storage** is expensive. Start at ~500 MB–1 GB; keep datasets out of projects.
4. **Add a Secrets panel.** The example needs `OPENAI_API_KEY`. Secrets are injected as environment
   variables at run time, editable by the owner only, never sent to collaborators' browsers —
   otherwise students paste keys into code everyone can read.
5. **Collaborator roles.** Only "Owner" is shown. Add **Editor** and **Viewer**, and decide who may
   press Run and type in the shared terminal (any terminal user can run any command).
6. **Sandbox lifecycle states.** Add "Starting environment…" and "Sleeping — click to resume".
   Per-second sandboxes must stop when idle or cost runs away.

## Architecture

```
 Browser (skillos-web)
   ├── Monaco + Yjs ──── WebSocket ────► Collab server (Node, Hocuspocus)
   │                                        │  verifies SkillOS JWT, asks API "may user X join project Y?"
   │                                        └─ periodically snapshots Yjs state → API
   ├── REST ───────────────────────────► SkillOS API (.NET)
   │                                        ├─ projects, members, roles, invites, secrets
   │                                        ├─ file snapshots → Blob Storage
   │                                        ├─ practice runs → Judge0
   │                                        ├─ sandbox start/stop → E2B (holds the provider key)
   │                                        └─ AI assistant → Claude API
   └── Terminal (xterm.js) ── WebSocket ─► Sandbox (E2B), using a short-lived token minted by the API
```

Rules:

- **The .NET API is the authority** for projects, membership and permissions — a new
  `MenuTypes.CodeStudio` enforced with `[SkillOSAccess]`, granted in
  `RolePermissionConfiguration` (a new menu is unreachable until some role is granted it).
- **Never execute user code on the API's App Service.** Practice runs go to Judge0, project runs
  to the sandbox provider.
- The collab server and sandbox endpoints are browser-direct WebSocket origins — add them to
  CORS / allowed origins like the API calls today.
- Sandbox limits: CPU/memory caps, idle timeout, max session length, per-user concurrent
  sandbox cap, egress monitoring (crypto-mining and abuse are the common failure modes).

## Delivery order

| Step | Scope | Rough effort (1–2 devs) |
|---|---|---|
| 1 | **L0** — `CodeProject` entity, members, roles, invite tokens, file storage, Yjs co-editing, cursors | 3–4 weeks |
| 2 | **Practice + "50+ languages"** — Judge0, problems, hidden test cases | 1–2 weeks |
| 3 | **Project Run + Terminal + Secrets** — E2B sandbox per active session, idle timeout | 3–5 weeks |
| 4 | AI Assistant, then GitHub import | 2–3 weeks |

Estimates are rough and assume the scope above. Voice/video is out of scope — embed Jitsi or
Daily if needed.
