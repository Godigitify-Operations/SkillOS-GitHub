# Learner registration

Self-service signup: three anonymous endpoints, a code that proves an address, and an account that
picks its own role for nobody.

---

## Why it is not `POST /api/users`

That endpoint exists and creates users. It is the wrong thing to open to the internet, for three
reasons that are each on their own decisive:

| | `POST /api/users` | `POST /api/auth/register` |
|---|---|---|
| Auth | `[SkillOSAccess(ManageUsers, Add)]` | anonymous |
| Role | `RoleIds` from the **request body** | `SystemRoles.Learner`, chosen in the handler |
| Address | taken on trust | must already be verified |
| Returns | the new id, to an administrator | tokens, to the person who just signed up |

The second row is the one that settles it. `CreateUserCommand` inherits `RoleIds` from
`UserCommandBase`, FastEndpoints binds a command straight from the body, and `SeedData.AdminRoleId`
is a constant checked into this repository. An anonymous caller posting that Guid would hold every
permission in the system. Making the admin endpoint anonymous is not a smaller change than a new
endpoint — it is a privilege escalation with a smaller diff.

So `RegisterLearnerCommand` deliberately does **not** derive from `UserCommandBase`, and the ~15
lines it shares with `CreateUserCommandHandler` (uniqueness checks, PBKDF2) are duplicated. A shared
base that has to stay safe for both an authenticated admin path and an anonymous public one is
exactly how `RoleIds` finds its way back in.

---

## The flow

```
POST /api/auth/verification/send      { channel, destination }
   → row in verification_codes, code rendered from a template and emailed
   → { expiresAt, resendAvailableAt }

POST /api/auth/verification/verify    { channel, destination, code }
   → row gains VerifiedAt, window re-based to 30 minutes
   → { verificationToken, expiresAt }        ← the token IS the row id
   → 409 USER_002 if the address already has an account (checked only once the code is right)

POST /api/auth/register               { fullName, email, phone, password,
                                        emailVerificationToken, phoneVerificationToken? }
   → re-checks the token against the submitted address
   → rejects an email or mobile number already on an account — including a soft-deleted one
   → user + user_role(Learner) + learner profile + both tokens consumed, in ONE SaveChanges
   → LoginResponse — the new user is signed in
```

The request carries no `location`. `Learner.Location` is still there and still nullable — it is a
profile field, filled in after the account exists, and asking for it at signup made it the one
required question that could not stop anybody from registering.

### Verify-then-create, not create-then-verify

The account does not exist until both codes have been answered. The alternative — create the row
inactive and verify afterwards — is simpler and is what most systems do, and it does not fit here:
`skillos-web`'s register form puts a **Verify** button inside the email and mobile fields and
keeps *Create Account* disabled until both are green. Codes therefore have to be sendable before
there is any user to attach them to, which is why `verification_codes.destination` is an address
rather than a foreign key.

The cost is abandoned rows for signups that never finish. They expire, they are cheap, and they are
the reason there is no user record for a signup somebody walked away from halfway.

---

## Why the notification hub is not used

`INotificationHubService` is the one entry point for notifying *somebody*, and it is built around
that word: `NotificationRequest` starts from a `UserId`, the recipient is resolved from the user
record, preferences are keyed per user, and every `notification_logs` row carries a foreign key to
`tbl_Users`. A registration code has none of that — there is no user, by definition, until the code
has already done its job.

Pushing it through the hub anyway would mean a nullable recipient, a nullable foreign key on every
delivery-history row, and a preferences lookup for an account that does not exist: three permanent
holes in a model that is currently airtight, to carry traffic that also bypasses the only policy the
hub adds. (A verification code would have to be `NotificationPriority.Urgent`, and Urgent skips
preferences entirely.)

What `IVerificationCodeSender` **does** keep is the half worth keeping. The wording still lives in a
`notification_templates` row, rendered by the same Liquid engine through
`INotificationTemplateService`, so changing what the email says is still an edit and not a deploy.
Only the delivery step is direct, via `IEmailSender`.

`ACCOUNT_VERIFICATION_CODE` is the one template seeded in a migration. Everything else about that
table is built so templates are data an operator adds — this one still ships, because a fresh
database with no templates means every signup gets as far as "we sent you a code" and no code
exists. That is a broken checkout, not a configuration choice.

---

## Security properties

These are the parts to be careful with when changing anything here.

### The send endpoint never says whether an address is registered

It is anonymous and it answers identically for a known and an unknown address. Checking would make
it a free account-enumeration oracle: one unauthenticated request per address tells you who has an
account.

The conflict surfaces from **verify** onwards, and that line is where it is for a reason. To get an
answer out of verify you must first type the code that was mailed to the address, so the only person
who learns anything is the person holding the mailbox — the same bar register clears, and the reason
`USER_002` is not an information leak in either place. Two rules keep it that way:

