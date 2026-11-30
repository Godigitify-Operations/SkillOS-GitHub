# Authentication and permissions

## Sign in

The screen lives at **`/signin`** (`app/signin/page.tsx`), with the form itself in
`features/auth/components/signin-form.tsx`. `/signin` is the only name for it — there is no `/login`
alias or redirect, and the route it posts to is named to match.

```
1. User submits the form                    features/auth/components/signin-form.tsx
2. POST /api/auth/signin                    app/api/auth/signin/route.ts  (Next.js)
3. POST {API}/api/auth/login               .NET
   ← { userId, token, refreshToken, tokenExpiresAt, refreshTokenExpiresAt }
4. Serialize all of it into one cookie, httpOnly
5. Respond { userId, accessToken: { token, expiresAt } }
6. router.replace(next) + router.refresh()
```

Step 5 matters, and it is the one thing here that changed when the browser started calling the API
directly: **the refresh token never leaves this server**, while the access token does. The response
carries the access token because the browser is about to ask `/api/auth/token` for exactly that in
order to make its first API call — answering here saves the round trip. `appLogin` puts it straight
into the in-memory store and nowhere else.

### The page is hybrid, and that's load-bearing

`app/signin/page.tsx` is a **Server Component**; only the form is `"use client"`. This is not a
stylistic choice:

- `metadata` exports are **only honoured in Server Components.** An all-client page could not carry
  a single SEO tag beyond the layout's defaults. Splitting the route is what makes
  the page's title, description, canonical, and OG card possible at all.
- The artwork, headline, testimonials, and `<h1>` are therefore in the first HTML response, so the
  page renders fully with JavaScript disabled and is indexable.
- The route still **statically prerenders** (`○` in the build output). The `next` query parameter is
  read client-side inside a `<Suspense>` boundary, which is what keeps it out of dynamic rendering.

It is deliberately *not* fully server-side. A Server Action would work, but the form needs client
state regardless (password reveal, per-field validation, pending state), and posting to the existing
`/api/auth/signin` route keeps **one** place that turns credentials into a session cookie instead of a
second copy of that logic in an action.

### The field is `userName`, even though the label says "Email address"

`LoginHandler` matches on `x.UserName == request.UserName` and nothing else — there is no
email lookup. The seeded account's `UserName` *is* an address (`admin@techlearns.com`), and the
design asks for "Email address", so the form labels it that way and posts it as `userName`. The label
is a UI decision; the wire name is the API's. Don't rename the payload field.

The API returns the *same* error for "no such user" and "wrong password" (`USER_009`) on purpose, so
nobody can enumerate accounts by watching responses. The login route passes it through untouched, and
the form shows it as a form-level alert rather than attaching it to one field — attaching it would
leak which half was wrong. Don't "improve" it into two messages.

### One thing on the screen has no backend

Rendered per the design, but wired to a `comingSoon()` toast in `features/auth/constants.ts`:

| Affordance | Why it can't work yet |
|---|---|
| Forgot password? | The only reset is `users/{id}/reset-password`, which an **admin** calls for someone else. |

Delete that `comingSoon` call the moment its endpoint lands. **Continue with Google**, **Continue with GitHub**
and **Create your free account** work now — `/register` is a real route in `PUBLIC_PATHS`, and social providers are
below.

## Continue with Google & GitHub (Social OAuth)

A popup, an authorization code, and a server-side exchange. Handled via the unified route helper
`createOAuthRoute` in [lib/auth/oauth-route.ts](../src/lib/auth/oauth-route.ts) used by
[app/api/auth/google/route.ts](../src/app/api/auth/google/route.ts) and
[app/api/auth/github/route.ts](../src/app/api/auth/github/route.ts). Both legs share one secret —
the `state` cookie that POST writes and GET spends (`skillos_oauth` for Google, `skillos_oauth_github` for GitHub).

Both providers follow the identical "all three or none" configuration rule (ClientId, ClientSecret, RedirectUri)
and both callback URLs (`/api/auth/google`, `/api/auth/github`) are registered verbatim in the respective developer consoles.

