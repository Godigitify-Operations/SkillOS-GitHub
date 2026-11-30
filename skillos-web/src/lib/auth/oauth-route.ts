import { NextResponse, type NextRequest } from "next/server";
import { StatusCodes } from "http-status-codes";
import { z } from "zod";
import { jsonRoute } from "@/lib/api-route";
import { sessionCookieOptions, sessionFromLogin, writeSessionCookie } from "@/lib/auth/session";
import { HOME_PATH } from "@/lib/routes";
import { ApiError } from "@/services/errors";
import type { LoginResponse } from "@/services/types/auth-types";

/** Matches provider OAuth state lifetime on the API. A state outlived by its cookie is still refused. */
const STATE_MAX_AGE_SECONDS = 15 * 60;

export interface OAuthRouteApi<TDraft = unknown, TMode extends number = number> {
  url: (body: { mode: TMode }) => Promise<{ data?: { authorizationUrl: string; state: string } }>;
  complete: (body: { code: string; state: string }) => Promise<{
    data?: {
      outcome: number;
      session?: LoginResponse;
      registration?: TDraft;
    };
  }>;
}

export interface OAuthRouteConfig<TDraft = unknown, TMode extends number = number> {
  providerName: string;
  cookieName: string;
  resultChannel: string;
  messageSource: string;
  draftStorageKey: string;
  api: OAuthRouteApi<TDraft, TMode>;
  invalidStateCode: string;
  exchangeFailedCode: string;
  signInMode?: TMode;
  registerMode?: TMode;
  signedInOutcome?: number;
  registrationRequiredOutcome?: number;
}

interface StateCookie {
  /** The signed state, compared byte-for-byte with the one the provider sends back. */
  s: string;
  m: number;
  /** Where to land after a successful sign-in, already checked to be a same-origin path. */
  n?: string;
  /**
   * Whether the flow began in a popup.
   *
   * The callback cannot work this out for itself. `window.opener` is the obvious test and it is not
   * reliable: provider COOP headers can sever the link, so a popup arrives back looking exactly like
   * a top-level navigation. Recorded at the start, when the caller still knows.
   */
  p?: boolean;
}

interface Outcome<TDraft = unknown> {
  signedIn?: boolean;
  draft?: TDraft;
  /** An error code, never a message — see the note in `finish`. */
  error?: string;
  cancelled?: boolean;
  /** Same-origin path, used only on the full-page path. */
  redirect: string;
  /** From the state cookie — whether a popup started this. See `StateCookie.p`. */
  popup: boolean;
}

/**
 * Creates standardized OAuth POST and GET route handlers for social identity providers.
 * Encapsulates state minting, CSRF validation, session cookie assignment, and the dual-channel
 * (postMessage + BroadcastChannel) cross-window callback hand-off.
 */
