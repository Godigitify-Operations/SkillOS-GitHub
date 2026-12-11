# SkillOS JudgeBox

JudgeBox runs code through the configured `IJudgeEngine` provider (`RapidApiJudge0Engine`). In production, JudgeBox must stay on a private network with both keys stored in Key Vault; callers authenticate with `X-JudgeBox-Key` and pass `X-JudgeBox-Caller` (`contest` or `practice`) for rate-limit partitioning.

In `SkillOS.Api`, contest auto-judging is gated behind `JudgeBox:ContestAutoJudgingEnabled` (`false` by default) so production contest submissions are not sent until the production JudgeBox deployment and Key Vault secrets are provisioned.

## Local setup

In PowerShell, set the provider key and a shared internal key, then start JudgeBox:

```powershell
$env:RAPIDAPI_JUDGE0_API_KEY = "<RapidAPI key>"
$env:JUDGEBOX_INTERNAL_API_KEY = "<long random secret>"
docker compose -f docker-compose.judgebox.yml up --build
```

When running SkillOS.Api directly on the host, configure the matching caller settings before starting it:

```powershell
$env:JudgeBox__BaseUrl = "http://localhost:8085"
$env:JudgeBox__InternalApiKey = $env:JUDGEBOX_INTERNAL_API_KEY
dotnet run --project SkillOS.Api
```

For a containerized API, put both services on the same private Compose/network environment and set `JudgeBox__BaseUrl` to JudgeBox's internal service URL (for example, `http://judgebox:8080`). Do not publish JudgeBox publicly or commit either key.

## Contest test cases

Each published contest problem needs at least one server-owned test case. The institute contest wizard submits the case title, stdin, expected output, hidden flag, and points weight. Drafts may omit cases. Limits are 50 cases per problem, 4,096 characters per case input/output, and 10,000 total points weight per problem.

The API stores a submission as `Pending`, enqueues a domain event, evaluates against the stored cases, and then updates the participant's contest standings.