```
1. Click                     features/auth/components/social-sign-in.tsx
   window.open() FIRST, synchronously — a blocker allows it only inside the gesture
2. POST /api/auth/google     → .NET POST /api/auth/google/url
   ← { authorizationUrl, state };  state → httpOnly `skillos_oauth` cookie (15 min)
3. popup.location = authorizationUrl      (blocked? full-page navigate instead)
4. Google → GET /api/auth/google?code&state
   state must equal the cookie's; cookie cleared either way
   → .NET POST /api/auth/google/callback { code, state }
5. SignedIn              → session cookie written, opener told to router.replace(next)
   RegistrationRequired  → draft posted to the opener, which prefills the register form
6. The response is HTML: postMessage + close if there's an opener, otherwise redirect
```

Every screen-facing decision is in `<SocialSignIn>`; the code, the state and the tokens are only ever
touched server-side.

### Why it's shaped this way

- **The consent screen cannot be embedded.** `accounts.google.com` sends `X-Frame-Options: DENY` on
  purpose — a login form inside someone else's page is indistinguishable from a phishing one. So it
  is a popup or a full-page navigation, never a dialog. An in-page dialog means **Google Identity
  Services** instead, which returns an **ID token**, not a code: a different flow, needing a new API
  endpoint that verifies a JWT against Google's JWKS. The backend as built expects the code.
- **The popup is preferred because the form behind it never unmounts.** A half-filled register form
  survives, and the draft arrives as a message rather than needing somewhere to live across a
  navigation. The full-page path is the fallback for a blocked popup, which is most of mobile.
- **`window.opener` cannot be trusted, and neither can `popup.closed`.** Google's consent screen
  sends `Cross-Origin-Opener-Policy: same-origin`, which puts the popup in a different browsing
  context group. From the opener, reading `popup.closed` is refused and logs a console warning on
  every read; from the popup, `window.opener` can be null on the way back even though the callback
  is same-origin with the page that started the flow. Two consequences, both already handled:
  the outcome travels over a **`BroadcastChannel`** (same-origin messaging that never involved the
  opener, so COOP has nothing to sever) with `postMessage` as a second route, and **whether a popup
  exists is decided by the caller and stored in the state cookie** rather than sniffed at the
  callback. Do not reintroduce a `popup.closed` poll — it answers "closed" for a window that is
  wide open. A three-minute timer re-enables the button if nothing ever arrives.
- **The callback is under `/api`,** which `proxy.ts`'s matcher already excludes — so it needs no
  `PUBLIC_PATHS` entry, and a guard cannot redirect away a request carrying an authorization code.
  Its URL is `Authentication:Google:RedirectUri` and is registered verbatim in the Google Cloud
  console, so it is not free to rename.
- **The exchange must run exactly once.** It spends a single-use code. A route handler gives that for
  free; a client effect would need a `useRef` guard, because Strict Mode mounts effects twice.
- **Only a server response can set the session cookie**, so the tokens land in the handler regardless
  of what the UI does. The refresh token never reaches client JavaScript. (Unlike sign-in, the Google
  callback does not hand the access token to the opener — it would have to travel through a
  `postMessage`/`BroadcastChannel` payload to get there, which is a wider path than a same-origin
  JSON body, for one saved round trip. The first API call fetches it from `/api/auth/token` instead.)
- **The `state` is checked against this browser.** The API signs it, which proves the API minted it —
  but the API never sees a browser, so only the web side can prove it came back in the one that
  started the flow. Without that check: someone completes a flow on their own account, keeps the
  callback URL, gets a victim to open it, and the victim is signed into the attacker's account. The
  httpOnly `skillos_oauth` cookie is what closes it, and `sameSite: "lax"` is load-bearing —
  `strict` is dropped on the cross-site return from Google and would fail every flow.

### The register screen fills itself in

When Google verifies an address with no account, nothing is created. The API mints the ordinary
proof-of-address token — a real `verification_codes` row — and `<RegisterForm>` receives it as a
draft: name, address, and a green **Verified** on the email field, with the password and mobile still
to fill in. `POST /api/auth/register` needed no new branch to accept it; only `EmailProof.source`
differs, and only to choose a line of copy.

The draft reaches the form two ways. From /register the popup hands it straight over as a callback.
From /signin — or from the full-page fallback — there is a navigation in between, so it goes through
`sessionStorage` under `GOOGLE_DRAFT_STORAGE_KEY`, read once and removed.

Editing the address afterwards drops the proof, exactly as it does after a six-digit verify, and the
**Verify** button comes back.

### Errors