export function createOAuthRoute<TDraft = unknown, TMode extends number = number>(
  config: OAuthRouteConfig<TDraft, TMode>,
) {
  const signInMode = config.signInMode ?? (1 as TMode);
  const registerMode = config.registerMode ?? (2 as TMode);
  const signedInOutcome = config.signedInOutcome ?? 1;
  const registrationRequiredOutcome = config.registrationRequiredOutcome ?? 2;

  const startSchema = z.object({
    mode: z.union([z.literal(signInMode), z.literal(registerMode)]),
    next: z.string().max(512).optional(),
    /** False when the popup was blocked and the caller is about to navigate this tab instead. */
    popup: z.boolean().optional(),
  });

  // ---------------------------------------------------------------------------
  // POST — mint an attempt
  // ---------------------------------------------------------------------------
  async function POST(req: NextRequest) {
    return jsonRoute(req, startSchema, "A sign-in mode is required.", async (body) => {
      const response = await config.api.url({ mode: body.mode as TMode });
      if (!response.data) {
        throw new ApiError({
          status: StatusCodes.BAD_GATEWAY,
          message: `${config.providerName} sign-in returned no authorization URL.`,
        });
      }

      // Only the URL. The state stays in a cookie the browser cannot read, which is the whole point:
      // client code that could read it could also be tricked into replaying somebody else's.
      const res = NextResponse.json({ authorizationUrl: response.data.authorizationUrl });

      const cookie: StateCookie = {
        s: response.data.state,
        m: body.mode,
        n: safeNext(body.next),
        p: body.popup ?? false,
      };

      /**
       * Holds the attempt between the two legs. `sameSite: "lax"` is load-bearing and comes from
       * `sessionCookieOptions`: `strict` is dropped on the cross-site return from the provider, which would fail
       * every flow as a state mismatch.
       */
      res.cookies.set(config.cookieName, encode(cookie), {
        ...sessionCookieOptions,
        maxAge: STATE_MAX_AGE_SECONDS,
      });

      return res;
    });
  }

  // ---------------------------------------------------------------------------
  // GET — Provider callback
  // ---------------------------------------------------------------------------
  async function GET(req: NextRequest) {
    const params = req.nextUrl.searchParams;
    const cookie = decode(req.cookies.get(config.cookieName)?.value);
    const origin = getClientOrigin(req);

    // Where a full-page failure lands: the screen the button was pressed on. Unknown mode means the
    // cookie is gone, and /signin is the safer guess — it is the one with a way forward on it.
    const home = cookie?.m === registerMode ? "/register" : "/signin";
    const popup = cookie?.p ?? false;

    // The user pressed Cancel at the provider, or denied a scope. Not a failure; nothing to report.
    if (params.get("error")) {
      return finish(config, origin, { cancelled: true, redirect: home, popup });
    }

    const code = params.get("code");
    const state = params.get("state");

    // The half of the CSRF defence the API cannot do for itself. It signs the state, which proves the
    // API minted it — but the API never sees a browser, so only this comparison proves it came back in
    // the one that started the flow. Without it: somebody completes a flow on their own account, keeps
    // this URL, gets a victim to open it, and the victim is signed into the attacker's account.
    if (!code || !state || !cookie || !timingSafeEqual(cookie.s, state)) {
      return finish(config, origin, { error: config.invalidStateCode, redirect: home, popup });
    }

    try {
      const { data } = await config.api.complete({ code, state });

      if (data?.outcome === signedInOutcome && data.session) {
        const session = sessionFromLogin(data.session);
        // The proxy reads the new cookie on /dashboard and chooses the destination.
        const redirect = cookie.n ? `${HOME_PATH}?${new URLSearchParams({ next: cookie.n })}` : HOME_PATH;

        const res = finish(config, origin, { signedIn: true, redirect, popup });
        writeSessionCookie(res.cookies, session);

        // Clear unowned legacy drafts or drafts belonging to a different account
        const draftCookie = req.cookies.get("skillos_onboarding_profile")?.value;
        if (draftCookie) {
          try {
            const raw = JSON.parse(decodeURIComponent(draftCookie));
            if (!raw || typeof raw !== "object" || !("userId" in raw) || raw.userId !== session.userId) {
              res.cookies.set("skillos_onboarding_profile", "", { maxAge: 0, path: "/" });
            }
          } catch {
            res.cookies.set("skillos_onboarding_profile", "", { maxAge: 0, path: "/" });
          }
        }

        return res;
      }

      if (data?.outcome === registrationRequiredOutcome && data.registration) {
        // Nothing has been created. Provider proved the address; the account is still made by
        // POST /api/auth/register with the rest of the form.
        return finish(config, origin, { draft: data.registration, redirect: "/register", popup });
      }

      return finish(config, origin, { error: config.exchangeFailedCode, redirect: home, popup });
    } catch (error) {
      // The API's own code where there is one — EXT_003, EXT_004, USER_002, USER_010 all mean
      // different things to the screen that shows them.
      const code = error instanceof ApiError ? error.code : null;
      return finish(config, origin, { error: code ?? config.exchangeFailedCode, redirect: home, popup });
    }
  }

  return { POST, GET };
}

// ---------------------------------------------------------------------------
// The response
// ---------------------------------------------------------------------------

interface FinishConfig {
  resultChannel: string;
  messageSource: string;
  draftStorageKey: string;
  cookieName: string;
}

/**
 * The page that ends every flow, popup or not, and always clears the state cookie — one attempt,
 * one state, whatever the outcome.
 *
 * It carries an error CODE rather than a message. The API's messages are localized and would survive
 * the trip, but a code is a fixed vocabulary the screen maps to its own copy, and it keeps arbitrary
 * server text out of a string that ends up in the DOM and, on the full-page path, in a URL.
 */
