"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { BadgeCheck, Lock, Mail, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import { Field, fieldAria } from "@/components/form/field";
import { applyApiFieldErrors } from "@/components/form/api-field-errors";
import { InputAffix } from "@/components/form/input-affix";
import { OtpDialog } from "@/components/form/otp-dialog";
import { PasswordInput } from "@/components/form/password-input";
import { PasswordStrength, passwordIssue } from "@/components/form/password-strength";
import { comingSoon } from "@/lib/coming-soon";
import { cn } from "@/lib/utils";
import { HOME_PATH } from "@/lib/routes";
import { appRegister, appSendVerificationCode, appVerifyCode } from "@/services/app-registration-api";
import { ErrorCode, getErrorMessage, isApiError } from "@/services/errors";
import {
  GOOGLE_DRAFT_STORAGE_KEY,
  GoogleAuthMode,
  type GoogleRegistrationDraft,
} from "@/services/google-api";
import { VerificationChannel } from "@/services/types/enums";
import { CONTROL } from "../constants";
import { SocialSignIn } from "./social-sign-in";

/**
 * Create-account form. Client Component; the page around it stays a Server Component so it keeps
 * `metadata` and ships the artwork and `<h1>` as HTML — same split as /signin.
 *
 * **Wired:** email verification and account creation, through this app's route handlers. Success
 * comes back with a session cookie already set, so the learner lands on the dashboard signed in.
 *
 * **Wired — Google.** "Continue with Google" fills in the name and address and arrives already
 * verified, because Google established the same fact the six-digit code exists to establish. The
 * token it brings is an ordinary `verification_codes` row, so `onSubmit` needed no new branch — only
 * `EmailProof.source` differs, and only to choose a line of copy. The draft reaches this form two
 * ways: as a callback from `<SocialSignIn>` when the popup succeeded, or through `sessionStorage`
 * when the flow began on /signin (or fell back to a full-page navigation) and a redirect landed here.
 *
 * **Not wired — mobile verification**, deliberately: `SmsChannel.IsEnabled` is hard false on the
 * API, so a phone code cannot be delivered and the send endpoint answers `VERIF_005`. The number is
 * still collected and stored. To finish it: give the mobile field the email field's three handlers,
 * pass the token as `phoneVerificationToken`, and add it to `canSubmit`.
 *
 * **Indian numbers only** — a product decision, not a technical limit. `DIAL_CODE` is the one line
 * that has to become a control if a second country is ever offered.
 */

/**
 * Mirrors what the API enforces, to catch mistakes before a round-trip — not as the only check.
 *
 * Location is absent even though the mockup draws it: the register command no longer takes it, and
 * where somebody sits is a profile answer given after the account exists. Password rules come from
 * `PASSWORD_RULES` rather than being written out, because the meter scores against that same array
 * — duplicating the regexes is how a checklist shows five ticks over a field that refuses to submit.
 */
const schema = z
  .object({
    fullName: z.string().trim().min(1, "Enter your full name").max(200, "That name is too long"),
    email: z
      .string()
      .trim()
      .min(1, "Enter your email address")
      .max(256, "That email address is too long")
      .pipe(z.email("Enter a valid email address")),
    /**
     * The NATIONAL number only — `DIAL_CODE` is prepended on submit. Ten digits starting 6-9 is the
     * whole of India's mobile plan. Separators are stripped before the rule applies.
     */
    phone: z
      .string()
      .trim()
      .min(1, "Enter your mobile number")
      .refine((value) => /^[6-9]\d{9}$/.test(digitsOnly(value)), "Enter a valid 10-digit mobile number"),
    password: z.string().superRefine((value, ctx) => {
      const issue = passwordIssue(value);
      if (issue) ctx.addIssue({ code: "custom", message: issue });
    }),
    confirmPassword: z.string().min(1, "Re-enter your password"),
  })
  // On `confirmPassword`, not on the object: an error with no `path` lands in the form's root and
  // renders nowhere, which is the silent-dead-button failure this whole screen is trying to avoid.
  .refine((values) => values.password === values.confirmPassword, {
    message: "Both passwords must match",
    path: ["confirmPassword"],
  });