The callback carries an error **code**, never a message: a fixed vocabulary each screen maps to its
own copy, which keeps arbitrary server text out of the DOM and out of a URL. `ERROR_COPY` in
`<SocialSignIn>` is that map. `USER_002` is the one a screen acts on rather than displays — the
register form attaches it to the email field with a **Sign in** action. Cancelling at Google reports
nothing at all; it isn't a failure.

### Configuration

All three keys or none, on the API side only — the web app holds no Google config:

```bash
dotnet user-secrets set "Authentication:Google:ClientId" "<id>.apps.googleusercontent.com" --project SkillOS.Api
dotnet user-secrets set "Authentication:Google:ClientSecret" "<secret>" --project SkillOS.Api
dotnet user-secrets set "Authentication:Google:RedirectUri" "http://localhost:3000/api/auth/google" --project SkillOS.Api
```

Unset, the button answers `EXT_001` — "not available right now" — which is a fresh checkout's normal
state rather than a bug.

## What the browser now holds

The browser calls the .NET API **directly** — there is no proxy route in between any more — so it
has to hold a bearer token. Two things bound what that means, and both are load-bearing:

- **Only the access token, never the refresh token.** The access token is good for at most 60
  minutes and cannot mint another; the refresh token is good for seven days and can. The split is
  the entire reason the cookie still exists.
- **In memory only.** `lib/auth/access-token.ts` keeps it in a module-level variable. Never
  `localStorage`, never `sessionStorage`, never a readable cookie. It dies with the tab, is not
  shared between tabs, and cannot be read back after a reload.

So an XSS bug in this app now costs a bearer token, where before it cost nothing. It does not cost
the session: the attacker gets at most an hour, in that tab, and cannot renew. That is a real step
down from the proxy design and it was taken deliberately — see
[02-architecture.md](02-architecture.md) for what it bought. **Do not make the token easier to
persist**, and do not add a second copy of it anywhere.

Not every direct call holds one. The anonymous endpoints — `/api/auth/verification/send` and
`/verify`, which the register form calls straight on the .NET API — ride `publicDirectHttp`, whose
`headers()` mints nothing. That matters more than it sounds: put them on the authenticated transport
and `getAccessToken()` would run before a session exists, throw, and bounce a half-finished
registration to `/signin`.

Everything that needs it goes through `getAccessToken()`, which serializes its mints in a queue.
That is not tidiness: the API rotates the refresh token on every use, so two rotations in flight at
once leave one of them holding a token the API has already retired.

`/api/auth/token` is the only door:

| | |
|---|---|
| `GET` | the current access token, refreshing only if it has expired. The ordinary call. |
| `POST` | force a rotation regardless of expiry. Only for a reactive 401. |
| either | 401 clears the session cookie — the session is unrecoverable, and a dead cookie would keep `proxy.ts` bouncing the user off `/signin`. |

## The cookie

One cookie, `skillos_session`, holding both tokens plus their expiries.

- **`httpOnly`** — unreadable from JavaScript. The whole point.
- **`sameSite: lax`** — rides top-level navigations (a bookmarked deep link works) but not
  cross-site POSTs, which is the CSRF case that matters.
- **`secure`** in production only, so `http://localhost` still works in dev.
- **Expires with the refresh token** (7 days), not the access token (60 min).

It's base64url-encoded, **not encrypted** — encoding is not encryption, and it isn't pretending to
be. That's fine: the contents are tokens the API issued to this very user and validates by
signature. A user decoding their own cookie learns nothing they couldn't learn by decoding their
own JWT. `httpOnly` is what stops *other people's* JavaScript reading it, and the API re-validates
everything anyway. The rule is simply: never put anything in that cookie you wouldn't hand to the
user.

## Refresh, and why it needs care

The API **rotates the refresh token on every use**: `RefreshTokenHandler` issues a new one
and the old one stops working immediately.

That makes concurrency a real problem. A dashboard page fires several queries at once. If the
access token has expired, every one of them would try to refresh; the first succeeds and the rest
get `USER_011 InvalidRefreshToken` — logging the user out at random, intermittently, in a way
that's miserable to debug.

It is solved twice, in two places, because there are two ways to race:

- [src/lib/auth/refresh.ts](../src/lib/auth/refresh.ts) — server-side, a single-flight map keyed by
  the refresh token, so concurrent requests holding the same token share one upstream refresh. Read
  the caveat in that file: it's per-process, so a multi-instance deployment has a ~1s race window at
  token expiry costing one spurious re-login. A deliberate trade, not an oversight.
