"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { FaGithub } from "react-icons/fa6";
import { FcGoogle } from "react-icons/fc";
import { comingSoon } from "@/lib/coming-soon";
import { FORGOT_PASSWORD_PATH } from "@/lib/routes";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/form/field";
import { PasswordInput } from "@/components/form/password-input";
import {
  PASSWORD_RULES,
  PasswordMatchIndicator,
  PasswordStrength,
} from "@/components/form/password-strength";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DotPill } from "@/components/shared/status-pill";
import { CONTROL_SIZE, SECTION_CARD } from "./settings-parts";

/** "Chrome on Windows" from the user agent — enough to label this device. */
function describeThisDevice(): string {
  if (typeof navigator === "undefined") return "This browser";
  const ua = navigator.userAgent;
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /Chrome\//.test(ua)
      ? "Chrome"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Safari\//.test(ua)
          ? "Safari"
          : "Browser";
  const os = /Windows/.test(ua)
    ? "Windows"
    : /iPhone|iPad/.test(ua)
      ? "iOS"
      : /Android/.test(ua)
        ? "Android"
        : /Mac OS X/.test(ua)
          ? "macOS"
          : /Linux/.test(ua)
            ? "Linux"
            : "";
  return os ? `${browser} on ${os}` : browser;
}

function PasswordCard() {
  const ids = { cur: useId(), next: useId(), confirm: useId() };
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [signOutOthers, setSignOutOthers] = useState(true);

  const strong = PASSWORD_RULES.every((rule) => rule.test(next));
  const ready = current.length > 0 && strong && confirm === next;

  return (
    <Card className={SECTION_CARD}>
      <CardHeader>
        <CardTitle>Change password</CardTitle>
      </CardHeader>
      <CardContent>
      <form
        className="flex max-w-[480px] flex-col gap-3.5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!ready) return;
          // No signed-in change-password endpoint exists yet (only the emailed reset link).
          comingSoon("Changing your password here", "Use “Forgot your current password?” to reset it by email.");
        }}
      >
        <Field
          label="Current password"
          htmlFor={ids.cur}
          labelAction={
            <Link
              href={FORGOT_PASSWORD_PATH}
              className="text-xs font-semibold text-portal-theme-blue hover:text-portal-theme-blue-hover"
            >
              Forgot your current password?
            </Link>
          }
        >
          <PasswordInput
            id={ids.cur}
            className={CONTROL_SIZE}
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            autoComplete="current-password"
          />
        </Field>
        <Field label="New password" htmlFor={ids.next}>
          <PasswordInput
            id={ids.next}
            className={CONTROL_SIZE}
            value={next}
            onChange={(e) => setNext(e.target.value)}
            autoComplete="new-password"
          />
          <PasswordStrength value={next} />
        </Field>
        <Field label="Confirm new password" htmlFor={ids.confirm}>
          <PasswordInput
            id={ids.confirm}
            className={CONTROL_SIZE}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            autoComplete="new-password"
            aria-invalid={(confirm.length > 0 && confirm !== next) || undefined}
          />
          <PasswordMatchIndicator password={next} confirmPassword={confirm} />
        </Field>
        <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-slate-700">
          <Checkbox checked={signOutOthers} onCheckedChange={(checked) => setSignOutOthers(checked)} />
          Sign me out on other devices
        </label>
        <Button type="submit" size="lg" disabled={!ready} className="self-start">
          Update password
        </Button>
      </form>
      </CardContent>
    </Card>
  );
}

function ConnectedSignIn() {
  const providers = [
    {
      key: "google",
      name: "Google",
      icon: <FcGoogle className="size-4" aria-hidden="true" />,
      hint: "Use “Continue with Google” on the sign-in page.",
    },
    {
      key: "github",
      name: "GitHub",
      icon: <FaGithub className="size-4 text-slate-900" aria-hidden="true" />,
      hint: "Use “Continue with GitHub” on the sign-in page.",
    },
  ];
  return (
    <Card className={SECTION_CARD}>
      <CardHeader>
        <CardTitle>Connected sign-in</CardTitle>
        <CardDescription>Seeing and managing which accounts are linked is coming soon.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2.5">
        {providers.map((p) => (
          <div key={p.key} className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 p-3">
            <span className="flex size-9 items-center justify-center rounded-[10px] bg-slate-100" aria-hidden="true">
              {p.icon}
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold text-slate-900">{p.name}</div>
              <div className="text-xs text-slate-500">{p.hint}</div>
            </div>
            <DotPill tone="neutral" label="Soon" dot={false} />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function SignedInDevices() {
  const [device] = useState(describeThisDevice);
  return (
    <Card className={SECTION_CARD}>
      <CardHeader>
        <CardTitle>Where you&apos;re signed in</CardTitle>
        <CardAction>
          <Button variant="outline" size="lg" onClick={() => comingSoon("Signing out other devices")}>
            Sign out everywhere else
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border p-3 text-[13px]">
          <span className="font-bold text-foreground">{device}</span>
          <span className="flex-1 text-muted-foreground">Active now</span>
          <DotPill tone="info" label="This device" dot={false} />
        </div>
        <div className="text-xs text-muted-foreground">A list of your other devices is coming soon.</div>
      </CardContent>
    </Card>
  );
}

export function SecuritySection() {
  return (
    <div className="flex flex-col gap-5">
      <PasswordCard />
      <ConnectedSignIn />
      <SignedInDevices />
    </div>
  );
}
