# Notifications

One message, sent across several channels, from one template and one call.

Ported from GradPilot's notification hub, with its two template engines replaced by one — see
[Templating](#templating) for what changed and why.

---

## The problem it solves

Without a hub, "tell the learner their deadline is close" is written once per channel:

```csharp
await _email.SendAsync(user.Email, "Deadline approaching", html);
await _sms.SendAsync(user.Phone, "Your deadline is in 3 days");
await _db.Notifications.AddAsync(new Notification { ... });
```

Three call sites, three copies of the same sentence, three chances for one to be updated and the
others forgotten — and a fourth channel means touching every feature that notifies anybody.

With the hub it is one call, and the caller never learns that email exists:

```csharp
await _notifications.SendAsync(new NotificationRequest
{
    UserId      = learner.Id,
    TemplateKey = "SCHOLARSHIP_DEADLINE_NEAR",
    Channels    = NotificationChannelFlags.DigitalOnly,   // in-app + email
    Placeholders = new()
    {
        ["learnerName"]     = learner.UserName,
        ["scholarshipName"] = scholarship.Name,
        ["daysRemaining"]   = 3,
    },
    Data = new() { ["route"] = $"/scholarships/{scholarship.Id}" },
});
```

The wording for every channel lives in one database row. Adding SMS later is a change to that row
and one flag in the call — no new code in the feature.

---

## The pieces

```
Feature code
  └─ INotificationHubService.SendAsync(request)        Services/Notifications/Implementations
      ├─ resolve recipient          from the user record, once, not per channel
      ├─ apply preferences          UserNotificationPreference — only ever removes channels
      ├─ INotificationChannelOrchestrator.DeliverAsync
      │   ├─ INotificationTemplateService.RenderForChannelsAsync
      │   │   └─ ILiquidRenderer                       one engine, every channel
      │   └─ for each channel, in PARALLEL:
      │       ├─ InAppChannel      ✅ live   (the log row IS the notification)
      │       ├─ EmailChannel      ✅ live   → IEmailSender → AcsEmailSender
      │       ├─ SmsChannel        ⏸ registered, IsEnabled = false
      │       ├─ WhatsAppChannel   ⏸ registered, IsEnabled = false
      │       └─ PushChannel       ⏸ registered, IsEnabled = false
      └─ write one NotificationLog row per attempted channel
```

Nothing registers itself in a list. Scrutor binds every class in an `Implementations` namespace to
the interfaces it implements, and the orchestrator takes `IEnumerable<INotificationChannel>` — so a
new channel is one file, with no switch statement to extend and no registration to remember.

### Why the hub and the orchestrator are separate

The hub owns **policy**: who the recipient is, whether they still want this, what gets recorded.
The orchestrator owns **mechanism**: render once, fan out, collect results.

Split, you can test "does an opted-out user get an email" with no provider at all, and "do five
channels run in parallel and fail independently" with no database. Together they would need both
for either.

---

## Templating

**Every channel is Liquid, including the one-line ones.**

GradPilot used two engines:

| | GradPilot | Here |
|---|---|---|
| Email | RazorLight — `.cshtml` files on disk | Liquid, in the database |
| SMS / WhatsApp / in-app | regex over `{{key}}` | Liquid, in the database |

Two engines cost more than the duplication suggests. The same placeholder behaved differently
depending on the channel it appeared in; only email could use a condition or a loop; and whoever
wrote a template had to know which of the two dialects they were writing.

Liquid's own syntax **is** `{{ key }}`, so the short bodies read exactly as the regex ones did while
every channel gains `{% if %}`, `{% for %}` and filters:

```liquid
{% if daysRemaining <= 3 %}Closing soon!{% else %}{{ daysRemaining }} days left{% endif %}
```

### Liquid rather than Razor

The decisive property is that **a Liquid template is data**. It cannot call into the application,
reach the filesystem, or run arbitrary code. So templates live in a database row and can be edited
by whoever writes the copy.

A Razor template is compiled C#. It has to be a file on disk, changing one is a deploy, and anyone
who can edit one has code execution on the server. For content that non-developers should own, that
is the whole argument.

Implementation: [`LiquidRenderer`](../SkillOS.Services/Notifications/Implementations/LiquidRenderer.cs),
built on [Fluid](https://github.com/sebastienros/fluid). Two decisions worth knowing:

- **Parsed templates are cached**, keyed by the template text itself rather than by id — so editing
  a template invalidates its entry for free, with no cache key to remember to bump. Parsing is the
  expensive half; a deadline reminder to ten thousand learners parses once.
- **`NullEncoder`, not Fluid's default HTML encoder.** HTML-encoding is right for a web page and
  wrong for every channel here — an SMS reading `O&#39;Brien` is broken. If a template ever renders
  something a user typed, escape it at that placeholder with Liquid's `| escape` filter rather than
  turning encoding back on globally.

---

## Data model

Three tables, all snake_case and soft-deleted like everything else.

### `notification_templates`

One row per event, holding **every channel's wording for it**. That co-location is what makes one
call reach several channels without anyone writing the same sentence twice.

| Column group | Fields |
|---|---|
| Identity | `template_key` (unique, live rows only), `name`, `description`, `category` |
| Email | `email_subject`, `email_body` |
| SMS | `sms_body`, `sms_provider_template_id`, `is_sms_approved` |
| WhatsApp | `whats_app_body`, `whats_app_provider_template_id`, `is_whats_app_approved` |
| In-app | `in_app_title`, `in_app_body`, `in_app_icon` |
| Push | `push_title`, `push_body` |
| Metadata | `placeholders` (jsonb) |

An **empty body for a channel is not an error** — it means this event does not go out that way, and
the orchestrator reports it as a skip.

The `provider_template_id` and `is_*_approved` columns exist because Indian DLT regulation requires
SMS and WhatsApp templates to be pre-registered with the operator. For those two channels the
rendered body is what we log; the approved id plus the raw values is what actually crosses the wire.

### `notification_logs`

**One row per channel, not per notification.** A send that goes out by email and in the app writes
two rows sharing a `group_id`.

That is deliberate: each channel succeeds or fails on its own and carries its own provider id, error
and timestamps. A single row with five nullable status columns cannot represent "email delivered,
SMS rejected" without lying about one of them. Group by `group_id` to answer "did this reach them at
all".

This table is also **the in-app inbox** — an `InApp` row *is* the notification the user sees, which
is why `is_read` and `read_at` live here rather than in a fourth table.

Indexes:

| Index | Serves |
|---|---|
| `(user_id, channel, created_at DESC)` | the inbox query, answered from the index alone |
| `(user_id, is_read) WHERE is_read = false` | the unread badge — partial, because unread is a small and shrinking slice |
| `(group_id)` | reassembling one send across its channels |

### `user_notification_preferences`

Two levels, resolved most-specific-first: a row with `template_key` set governs that one template; a
row with it null is the account-wide default. So *"everything except SMS, but do text me about
deadlines"* is two rows rather than a special case in code.

**Absence means consent.** No row at all is treated as all channels enabled. The alternative —
writing a row per user at signup — means anyone created before this feature existed silently
receives nothing, and a bug in the seeding looks exactly like a quiet system.

The unique index uses `NULLS NOT DISTINCT`, because Postgres otherwise treats NULLs as distinct and
would allow any number of account-wide rows for one user — which resolve differently depending on
row order, and show up as *"my notification settings don't stick"*, intermittently.

---

## Design decisions

### Skipped is not failed

`ChannelDeliveryResult` has three outcomes, not two:

| | Meaning | Alert on it? |
|---|---|---|
| Success | a provider accepted it | no |
| **Skipped** | not attempted, and that is correct | **no** |
| Failure | attempted and went wrong | yes |

Four things produce a skip: the channel is not configured, the recipient has no address for it, the
template says nothing on it, or the user opted out. None is a fault. Collapsing skip into failure
means either drowning in alerts about SMS being switched off, or missing a real outage in the noise.

### Sent is not delivered

`NotificationStatus.Sent` means a provider accepted the message — that is all anything can know
synchronously. `Delivered` and `Read` only ever arrive later, from a provider webhook or the app
itself, and for some channels never arrive at all: email delivery is not reported back, and only
in-app can report a read.

### A notification succeeds if *any* channel does

`NotificationResult.IsSuccess` is ANY, not ALL. The point of multi-channel is redundancy, so a
message that reached the inbox but not the phone did its job. Requiring all would make a disabled
SMS provider turn every send into a failure. Read `ChannelResults` when you need to know which ones
landed.

### Channels fail independently

Every channel call is wrapped; a thrown exception becomes that channel's failed result. One provider
being down must not stop the others and must not fail the send as a whole. Pinned by
`A_failing_channel_does_not_stop_the_others`.

### Preferences only ever remove

A preference can never *add* a channel the caller did not ask for. The calling feature knows what
kind of message this is and the user does not, so "notify me by SMS" must not turn a routine notice
into a text message.

`NotificationPriority.Urgent` bypasses preferences entirely. You cannot opt out of a password reset,
and a system that lets you is one support ticket away from an account nobody can recover.

### History is written after delivery, and its failure is swallowed

Writing `Pending` rows first and updating them doubles the writes and leaves permanent `Pending` rows
behind whenever the process dies mid-send.

If the history write then fails, it is logged at Error and **not** rethrown: the messages have
already gone out, so throwing would report a failed notification the recipient has already received,
and would roll a caller's surrounding transaction back over a bookkeeping problem.

The cost is that a crash between sending and recording loses the record of a message that did go
out. That is the right trade while delivery is synchronous and fast, and the thing to revisit if
this ever moves behind a queue.

Skipped channels are not recorded at all — a row per disabled channel per notification would quickly
outnumber the real ones.

---

## Email: Azure Communication Services

[`AcsEmailSender`](../SkillOS.Services/Notifications/Implementations/AcsEmailSender.cs) is the
only class that knows which vendor sends the mail. Everything above it talks to `IEmailSender`.

```jsonc
"Email": {
  "ConnectionString": "endpoint=https://….communication.azure.com/;accesskey=…",
  "FromAddress": "DoNotReply@a1b2….azurecomm.net",
  "FromName": "SkillOS"
}
```

- The connection string carries an access key — put it in `secrets.json`, never `appsettings.json`.
  In Azure, managed identity (`new EmailClient(endpoint, new DefaultAzureCredential())`) removes the
  secret entirely; that needs the `Azure.Identity` package and an identity assigned to the app.
- **`FromAddress` must be on a domain verified in the ACS resource.** ACS rejects anything else
  outright — a hard failure, not a deliverability warning, and the first thing to check when every
  send is refused.
- Leave `ConnectionString` empty and the email channel reports itself disabled. Notifications still
  reach the in-app inbox and nothing throws, which is what makes a fresh checkout work.

`SendAsync` uses **`WaitUntil.Started`, not `Completed`**. `Completed` makes the SDK poll ACS until
delivery finishes, holding the calling thread for seconds — and since a notification is usually a
side effect of something a user is waiting on, that is their latency spent on our mail server.
`Started` returns as soon as ACS takes responsibility and hands back an operation id, which is
exactly what `external_message_id` is for. GradPilot used `Completed` and discarded the id: it paid
for the wait and still had nothing to trace with.

---

## Endpoints

| Method | Route | Auth |
|---|---|---|
| `GET` | `/api/notifications/me` | `[SkillOSAuthenticated]` |
| `PATCH` | `/api/notifications/{Id}/read` | `[SkillOSAuthenticated]` |
| `PATCH` | `/api/notifications/me/read-all` | `[SkillOSAuthenticated]` |

`[SkillOSAuthenticated]`, not `[SkillOSAccess]`: every signed-in user has an inbox, and reading
your own needs no menu permission. That is only safe because the query takes **no user id** — the
caller comes from `UserContext`, so there is no parameter to tamper with.

`PATCH /{Id}/read` is the exception: it must take an id, so the ownership check moves into the
handler, which matches the id against the caller in the *same predicate it loads by*. Loading by id
and comparing afterwards is the version people write, and it is one early return away from being an
authorization hole.

That endpoint answers **404 for both "does not exist" and "is not yours"** — `NOTIF_002` shares
`NOTIF_001`'s message on purpose. Telling the two apart confirms which ids are real.

---

## How to add a template

1. Insert a `notification_templates` row with a `template_key` and a body for each channel it should
   use. Leave the others null.
2. Declare its placeholders in the `placeholders` jsonb column, so a missing value is caught before
   sending rather than discovered as a hole in a delivered message.
3. Call `SendAsync` with that key and the values.

No code changes, and no deploy.

## How to add a channel

1. Implement `INotificationChannel` in
   `SkillOS.Services/Notifications/Implementations/Channels/`.
2. Add its body columns to `NotificationTemplate` and a member to `NotificationChannel` — **at the
   end**; the integers are persisted on every log row.

Scrutor picks it up. The orchestrator, the hub and every caller are untouched.

---

## What is live

| Channel | State |
|---|---|
| In-app | ✅ live — no configuration to get wrong |
| Email | ✅ live once ACS is configured |
| SMS | ⏸ registered, `IsEnabled = false`. Needs an operator account and DLT-registered templates. |
| WhatsApp | ⏸ registered, `IsEnabled = false`. Needs a Business API account; template pre-approval is mandatory outside the 24-hour window a user opens by messaging first. |
| Push | ⏸ registered, `IsEnabled = false`. Needs FCM/APNs credentials **and** a device-token table — `CanReach` can only answer false until one exists. |

The stubs exist switched off rather than not existing, and that is the point of `IsEnabled`. You can
write `Channels = Email | Sms` today: the email goes out, the SMS comes back as a skip with a reason
rather than a failure, an exception, or silence.

## Not done yet

- **Scheduling.** `ScheduleAsync`/`CancelScheduledAsync` exist in GradPilot's interface and are
  deliberately absent here — a Hangfire executor calling `SendAsync` is the natural home, and
  designing the API before there is a caller would be guessing.
- **Delivery webhooks.** `Delivered` and bounce handling need an Event Grid subscription on the ACS
  resource. Until then every email stops at `Sent`.
- **A preferences UI.** The table and the resolution logic are here; nothing writes to it yet.
- **Template seeding.** No templates ship in the migration, so `SendAsync` currently finds nothing
  and returns a result saying so.

## Tests

[`SkillOS.Tests/Services/NotificationTests.cs`](../SkillOS.Tests/Services/NotificationTests.cs)
— 11 tests, no database and no provider, covering the two behaviours the hub exists for: rendering
per channel from one request, and channels failing independently.