type FormValues = z.infer<typeof schema>;

/** The fields the API can name in a validation error. `confirmPassword` is ours alone. */
const API_FIELDS = ["fullName", "email", "phone", "password"] as const;

/** Used only if the API's `resendAvailableAt` is unreadable — the design's countdown. */
const RESEND_FALLBACK_SECONDS = 60;

/** A constant, not a literal in the markup: the line that becomes a control for a second country. */
const DIAL_CODE = "+91";

/**
 * Proof that one address answered, and which address it answered for.
 *
 * The address rides along because the token is bound to it server-side — editing the field after
 * verifying must drop the proof, or the form submits a token the API rejects with `VERIF_006`.
 */
interface EmailProof {
  token: string;
  /** Normalized, so a change of case or stray whitespace is not treated as a different address. */
  destination: string;
  /**
   * How the address was proven. The API cannot tell them apart — both are the same single-use row —
   * and this only chooses one line of copy. It rides on the proof rather than its own `useState` so
   * every path that drops a proof drops its provenance too.
   */
  source: "code" | "google";
}

export function RegisterForm() {
  const router = useRouter();

  const [proof, setProof] = useState<EmailProof | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(RESEND_FALLBACK_SECONDS);
  const [formError, setFormError] = useState<string | null>(null);

  /**
   * The dialog's `key`, bumped on every open — a changed key remounts it with fresh digits and a
   * restarted countdown. An effect resetting on `open` would render once with the stale digits
   * showing. A counter, not `isDialogOpen`, so CLOSING keeps the exit animation.
   */
  const [otpSession, setOtpSession] = useState(0);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    // Report on blur, then live. The default ("onSubmit") means filling all five fields before
    // learning the first was wrong.
    mode: "onTouched",
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
    },
  });

  const { errors } = form.formState;

  /**
   * `isSubmitting` ends when `onSubmit`'s promise settles, and the navigation that follows it is
   * NOT part of that promise — `router.replace` returns void and cannot be awaited. On its own it
   * would stop the spinner and re-enable the button the instant the account was created, leaving the
   * filled-in form on screen, apparently idle, until the dashboard's payload lands. Worse than merely
   * looking stuck: an enabled Create Account is an invitation to press it again, and the second press
   * reaches an address that now exists and answers USER_002 over a form that succeeded.
   *
   * The transition covers precisely that gap — `isNavigating` stays true until the navigation
   * commits, which is also when this component unmounts.
   */
  const [isNavigating, startNavigating] = useTransition();
  const isBusy = form.formState.isSubmitting || isNavigating;

  /** `useWatch`, not `form.watch` — the latter subscribes the whole form to the whole form. */
  const password = useWatch({ control: form.control, name: "password" });

  /**
   * Fills the form in from a completed Google flow.
   *
   * `setValue` rather than `reset`: a password or mobile number already typed is the user's, and a
   * reset would throw it away. Stable identity matters — `<SocialSignIn>` holds this in an effect
   * dependency, and a new function each render would resubscribe its message listener each render.
   */
  const applyDraft = useCallback(
    (draft: GoogleRegistrationDraft) => {
      if (draft.fullName) form.setValue("fullName", draft.fullName, { shouldValidate: true });
      form.setValue("email", draft.email, { shouldValidate: true });
      form.clearErrors("email");

      setProof({
        token: draft.emailVerificationToken,
        destination: normalizeEmail(draft.email),
        source: "google",
      });
      setFormError(null);

      // The first thing Google could not supply. Landing focus here says what is left to do without
      // a line of copy that then has to be kept true.
      form.setFocus("phone");
    },
    [form],
  );

  /**
   * The other way a draft arrives: the flow began on /signin, or the popup was blocked and a
   * full-page callback redirected here. Read once and removed — the token is single-use, and one
   * left in storage would refill this form on a later visit with a proof that has since expired.
   *
   * It has to be an effect. `sessionStorage` does not exist while this page is prerendered, and
   * seeding during render would make the client's first pass disagree with the HTML it is hydrating
   * — the email field would show a green "Verified" the server never rendered.
   *
   * `react-hooks/set-state-in-effect` is disabled for that one line rather than worked around. The
   * rule guards against cascading renders from an effect that re-syncs on every change; this reads
   * an external store exactly once, empties it, and is fenced by a ref, so there is nothing left to
   * cascade from. Every alternative costs something real — making the route dynamic to read a
   * cookie, or an extra endpoint to fetch what is already in hand.
   */
  const hasReadStoredDraft = useRef(false);
  useEffect(() => {
    if (hasReadStoredDraft.current) return;
    hasReadStoredDraft.current = true;

    let raw: string | null = null;
    try {
      raw = sessionStorage.getItem(GOOGLE_DRAFT_STORAGE_KEY);
      sessionStorage.removeItem(GOOGLE_DRAFT_STORAGE_KEY);
    } catch {
      return; // Private mode, or storage disabled. The form still works from scratch.
    }
    if (!raw) return;

    try {
      const draft = JSON.parse(raw) as GoogleRegistrationDraft;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot read of an external store; see above
      if (draft?.email && draft.emailVerificationToken) applyDraft(draft);
    } catch {
      // Malformed. Nothing to fill in, and nothing worth telling the user about.
    }
  }, [applyDraft]);

  /**
   * `USER_002` belongs on the email field with a way out of it, not in a banner over six fields —
   * the same treatment `verifyEmailCode` gives the same wall when the six-digit flow hits it.
   */
  const handleGoogleError = useCallback(
    (code: string, message: string) => {
      if (code === ErrorCode.EmailAlreadyExists) {
        form.setError("email", { message });
        form.setFocus("email");
        toast.error(message, {
          description: "Sign in instead, or register with a different address.",
          action: { label: "Sign in", onClick: () => router.push("/signin") },
        });
        return;
      }

      setFormError(message);
    },
    [form, router],
  );

  /**
   * Validate, send, and only then open the dialog. Both halves of that order matter: validating
   * first means no code is wasted on a malformed address, and opening only after the send succeeds
   * makes the dialog's "We've sent a code to…" a fact rather than a hope.
   */
  async function sendEmailCode() {
    const isValid = await form.trigger("email");
    if (!isValid) {
      form.setFocus("email");
      return;
    }

    setFormError(null);
    setIsSendingCode(true);

    try {
      const result = await appSendVerificationCode({
        channel: VerificationChannel.Email,
        destination: form.getValues("email"),
      });

      setResendSeconds(secondsUntil(result.resendAvailableAt));
      setOtpSession((n) => n + 1);
      setIsDialogOpen(true);
    } catch (error) {
      setFormError(getErrorMessage(error, "We couldn't send the code. Please try again."));
    } finally {
      setIsSendingCode(false);
    }
  }

  /**
   * Returns the API's message rather than `false` on rejection: "expired" and "too many attempts"
   * need different things from the user, and generic wording sends people into a retry loop against
   * a dead code. Already localized server-side, so passed through untouched.
   */
  async function verifyEmailCode(code: string): Promise<true | string> {
    const email = form.getValues("email");

    try {
      const result = await appVerifyCode({
        channel: VerificationChannel.Email,
        destination: email,
        code,
      });

      setProof({ token: result.verificationToken, destination: normalizeEmail(email), source: "code" });
      setIsDialogOpen(false);
      return true;
    } catch (error) {
      // Code was right, address already has an account. The API only says so after the code is
      // answered — before that it would be an enumeration oracle — so this ends the flow rather
      // than failing the code.
      if (isApiError(error) && error.code === ErrorCode.EmailAlreadyExists) {
        const message = getErrorMessage(error);

        setIsDialogOpen(false);
        form.setError("email", { message });
        form.setFocus("email");

        // A toast as well as the field error: the dialog is closing over that field, so a message
        // living only under it is one nobody sees arrive. The action is the point.
        toast.error(message, {
          description: "Sign in instead, or register with a different address.",
          action: { label: "Sign in", onClick: () => router.push("/signin") },
        });

        return message;
      }

      return getErrorMessage(error, "That code doesn't match. Check it and try again.");
    }
  }

  /**
   * A toast, not the dialog's error line: that line belongs to the code just typed, and "you asked
   * too soon" over six digits still on screen reads as those digits being rejected.
   */
  async function resendEmailCode() {
    try {
      const result = await appSendVerificationCode({
        channel: VerificationChannel.Email,
        destination: form.getValues("email"),
      });

      setResendSeconds(secondsUntil(result.resendAvailableAt));
      toast.success("We've sent you a new code.");
    } catch (error) {
      toast.error(getErrorMessage(error, "We couldn't resend the code. Please try again."));
    }
  }

  /**
   * Without this you could verify one address, change it, and submit an unverified one carrying a
   * verified token. Compared after normalization, so fixing capitalisation costs nothing.
   */
  function dropProofIfEmailChanged(event: React.ChangeEvent<HTMLInputElement>) {
    if (proof && normalizeEmail(event.target.value) !== proof.destination) {
      setProof(null);
    }
  }

  /** Re-checks the confirmation against a password that has just changed — see the note below. */
  function revalidateConfirmation() {
    if (form.getValues("confirmPassword")) {
      void form.trigger("confirmPassword");
    }
  }

  /**
   * `router.refresh()` after the replace is NOT optional: the session cookie came from the register
   * route's response, and without it the route guard judges from its stale view of a request that
   * had no session — bouncing a freshly created account back to /signin.
   *
   * Both run inside `startNavigating`, which is what keeps the form busy across the navigation —
   * neither returns a promise, so without the transition `onSubmit` resolves here and the spinner
   * dies while the account exists but the new screen has not arrived. See `isNavigating` above.
   */
  async function onSubmit(values: FormValues) {
    // The button is already disabled without a proof; this keeps the non-null assertion out of the
    // payload below.
    if (!proof) return;

    setFormError(null);

    try {
      await appRegister({
        fullName: values.fullName,
        email: values.email,
        phone: `${DIAL_CODE} ${digitsOnly(values.phone)}`,
        password: values.password,
        emailVerificationToken: proof.token,
        // No phoneVerificationToken — mobile verification is not wired. The API accepts that while
        // Verification:RequirePhoneVerification is false, and checks the token when one IS sent.
      });

      startNavigating(() => {
        router.replace(HOME_PATH);
        router.refresh();
      });
    } catch (error) {
      setFormError(applyServerError(error));
    }
  }

  /**
   * Puts a failure where the user can act on it. A taken email or number belongs on that field —
   * a banner above six fields doesn't say which. `VERIF_006` drops the token so the Verify button
   * comes back, rather than a green tick over a form that cannot submit. Everything else banners.
   */
  function applyServerError(error: unknown): string {
    const message = getErrorMessage(error, "We couldn't create your account. Please try again.");
    if (!isApiError(error)) return message;

    if (error.code === ErrorCode.VerificationNotVerified) {
      setProof(null);
      form.setFocus("email");
      return message;
    }

    if (error.code === ErrorCode.EmailAlreadyExists || error.code === ErrorCode.UserNameAlreadyExists) {
      form.setError("email", { message });
      form.setFocus("email");
      return message;
    }

    if (error.code === ErrorCode.PhoneAlreadyExists) {
      form.setError("phone", { message });
      form.setFocus("phone");
      return message;
    }

    // Anything else is generic field-level validation from the API's own validator.
    applyApiFieldErrors(error, form.setError, API_FIELDS);
    return message;
  }

  const canSubmit = proof !== null;

  return (
    <div className={cn("flex flex-col", CONTROL.block_gap)}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className={cn("flex flex-col", CONTROL.form_gap)}
        noValidate
      >
        {formError && (
          <Alert variant="destructive">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        )}

        <Field label="Full Name" htmlFor="fullName" error={errors.fullName?.message} className={CONTROL.field_gap}>
          <InputAffix className={CONTROL.affix} leading={<User aria-hidden="true" />}>
            <Input
              id="fullName"
              placeholder="Enter your full name"
              autoComplete="name"
              // No autoFocus — see signin-form.tsx. Worse here: this form is long enough that
              // landing scrolled past the heading would hide what the page is for.
              disabled={isBusy}
              className={CONTROL.field}
              {...fieldAria("fullName", errors.fullName?.message)}
              {...form.register("fullName")}
            />
          </InputAffix>
        </Field>

        <Field label="Email Address" htmlFor="email" error={errors.email?.message} className={CONTROL.field_gap}>
          {/* Wrapped so the provenance line sits tight under its field, the same way the password
              meter does — `field_gap` is measured for label-to-control and reads as a separator. */}
          <div className="flex flex-col gap-2">
            <InputAffix
              className={cn(CONTROL.affix, "[--input-affix-end:5.5rem]")}
              leading={<Mail aria-hidden="true" />}
              trailing={
                <VerifyAffix
                  isVerified={proof !== null}
                  isBusy={isSendingCode}
                  onClick={() => void sendEmailCode()}
                  label="Verify email address"
                />
              }
            >
              <Input
                id="email"
                type="email"
                inputMode="email"
                placeholder="Enter your email"
                autoComplete="email"
                disabled={isBusy}
                className={CONTROL.field}
                {...fieldAria("email", errors.email?.message)}
                {...form.register("email", { onChange: dropProofIfEmailChanged })}
              />
            </InputAffix>

            {/* Says where the tick came from, because the user never typed a code for this one and a
                green "Verified" they don't remember earning reads as a bug. */}
            {proof?.source === "google" && (
              <p className="text-xs text-muted-foreground">
                Verified with your Google account. Change it and you&rsquo;ll need to verify by email.
              </p>
            )}
          </div>
        </Field>

        <Field label="Mobile Number" htmlFor="phone" error={errors.phone?.message} className={CONTROL.field_gap}>
          {/* The dial code sits where other fields put their icon. Not a control, so the affix keeps
              pointer-events-none and clicks land in the input. Wider because "+91" is 3 characters. */}
          <InputAffix
            className="[--input-affix:3.25rem] [--input-affix-end:5.5rem]"
            leading={<span className="text-sm font-medium text-foreground tabular-nums">{DIAL_CODE}</span>}
            trailing={
              <VerifyAffix
                isVerified={false}
                // Says so rather than opening a dialog whose code can never arrive — no SMS
                // provider, so this channel answers VERIF_005 to every send.
                onClick={() =>
                  comingSoon("Mobile verification", "Your email address is all we need for now.")
                }
                label="Verify mobile number"
              />
            }
          >
            <Input
              id="phone"
              type="tel"
              inputMode="tel"
              // "tel-national", not "tel": the dial code is fixed and printed beside the field, so a
              // browser autofilling a full international number here would repeat it.
              autoComplete="tel-national"
              placeholder="Mobile number"
              disabled={isBusy}
              className={CONTROL.field}
              {...fieldAria("phone", errors.phone?.message)}
              {...form.register("phone")}
            />
          </InputAffix>
        </Field>

        <Field label="Password" htmlFor="password" error={errors.password?.message} className={CONTROL.field_gap}>
          {/* Wrapped so the meter sits tight under its field — `field_gap` is measured for
              label-to-control and reads as a separator, which these two are not. */}
          <div className="flex flex-col gap-2.5">
            <PasswordInput
              id="password"
              placeholder="Create a strong password"
              autoComplete="new-password"
              disabled={isBusy}
              groupClassName={CONTROL.affix}
              className={CONTROL.field}
              leading={<Lock aria-hidden="true" />}
              {...fieldAria("password", errors.password?.message)}
              {...form.register("password", { onChange: revalidateConfirmation })}
            />
            <PasswordStrength value={password} />
          </div>
        </Field>

        <Field
          label="Confirm Password"
          htmlFor="confirmPassword"
          error={errors.confirmPassword?.message}
          className={CONTROL.field_gap}
        >
          <PasswordInput
            id="confirmPassword"
            placeholder="Re-enter your password"
            // "new-password" on both halves, per the WHATWG guidance: it is what tells a password
            // manager this is one new credential being confirmed, not a second one to store.
            autoComplete="new-password"
            disabled={isBusy}
            groupClassName={CONTROL.affix}
            className={CONTROL.field}
            leading={<Lock aria-hidden="true" />}
            {...fieldAria("confirmPassword", errors.confirmPassword?.message)}
            {...form.register("confirmPassword")}
          />
        </Field>

        <div className="flex flex-col gap-2">
          <Button type="submit" disabled={isBusy || !canSubmit} className={CONTROL.button}>
            {isBusy && <Spinner />}
            Create Account
          </Button>

          {/* Says WHY the button is disabled — the commonest dead end in a signup form. */}
          {!canSubmit && (
            <p className="text-center text-xs text-muted-foreground">
              Verify your email address to continue.
            </p>
          )}
        </div>
      </form>

      <SocialSignIn mode={GoogleAuthMode.Register} onDraft={applyDraft} onError={handleGoogleError} />

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/signin" className="font-semibold text-primary hover:underline">
          Sign in
        </Link>
      </p>

      <OtpDialog
        key={otpSession}
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        channel="email"
        destination={form.getValues("email")}
        resendSeconds={resendSeconds}
        onVerify={verifyEmailCode}
        onResend={() => void resendEmailCode()}
      />
    </div>
  );
}