function finish<TDraft>(
  config: FinishConfig,
  origin: string,
  outcome: Outcome<TDraft>,
): NextResponse {
  // `<` is escaped so a `</script>` can never appear inside the literal below and close the tag
  // early. Nothing here is user-authored today, but that is a property of the current callers rather
  // than of this function.
  const payload = JSON.stringify(outcome).replace(/</g, "\\u003c");

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Finishing sign-in…</title></head>
<body style="font:16px/1.5 system-ui,sans-serif;margin:0;display:grid;place-items:center;height:100vh">
<p>Finishing sign-in…</p>
<script>(function(){
var outcome = ${payload};
var origin = ${JSON.stringify(origin)};

// Hand the outcome to the page that started the flow, then leave.
//
// BOTH channels, because neither is reliable alone. The provider's consent screen sends
// Cross-Origin-Opener-Policy: same-origin, which can put this window in a different browsing
// context group — window.opener then reads null even though this page is same-origin with the
// opener. A BroadcastChannel never involved the opener relationship, so COOP has nothing to sever;
// postMessage still covers browsers where the link survived. The listener ignores the second one.
function handOff() {
  var delivered = false;
  try {
    var channel = new BroadcastChannel(${JSON.stringify(config.resultChannel)});
    channel.postMessage({ source: ${JSON.stringify(config.messageSource)}, outcome: outcome });
    delivered = true;
  } catch (e) {}
  try {
    if (window.opener) {
      var targetOrigin = window.location.origin || origin;
      window.opener.postMessage({ source: ${JSON.stringify(config.messageSource)}, outcome: outcome }, targetOrigin);
      delivered = true;
    }
  } catch (e) {}
  return delivered;
}

// No popup ever existed — this tab IS the flow, so it navigates itself.
function navigate() {
  if (outcome.draft) {
    try { sessionStorage.setItem(${JSON.stringify(config.draftStorageKey)}, JSON.stringify(outcome.draft)); } catch (e) {}
  }
  var target = outcome.redirect || ${JSON.stringify(HOME_PATH)};
  if (outcome.error) target += (target.indexOf("?") === -1 ? "?" : "&") + "authError=" + encodeURIComponent(outcome.error);
  window.location.replace(target);
}

if (!outcome.popup) { navigate(); return; }

if (handOff()) {
  window.close();
  // Still here a moment later means close() was refused — this was not a script-opened window
  // after all. Navigating is the honest fallback: better a signed-in page in an odd-sized window
  // than one that says "finishing" forever.
  setTimeout(navigate, 600);
} else {
  navigate();
}
})();</script>
</body></html>`;

  const res = new NextResponse(html, {
    status: StatusCodes.OK,
    headers: {
      "content-type": "text/html; charset=utf-8",
      // A page that completes an authentication has no business in any cache.
      "cache-control": "no-store",
    },
  });

  res.cookies.set(config.cookieName, "", { ...sessionCookieOptions, maxAge: 0 });
  return res;
}

// ---------------------------------------------------------------------------

function encode(cookie: StateCookie): string {
  return Buffer.from(JSON.stringify(cookie), "utf8").toString("base64url");
}

/**
 * Rebuilt field by field rather than cast, so a hand-edited cookie cannot smuggle in a property.
 *
 * Which means **every field has to be listed here or it is silently dropped** — and `p` is the one
 * that matters. Lose it and `popup` reads false for a flow that really is in a popup, so the callback
 * takes the full-page branch: it navigates the popup itself to the dashboard and never hands the
 * outcome back, leaving the window open on the wrong screen and the page behind it on
 * "Waiting for provider…" until the abandonment timer gives up three minutes later.
 */
function decode(raw: string | undefined): StateCookie | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
    if (typeof parsed !== "object" || parsed === null) return null;
    const value = parsed as Record<string, unknown>;
    if (typeof value.s !== "string" || typeof value.m !== "number") return null;
    return {
      s: value.s,
      m: value.m,
      n: typeof value.n === "string" ? value.n : undefined,
      p: value.p === true,
    };
  } catch {
    return null;
  }
}

/**
 * `next` comes from the URL of whichever page held the button, so it could point off-site. Same-origin
 * paths only, or this is an open redirect that a provider sign-in walks you through.
 */
function safeNext(next: string | undefined): string | undefined {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return undefined;
  return next;
}

/**
 * Length-independent comparison of two states. `===` on strings short-circuits at the first
 * differing character, and this one is compared against a value an attacker chooses.
 */
function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * Resolves the true public origin facing the browser.
 * Inside containerized environments (like Azure Linux App Service containers),
 * req.nextUrl.origin evaluates to the internal container hostname (e.g. https://b8802fc06662:8080).
 * PostMessage sent with that internal origin fails against the browser's real origin.
 */
function getClientOrigin(req: NextRequest): string {
  const forwardedHost = req.headers.get("x-forwarded-host");
  const rawProto = req.headers.get("x-forwarded-proto");
  const forwardedProto = rawProto ? rawProto.split(",")[0].trim() : null;

  if (forwardedHost) {
    const primaryHost = forwardedHost.split(",")[0].trim();
    return `${forwardedProto || "https"}://${primaryHost}`;
  }

  const host = req.headers.get("host");
  if (host) {
    const isLocal = host.startsWith("localhost") || host.startsWith("127.0.0.1");
    const proto = forwardedProto || (isLocal ? "http" : "https");
    return `${proto}://${host}`;
  }

  return req.nextUrl.origin;
}
