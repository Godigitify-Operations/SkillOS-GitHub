"use client";

import { useCallback, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Lock, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import { Field, fieldAria } from "@/components/form/field";
import { InputAffix } from "@/components/form/input-affix";
import { PasswordInput } from "@/components/form/password-input";
import { cn } from "@/lib/utils";
import { HOME_PATH } from "@/lib/routes";
import { appLogin } from "@/services/app-auth-api";
import { getErrorMessage } from "@/services/errors";
import { GoogleAuthMode } from "@/services/google-api";
import { CONTROL, comingSoon } from "../constants";
import { SocialSignIn } from "./social-sign-in";

/**
 * The API's login field is `userName`, not `email` — `LoginCommandHandler` matches on `UserName`
 * alone. The label is a UI decision; the wire name is the API's, so don't rename the payload field.
 *
 * Validation stops at "plausible address": the server has no rule beyond `NotEmpty`, and the point
 * is to catch a typo before a round-trip, not to pre-judge credentials.
 */
const schema = z.object({
  email: z.string().trim().min(1, "Enter your email address").pipe(z.email("Enter a valid email address")),
  password: z.string().min(1, "Enter your password"),
});

type FormValues = z.infer<typeof schema>;

export function SignInForm({
  redirectTo,
  onSuccess,
}: {
  redirectTo?: string;
  onSuccess?: () => void;
} = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [formError, setFormError] = useState<string | null>(null);

  /*
   * `"onTouched"`: validate on first blur, then on every keystroke. The default `"onSubmit"` lets a
   * typo look accepted until the whole form lights up at once; `"onChange"` is worse, nagging from
   * the first character while you are still spelling the address out. `reValidateMode` stays
   * `"onChange"` so a message clears itself as soon as the field is right.
   */
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: { email: "", password: "" },
  });

  /**
   * Signs in, then sends the new session through the proxy's landing route.
   *
   * The proxy reads the new session on /dashboard and decides the landing page.
   */
  async function onSubmit(values: FormValues) {
    setFormError(null);
    try {
      await appLogin({
        userName: values.email,
        password: values.password,
      });

      // A caller-owned destination wins over the page's query string, so an embedded sign-in can
      // guarantee where it lands even if the public URL carries an unrelated `next` parameter.
      const next = redirectTo ? null : searchParams.get("next");
      const entry = redirectTo ?? (next ? `${HOME_PATH}?${new URLSearchParams({ next })}` : HOME_PATH);

      // refresh() re-runs proxy.ts so it sees the new cookie; without it the guard bounces us back
      // to /signin from its stale view of the request.
      //
      // Inside the transition so the button stays busy until the next screen commits — neither call
      // is awaitable, so otherwise `onSubmit` resolves here and the spinner stops on a sign-in form
      // that has already succeeded. Same reasoning as RegisterForm.
      onSuccess?.();
      startNavigating(() => {
        router.replace(entry);
        router.refresh();
      });
    } catch (error) {
      // USER_009 is one generic message for both "no such user" and "wrong password", by design.
      // Show it verbatim and form-level — attaching it to a field would leak which half was wrong.
      setFormError(getErrorMessage(error, "Sign in failed. Please try again."));
    }
  }

  /** Spans the navigation that `isSubmitting` cannot — see the note in `onSubmit`. */
  const [isNavigating, startNavigating] = useTransition();
  const isSubmitting = form.formState.isSubmitting || isNavigating;
  const errors = form.formState.errors;

  /**
   * Google failures are form-level for the same reason USER_009 is: nothing on this screen is the
   * field that was wrong. `useCallback` because `<SocialSignIn>` holds it in an effect dependency.
   */
  const handleGoogleError = useCallback((_code: string, message: string) => setFormError(message), []);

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

        <Field
          label="Email address"
          htmlFor="email"
          error={errors.email?.message}
          className={CONTROL.field_gap}
        >
          <InputAffix className={CONTROL.affix} leading={<Mail aria-hidden="true" />}>
            <Input
              id="email"
              type="email"
              inputMode="email"
              placeholder="Enter your email"
              autoComplete="username"
              // No autoFocus, deliberately: it scrolls a phone past the heading to raise the
              // keyboard, and announces an empty textbox instead of what the page is. The OTP
              // dialog's autoFocus is a different case — it opens on a click and should take focus.
              disabled={isSubmitting}
              className={CONTROL.field}
              {...fieldAria("email", errors.email?.message)}
              {...form.register("email")}
            />
          </InputAffix>
        </Field>

        <Field
          label="Password"
          htmlFor="password"
          error={errors.password?.message}
          className={CONTROL.field_gap}
          labelAction={
            <Button
              type="button"
              variant="link"
              onClick={() => comingSoon("Password reset")}
              className="h-auto p-0 font-medium"
            >
              Forgot password?
            </Button>
          }
        >
          <PasswordInput
            id="password"
            placeholder="Enter your password"
            autoComplete="current-password"
            disabled={isSubmitting}
            groupClassName={CONTROL.affix}
            className={CONTROL.field}
            leading={<Lock aria-hidden="true" />}
            {...fieldAria("password", errors.password?.message)}
            {...form.register("password")}
          />
        </Field>

        <Button type="submit" disabled={isSubmitting} className={CONTROL.button}>
          {isSubmitting && <Spinner />}
          Sign in
        </Button>
      </form>

      {/* `next` is passed unchecked on purpose — the route handler validates it as same-origin
          before it goes anywhere near a cookie, which is the only place it can be trusted. */}
      <SocialSignIn
        mode={GoogleAuthMode.SignIn}
        next={redirectTo ?? searchParams.get("next") ?? undefined}
        onError={handleGoogleError}
        onSuccess={onSuccess}
      />

      <p className="text-center text-sm text-muted-foreground">
        New to SkillOS?{" "}
        <Link href="/register" className="font-semibold text-primary hover:underline">
          Create your free account &rsaquo;
        </Link>
      </p>
    </div>
  );
}
