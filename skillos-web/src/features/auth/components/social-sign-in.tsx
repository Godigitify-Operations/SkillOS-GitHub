"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { GoogleIcon } from "@/components/brand/google-icon";
import { HOME_PATH } from "@/lib/routes";
import { appStartGoogleAuth } from "@/services/app-auth-api";
import { ErrorCode, getErrorMessage } from "@/services/errors";
import {
  GOOGLE_DRAFT_STORAGE_KEY,
  GOOGLE_RESULT_CHANNEL,
  type GoogleAuthMode,
  type GoogleRegistrationDraft,
} from "@/services/google-api";
import { CONTROL } from "../constants";

/**
 * "or continue with" + the federated providers, and the whole client half of the Google flow.
 *
 * ## Why a popup
 *
 * `accounts.google.com` sends `X-Frame-Options: DENY` — a login form inside someone else's page is
 * indistinguishable from a phishing one — so the consent screen is a separate window or a full-page
 * navigation, never a dialog. A popup is the better of the two here: the form behind it never
 * unmounts, so a half-filled register form survives, and the draft comes back as a message rather
 * than needing somewhere to live across a navigation.
 *
 * The full-page path is still the fallback for a blocked popup, which is most of mobile. Both land
 * on the same `GET /api/auth/google`; that route decides which it is in by looking for an opener.
 *
 * ## What this component does NOT do
 *
 * It never sees the authorization code, the state, or any token. It asks the route handler where to
 * send the browser, and later receives an outcome. The exchange, the state check and the session
 * cookie are all server-side — see `app/api/auth/google/route.ts`.
 */

interface SocialSignInProps {
  /** Which screen the button is on. Sealed into the signed state, so it cannot be changed later. */
  mode: GoogleAuthMode;
  /** Same-origin path to land on after a successful sign-in. Ignored on the register screen. */
  next?: string;
  /**
   * Called when Google verified an address that has no account yet. Given on the register screen,
   * which fills itself in; omitted on sign-in, where there is no form to fill and the draft is
   * carried to /register instead.
   */
  onDraft?: (draft: GoogleRegistrationDraft) => void;
  /**
   * Given a failure code and the copy for it. Lets a screen put a message where the user can act on
   * it — the register form attaches `USER_002` to the email field. Defaults to a toast.
   */
  onError?: (code: string, message: string) => void;
  /** Called after a successful sign-in. */
  onSuccess?: () => void;
}

/**
 * The API's messages are localized and perfectly good, but only a CODE crosses back from the
 * callback (see the note in that route), so the copy lives here. Anything not listed gets the
 * fallback — these are the codes that need the user to do something different.
 */
const ERROR_COPY: Record<string, string> = {
  [ErrorCode.GoogleNotConfigured]: "Google sign-in isn't available right now. Please use your email address.",
  [ErrorCode.GoogleInvalidState]: "That Google sign-in couldn't be verified. Please try again.",
  [ErrorCode.GoogleExchangeFailed]: "We couldn't complete your Google sign-in. Please try again.",
  [ErrorCode.GoogleEmailNotVerified]:
    "Google hasn't verified the email address on that account. Use a different account, or sign up with your email address.",
  [ErrorCode.EmailAlreadyExists]: "An account already uses that email address. Sign in instead.",
  [ErrorCode.AccountInactive]: "That account is no longer active. Please contact support.",
};

/**
 * Size only. `noopener` is deliberately absent rather than set to "no": the whole flow depends on
 * the popup being able to reach `window.opener`, and a feature string that so much as mentions
 * `noopener` risks a user agent honouring the token and ignoring the value — which would strand
 * every popup on the redirect fallback, inside the popup.
 */
const POPUP_FEATURES = "popup=yes,width=520,height=640";