- [src/lib/auth/access-token.ts](../src/lib/auth/access-token.ts) — browser-side, a queue, so a
  screen firing six queries into an expired token produces **one** call to `/api/auth/token` rather
  than six. This is the one that matters most in practice, because it is where the concurrency
  actually is.

Refresh still happens **proactively** (30s before expiry, because the API uses `ClockSkew.Zero` and
is exact to the second) and **reactively** (on a 401, once — `POST /api/auth/token`, then the
request is retried exactly once, and a second 401 ends the session). Either way the rotated pair is
written back to the cookie on the response, which is why this has to be a Route Handler.

## Two guards, only one of which is real

### `proxy.ts` — the UX guard

Checks a session cookie exists and isn't past its refresh expiry, then redirects to `/signin` if
not. It does **not** validate the JWT signature.

That's intentional. Validating would mean putting the JWT secret into the proxy runtime for zero
security gain, because the API validates it regardless. A forged cookie gets past `proxy.ts` and
then fails at the API. All this guard buys is not flashing an empty dashboard at signed-out users.

### CORS — not a guard, but it will look like one

The site and the API are two origins, so every call the browser makes to the API is subject to CORS
and the site's origin must be in the API's `Cors:AllowedOrigins`. This is **not** a security control
— CORS protects the browser, not the API, and the API's own checks run regardless. It is listed here
because a missing origin fails exactly like a broken permission: every authenticated screen empty,
nothing in the API's logs, and the only explanation in the browser console.

Set in `pipelines/vars/prod.yml` (`corsAllowedOrigins`, written by the **backend** stage) and in
`SkillOS.Api/appsettings.Development.json` for local work.

### The .NET `AuthenticationPreprocessor` — the real boundary

Every protected endpoint declares `[SkillOSAccess(MenuTypes.X, PermissionType.Y)]`. On **every
request** the API validates the JWT, loads the user, rejects inactive accounts, and resolves
permissions from the database.

**There is no bypass.** No `IsSuperAdmin` flag exists. Permission comes only from a role grant or a
user-level override, and an explicit `Denied` override always beats a role grant.

## Permissions in the UI

The JWT deliberately carries **no role or permission claims**, so the frontend can't decode
anything useful. It has to ask: `GET /api/auth/me/permissions`.

```tsx
const { can, canSeeMenu, user } = useSession();

if (can(MenuType.ManageUsers, PermissionType.Add)) {
  // show the "New user" button
}
```

`useSession` is cached for 5 minutes (`staleTime`) since permissions rarely change mid-session.

**This hides UI. It does not enforce anything.** A user who hand-crafts a request still gets a 403
from the API. Hiding a button is a courtesy to the user, not a lock on the door. Never move a
security decision into the frontend.

> `GET /api/auth/me/permissions` and the `[SkillOSAuthenticated]` attribute it uses were added to
> the .NET API as part of this frontend work — before them there was no way for a client to learn
> its own permissions. See [08-known-issues.md](./08-known-issues.md).

### The tier system

| Attribute on the endpoint | Who can call it |
|---|---|
| *(none)* | Anyone. No token needed. `login`, `refresh`, `health`. |
| `[SkillOSAuthenticated]` | Any signed-in user. No permission check. Identity-scoped endpoints only. |
| `[SkillOSAccess(menu, permission)]` | Only users holding that permission on that menu. |

`[SkillOSAuthenticated]` is the tier that didn't exist before. It's for endpoints that act on the
*caller's own identity* and resolve that identity from `UserContext` — never from a request
parameter. Putting it on an endpoint that accepts an `Id` would let any authenticated user read
anyone's data with no permission check at all.

## Sign out

`POST /api/auth/logout` clears the cookie, `appLogout` drops the in-memory access token, and then we
do a **full page load** (`window.location.href`) rather than `router.push`. The reload discards the
TanStack Query cache along with the session — `router.push` would leave the previous user's data in
memory for whoever signs in next on that machine. Clearing the token explicitly is belt to that
braces: it closes the window between the cookie going and the reload landing, in which a query
already in flight could still reach the API.

The API has no revoke endpoint, so the JWT stays technically valid until it expires (≤60 min).
Clearing the cookie means this browser can't present it, which is what logout means to a user. Real
revocation — a "sign out everywhere" button — would need a new API endpoint that clears the stored
refresh token.