- **The check runs after the code is confirmed correct, never before.** Ahead of it, a request with
  a junk code would answer for any address anybody typed, which is the oracle by another door.
- **Register re-checks.** Nothing obliges a client to call verify first, and the shortcut exists to
  save somebody filling in a password for an account that cannot be created — not to be the gate.

### The rate limit is the security control

Anyone on the internet can call send, and every successful call puts a message in somebody's inbox
and a charge on the ACS bill. Two limits, both keyed on the **destination** and not on the caller's
IP — an attacker rotates addresses trivially, but the person being spammed is pinned by their own
mailbox, and it is their mailbox the limit protects.

The row is written **before** the send, so a caller hammering a failing provider is still throttled.
Save-after-send would leave the most expensive path completely unmetered.

> IP-level throttling is *not* implemented and belongs at the edge (reverse proxy / WAF). The
> per-destination limits do nothing about a caller spraying a million distinct addresses.

### Six digits is safe because of the attempt cap, not the length

A million possibilities falls to a few hundred requests without `MaxAttempts`. The counter is
incremented before the success branch returns, so an off-by-one cannot turn into an unlimited
budget, and it is checked *before* the guess is counted so the cap is a ceiling on attempts rather
than on attempts-plus-one.

### Codes are hashed, with the same PBKDF2 as passwords

Anyone who can read `verification_codes` could otherwise read a live code and finish somebody else's
signup — and "anyone who can read that table" includes a log shipper, a backup, and a support
engineer. `CodeHash`/`CodeSalt` are also in `ApplicationDbContext._sensitiveFieldNames`, so they
never reach an activity-log diff.

### Only the newest code counts and invalidation is delivery-gated

`VerifyCodeCommandHandler` loads the most recent unconsumed row for the address. Accepting any
outstanding code would multiply an attacker's chances by however many times the user pressed Resend.

When a code is resent, the new row is saved before send so failed sends still count toward rate
limits. If the delivery fails, the undelivered new code is retired while keeping earlier delivered
codes valid so the user is never stranded. Once the provider confirms delivery of the replacement,
earlier unspent codes for that destination and purpose are explicitly retired.

### The token is single-use and bound to its destination

`RegisterLearnerCommandHandler.LoadProofAsync` re-checks id, channel, purpose, destination, verified,
unconsumed and unexpired — all in the query, so there is no gap between "found it" and "it counts".
All six failures answer the same `VERIF_006`: telling them apart maps out the token space, and none
of the distinctions change what the user has to do.

The row id doubles as the token, and it is a `Guid.NewGuid()` (v4) rather than the
`CreateVersion7` used elsewhere in this codebase — v7 embeds a millisecond timestamp, which is fine
for a database key and wrong for a bearer credential.

### A supplied phone token is checked even though phone is optional

Dropping it silently would make a config flag the difference between checking a forged token and
ignoring it.

### The duplicate checks ignore the soft-delete filter

`user_name` is UNIQUE across **every** row, deleted or not — a Postgres unique index does not know
about `is_deleted`. A filtered existence check therefore reports a soft-deleted account's address as
free, the insert hits a 23505 violation, and the caller gets a 500 instead of `USER_002`. Both
checks run through `Get().IgnoreQueryFilters([SoftDeleteQueryFilter])` for that reason, and the
phone follows the email for consistency: restoring a deleted account must not resurrect a duplicate.

The phone comparison also strips `-`, `.`, `(`, `)` and spaces **in SQL**, because only registration
normalizes what it stores. Without it an administrator's `+91 98765 43210` from `POST /api/users`
and a registration's `+919876543210` are two accounts for one person, and nothing ever says so.

---

## Configuration

```jsonc
"Verification": {
  "CodeExpiryMinutes": 10,        // unverified code — short, it is the thing worth stealing
  "VerifiedTokenMinutes": 30,     // proof of address — long, there is still a form to fill in
  "MaxAttempts": 5,
  "ResendCooldownSeconds": 60,
  "MaxSendsPerHour": 5,
  "RequirePhoneVerification": false
}
```

Every default lives in `VerificationSettings`, not in appsettings — a missing section has to produce
a working system, because the first thing anyone does with this repo is run it without one.
`From()` binds onto a constructed instance rather than using `Get<T>()`, which returns null for a
missing section and would silently produce zeros: a code that expires immediately and no sends
allowed at all.

### `RequirePhoneVerification` must stay false

`SmsChannel.IsEnabled` is hard false and there is no operator account, so **no phone code can be
delivered**. Turning this on makes registration impossible rather than stricter. Turn it on in the
same change that gives `SmsChannel` a client — the SMS body is already in the seeded template row,
which is what the operator needs for DLT approval.

