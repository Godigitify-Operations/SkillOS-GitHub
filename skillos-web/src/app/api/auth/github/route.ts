import { NextResponse, type NextRequest } from "next/server";
import { StatusCodes } from "http-status-codes";
import { z } from "zod";
import { anonymousApi } from "@/api/server";
import { jsonRoute } from "@/lib/api-route";
import { sessionCookieOptions, sessionFromLogin, writeSessionCookie } from "@/lib/auth/session";
import { HOME_PATH } from "@/lib/routes";
import { ApiError, ErrorCode } from "@/services/errors";
import {
  GITHUB_DRAFT_STORAGE_KEY,
  GITHUB_RESULT_CHANNEL,
  GitHubAuthMode,
  GitHubAuthOutcome,
  type GitHubRegistrationDraft,
} from "@/services/github-api";

export const dynamic = "force-dynamic";

const STATE_COOKIE = "skillos_oauth_github";
const STATE_MAX_AGE_SECONDS = 15 * 60;

interface StateCookie {
  s: string;
  m: GitHubAuthMode;
  n?: string;
  p?: boolean;
}

const startSchema = z.object({
  mode: z.union([z.literal(GitHubAuthMode.SignIn), z.literal(GitHubAuthMode.Register)]),
  next: z.string().max(512).optional(),
  popup: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  return jsonRoute(req, startSchema, "A sign-in mode is required.", async (body) => {
    const response = await anonymousApi.github.url({ mode: body.mode });
    if (!response.data) {
      throw new ApiError({
        status: StatusCodes.BAD_GATEWAY,
        message: "GitHub sign-in returned no authorization URL.",
      });
    }

    const res = NextResponse.json({ authorizationUrl: response.data.authorizationUrl });

    const cookie: StateCookie = {
      s: response.data.state,
      m: body.mode,
      n: safeNext(body.next),
      p: body.popup ?? false,
    };
    res.cookies.set(STATE_COOKIE, encode(cookie), {
      ...sessionCookieOptions,
      maxAge: STATE_MAX_AGE_SECONDS,
    });

    return res;
  });
}

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const cookie = decode(req.cookies.get(STATE_COOKIE)?.value);
  const origin = getClientOrigin(req);

  const home = cookie?.m === GitHubAuthMode.Register ? "/register" : "/signin";
  const popup = cookie?.p ?? false;

  if (params.get("error")) {
    return finish(origin, { cancelled: true, redirect: home, popup });
  }

  const code = params.get("code");
  const state = params.get("state");

  if (!code || !state || !cookie || !timingSafeEqual(cookie.s, state)) {
    return finish(origin, { error: ErrorCode.GitHubInvalidState, redirect: home, popup });
  }

  try {
    const { data } = await anonymousApi.github.complete({ code, state });

    if (data?.outcome === GitHubAuthOutcome.SignedIn && data.session) {
      const session = sessionFromLogin(data.session);
      const redirect = cookie.n ? `${HOME_PATH}?${new URLSearchParams({ next: cookie.n })}` : HOME_PATH;

      const res = finish(origin, { signedIn: true, redirect, popup });
      writeSessionCookie(res.cookies, session);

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

    if (data?.outcome === GitHubAuthOutcome.RegistrationRequired && data.registration) {
      return finish(origin, { draft: data.registration, redirect: "/register", popup });
    }

    return finish(origin, { error: ErrorCode.GitHubExchangeFailed, redirect: home, popup });
  } catch (error) {
    const code = error instanceof ApiError ? error.code : null;
    return finish(origin, { error: code ?? ErrorCode.GitHubExchangeFailed, redirect: home, popup });
  }
}

interface Outcome {
  signedIn?: boolean;
  draft?: GitHubRegistrationDraft;
  error?: string;
  cancelled?: boolean;
  redirect: string;
  popup: boolean;
}

function finish(origin: string, outcome: Outcome): NextResponse {
  const payload = JSON.stringify(outcome).replace(/</g, "\\u003c");

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Finishing sign-in…</title></head>
<body style="font:16px/1.5 system-ui,sans-serif;margin:0;display:grid;place-items:center;height:100vh">
<p>Finishing sign-in…</p>
<script>(function(){
var outcome = ${payload};
var origin = ${JSON.stringify(origin)};

function handOff() {
  var delivered = false;
  try {
    var channel = new BroadcastChannel(${JSON.stringify(GITHUB_RESULT_CHANNEL)});
    channel.postMessage({ source: "skillos-github", outcome: outcome });
    delivered = true;
  } catch (e) {}
  try {
    if (window.opener) {
      var targetOrigin = window.location.origin || origin;
      window.opener.postMessage({ source: "skillos-github", outcome: outcome }, targetOrigin);
      delivered = true;
    }
  } catch (e) {}
  return delivered;
}

function navigate() {
  if (outcome.draft) {
    try { sessionStorage.setItem(${JSON.stringify(GITHUB_DRAFT_STORAGE_KEY)}, JSON.stringify(outcome.draft)); } catch (e) {}
  }
  var target = outcome.redirect || ${JSON.stringify(HOME_PATH)};
  if (outcome.error) target += (target.indexOf("?") === -1 ? "?" : "&") + "authError=" + encodeURIComponent(outcome.error);
  window.location.replace(target);
}

if (!outcome.popup) { navigate(); return; }

if (handOff()) {
  window.close();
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
      "cache-control": "no-store",
    },
  });

  res.cookies.set(STATE_COOKIE, "", { ...sessionCookieOptions, maxAge: 0 });
  return res;
}

function encode(cookie: StateCookie): string {
  return Buffer.from(JSON.stringify(cookie), "utf8").toString("base64url");
}

function decode(raw: string | undefined): StateCookie | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
    if (typeof parsed !== "object" || parsed === null) return null;
    const value = parsed as Record<string, unknown>;
    if (typeof value.s !== "string" || typeof value.m !== "number") return null;
    return {
      s: value.s,
      m: value.m as GitHubAuthMode,
      n: typeof value.n === "string" ? value.n : undefined,
      p: value.p === true,
    };
  } catch {
    return null;
  }
}

function safeNext(next: string | undefined): string | undefined {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return undefined;
  return next;
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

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