/** Used by the validation rule and again on submit, so the string checked is the string sent. */
function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

/**
 * Matches `VerificationDestination.NormalizeEmail` server-side. Only decides whether an edit
 * invalidated the proof — never sent; the typed address is what goes on the wire.
 */
function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Clamped and guarded because it drives a disabled button: a skewed clock would otherwise leave
 * Resend unusable for hours, which is indistinguishable from broken. The cooldown is the server's
 * rule, hence read from its answer rather than assumed.
 */
function secondsUntil(timestamp: string): number {
  const seconds = Math.ceil((Date.parse(timestamp) - Date.now()) / 1000);
  if (!Number.isFinite(seconds)) return RESEND_FALLBACK_SECONDS;
  return Math.min(Math.max(seconds, 0), 300);
}

/**
 * The trailing control inside the email and mobile fields. The verified state is not colour alone —
 * an icon and the word "Verified", so it survives a reader who cannot distinguish the green.
 */
function VerifyAffix({
  isVerified,
  isBusy = false,
  onClick,
  label,
}: {
  isVerified: boolean;
  /** A code is on its way out. Disabled rather than hidden, so the field's width does not jump. */
  isBusy?: boolean;
  onClick: () => void;
  label: string;
}) {
  if (isVerified) {
    return (
      <span className="flex items-center gap-1 pe-1 text-xs font-semibold text-success">
        <BadgeCheck className="size-4" aria-hidden="true" />
        Verified
      </span>
    );
  }

  return (
    <Button
      type="button"
      variant="link"
      onClick={onClick}
      disabled={isBusy}
      aria-label={label}
      className="h-auto p-0 pe-1 font-semibold"
    >
      {isBusy ? "Sending…" : "Verify"}
    </Button>
  );
}