export function SocialSignIn({ mode, next, onDraft, onError, onSuccess }: SocialSignInProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, setIsPending] = useState(false);

  /**
   * Set the moment an outcome arrives. It does two jobs: the second delivery route is ignored when
   * the first already landed, and the abandonment timer knows not to fire.
   *
   * There is deliberately no ref holding the popup window. COOP makes every property of it — even
   * `closed` — unreadable, so a reference to it is a reference to something that cannot be asked
   * anything.
   */
  const settledRef = useRef(false);

  const report = useCallback(
    (code: string) => {
      const message = ERROR_COPY[code] ?? "We couldn't complete your Google sign-in. Please try again.";
      if (onError) onError(code, message);
      else toast.error(message);
    },
    [onError],
  );

  /**
   * The full-page path comes back with the code on the URL rather than in a message. Read once and
   * stripped, so a refresh doesn't replay a stale failure — `replaceState` rather than `router`, to
   * avoid a re-render whose only purpose is to shorten a URL.
   */
  const authError = searchParams.get("authError");
  useEffect(() => {
    if (!authError) return;
    report(authError);

    const url = new URL(window.location.href);
    url.searchParams.delete("authError");
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }, [authError, report]);

  /**
   * Outcomes from the popup, over both routes it can arrive by.
   *
   * The BroadcastChannel is the one that actually works: Google's consent screen sends
   * `Cross-Origin-Opener-Policy: same-origin`, so by the time the callback runs, `window.opener` may
   * be null and `postMessage` has nowhere to go. A channel is same-origin messaging that never
   * involved the opener, so COOP has nothing to sever. `message` stays as the second route for
   * browsers where the link survived — whichever lands first wins, and `settledRef` drops the other.
   */
  useEffect(() => {
    function handle(raw: unknown) {
      if (settledRef.current) return;

      if (typeof raw !== "object" || raw === null) return;
      const message = raw as { source?: string; outcome?: Record<string, unknown> };
      if (message.source !== "skillos-google" || !message.outcome) return;

      settledRef.current = true;
      setIsPending(false);

      const outcome = message.outcome;

      // Cancelled at Google. Not a failure — say nothing and leave the form as it was.
      if (outcome.cancelled) return;

      if (typeof outcome.error === "string") {
        report(outcome.error);
        return;
      }

      if (outcome.draft) {
        const draft = outcome.draft as GoogleRegistrationDraft;
        if (onDraft) {
          onDraft(draft);
        } else {
          // No form here to fill in. The draft has to survive the navigation, and sessionStorage is
          // where the full-page path leaves it too — so /register has one place to look.
          try {
            sessionStorage.setItem(GOOGLE_DRAFT_STORAGE_KEY, JSON.stringify(draft));
          } catch {
            // Private mode, or storage full. The register form still opens; it just won't be filled.
          }
          router.push("/register");
        }
        return;
      }

      if (outcome.signedIn) {
        onSuccess?.();
        // refresh() re-runs proxy.ts so it sees the cookie the callback set; without it the guard
        // judges from its stale view of a request that had no session and bounces back to /signin.
        router.replace(typeof outcome.redirect === "string" ? outcome.redirect : HOME_PATH);
        router.refresh();
      }
    }

    function onMessage(event: MessageEvent) {
      // postMessage can come from any frame on any origin; a channel message cannot leave this one.
      if (event.origin !== window.location.origin) return;
      handle(event.data);
    }

    window.addEventListener("message", onMessage);

    const channel =
      typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(GOOGLE_RESULT_CHANNEL);
    if (channel) channel.onmessage = (event) => handle(event.data);

    return () => {
      window.removeEventListener("message", onMessage);
      channel?.close();
    };
  }, [onDraft, report, router]);

  /**
   * Re-enables the button if no outcome ever arrives — a popup closed by hand posts nothing.
   *
   * A timer rather than polling `popup.closed`, which is the obvious approach and does not work:
   * COOP severs the reference while the popup sits on Google's origin, so every read is refused,
   * logs a console warning, and answers as though the window had closed. Generous, because the
   * person may be choosing an account, typing a password and answering a 2FA prompt; the signed
   * state outlives this at fifteen minutes, so an outcome arriving late is still honoured.
   */
  useEffect(() => {
    if (!isPending) return;

    const timer = window.setTimeout(() => {
      if (!settledRef.current) setIsPending(false);
    }, 180_000);

    return () => window.clearTimeout(timer);
  }, [isPending]);

  async function start() {
    if (isPending) return;

    // Opened BEFORE the await, and this is not optional: a popup blocker allows `window.open` only
    // inside the synchronous part of a user gesture. Opened after the fetch resolves it is blocked
    // every time, and the flow silently falls back to a full-page navigation nobody asked for.
    const popup = window.open("about:blank", "skillos-google", POPUP_FEATURES);

    settledRef.current = false;
    setIsPending(true);

    try {
      // Whether a popup exists is decided HERE and travels in the state cookie, because the callback
      // cannot tell: COOP can leave it with a null `window.opener` and no way to know it is one.
      const authorizationUrl = await appStartGoogleAuth(mode, next, popup !== null);

      if (popup) {
        popup.location.href = authorizationUrl;
      } else {
        // Blocked — most of mobile. Same flow, one window: the callback sees popup:false in the
        // cookie and navigates this tab instead of trying to hand an outcome to nobody.
        window.location.assign(authorizationUrl);
      }
    } catch (error) {
      popup?.close();
      settledRef.current = true;
      setIsPending(false);

      // Straight from the route handler rather than through the code map: this one never reached
      // Google, so ApiError still carries the API's own localized message.
      const message = getErrorMessage(error, "We couldn't start Google sign-in. Please try again.");
      if (onError) onError(ErrorCode.GoogleNotConfigured, message);
      else toast.error(message);
    }
  }

  return (
    <div className="flex flex-col gap-[calc(var(--auth-u,1rem)*1.4)]">
      <div className="flex items-center gap-4">
        <Separator className="flex-1" />
        <span className="shrink-0 text-sm text-muted-foreground">or continue with</span>
        <Separator className="flex-1" />
      </div>

      <Button
        type="button"
        variant="outline"
        onClick={() => void start()}
        disabled={isPending}
        className={CONTROL.button}
      >
        {isPending ? <Spinner /> : <GoogleIcon className="size-5" />}
        {isPending ? "Waiting for Google…" : "Continue with Google"}
      </Button>
    </div>
  );
}