Until then the send endpoint answers `VERIF_005` for `channel: 2`, which is a distinct answer from
"something went wrong" on purpose: the frontend can say "we can't text you yet" instead of sending
the user into a retry loop that can never succeed.

### Local development

A fresh checkout has no `Email:ConnectionString`, so nothing can be delivered. Rather than making
the first thing a new contributor does be "fail to create an account", `VerificationCodeSender`
falls back to a **log transport** in Development: the code is written to the log at Warning with a
`DEVELOPMENT ONLY` prefix, and the send reports itself delivered.

The gate is `!IsConfigured`, so **configuring ACS locally turns the fallback off** — a signup on
localhost then sends a real email, from the production ACS resource, at the production rate limits
and cost. That is the intended behaviour for testing the real thing; to go back to the log, unset
`Email:ConnectionString` in user secrets. `IsConfigured` needs `FromAddress` too, and a connection
string without one is the worst of both: the channel reports itself ready, the fallback is off, and
ACS rejects every send because the sender is not on a verified domain.

The gate is `IHostEnvironment.IsDevelopment()` and not a setting, deliberately. A setting gets turned
on in production by a copied config file; `ASPNETCORE_ENVIRONMENT=Development` in production is a
much louder mistake, and one that breaks other things first. `The_log_transport_stays_out_of_production`
pins it.

---

## Two things this changed outside the feature

Both were found by driving the real flow, and both are the kind of bug that only appears once an
account exists that is not the seeded administrator.

1. **Login is now case-insensitive.** Registration lowercases the email into `UserName`, so an exact
   comparison rejected the very string the user typed one screen earlier — as "invalid credentials",
   which reads as a forgotten password. Both sides are lowered, so mixed-case usernames an
   administrator created keep working.

2. **`GET /api/users/profile` is now `[SkillOSAuthenticated]`**, not
   `[SkillOSAccess(ManageUsers, View)]`. Its own comment already described the
   `SkillOSAuthenticated` contract — the handler resolves the caller from `UserContext` and the
   query takes no id — and it only ever worked because the one seeded role held every permission.
   A learner reading their own profile got a 403, and the fix could not be to grant learners
   `ManageUsers/View`, because the same permission guards `GetAllUsersEndpoint`.

---

## The Learner role holds no permissions

`RoleConfiguration` seeds it, and `RolePermissionConfiguration` grants it nothing. That is correct,
not an omission: every `MenuTypes` member today is an administration screen, and granting a learner
one would be worse than granting none. Learners reach `[SkillOSAuthenticated]` endpoints — their
notification inbox, their own profile, their own permissions — which resolve the caller from
`UserContext` and check no menu permission.

When learner-facing menus exist, add them to `MenuTypes`, seed them in `MenuConfiguration`, and add
a `LearnerGrants` block to `RolePermissionConfiguration` beside `AdminGrants`. Until a role is
granted a menu, nobody can reach it.

---

## Not done yet

- **Expired-row cleanup.** `verification_codes` grows forever. It wants a Hangfire executor deleting
  rows past `ExpiresAt` — indexed for it already — rather than a delete inside the request path,
  which would put an unbounded scan on the latency of a signup.
- **The mobile field's Verify button is not wired**, and cannot be until `SmsChannel` has an
  operator client — it would only ever reach `VERIF_005`. `register-form.tsx` says so with a toast
  instead of opening a dialog, and its header comment lists the three changes that finish it. The
  email half and Create Account are live via `services/app-registration-api.ts` in `skillos-web`,
  which reaches the three endpoints two different ways. **Send and verify are called by the browser
  itself**, cross-origin — so this site's origin must be in `Cors:AllowedOrigins` for anyone to
  register at all, not merely to stay signed in. Register alone goes through a route handler under
  `app/api/auth/`, which forwards here anonymously and turns the `LoginResponse` into the session
  cookie, so the new learner arrives at `/onboarding` already signed in.
- **Resend does not invalidate the previous code explicitly.** It does not have to — verify only
  ever loads the newest row — but a `ConsumedAt` sweep on send would make that property local
  instead of emergent.
- **`learners` and `verification_codes` are unprefixed**, while `tbl_Users` and `tbl_Roles` are not.
  They follow the newer `notification_*` tables rather than the older `tbl_*` ones. Worth settling
  one way before there are many more.

## Tests

- `SkillOS.Tests/Api/VerificationDestinationTests.cs` — normalization and code generation. The
  whole flow rests on three handlers turning the same typed address into the same stored string.
- `SkillOS.Tests/Api/VerificationSettingsTests.cs` — what an absent config section produces,
  which is what every new contributor runs with.
- `SkillOS.Tests/Services/VerificationCodeSenderTests.cs` — the three-way delivery result, and
  that the Development log transport cannot reach production.
