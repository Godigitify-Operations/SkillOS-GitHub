"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { ExternalLink, Globe, Loader2, MailCheck, Pencil } from "lucide-react";
import { FaGithub, FaLinkedin } from "react-icons/fa6";
import { FcGoogle } from "react-icons/fc";
import { toast } from "sonner";
import { comingSoon } from "@/lib/coming-soon";
import { getErrorMessage } from "@/services/errors";
import type { UserResponse } from "@/services/types/auth-types";
import {
  useChangePasswordMutation,
  useMyProfile,
  useUpdateConnectedAccountsMutation,
} from "@/features/account/data/queries";
import { FORGOT_PASSWORD_PATH } from "@/lib/routes";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/form/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/form/password-input";
import {
  PASSWORD_RULES,
  PasswordMatchIndicator,
  PasswordStrength,
} from "@/components/form/password-strength";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { QueryErrorState } from "@/components/shared/query-error-state";
import { DotPill } from "@/components/shared/status-pill";
import { CONTROL_SIZE, SECTION_CARD, SettingsSectionSkeleton } from "./settings-parts";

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

  const changePassword = useChangePasswordMutation();

  const strong = PASSWORD_RULES.every((rule) => rule.test(next));
  const sameAsCurrent = current.length > 0 && next.length > 0 && next === current;
  const ready = current.length > 0 && strong && !sameAsCurrent && confirm === next && !changePassword.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    try {
      await changePassword.mutateAsync({
        currentPassword: current,
        newPassword: next,
        signOutOtherDevices: signOutOthers,
      });
      toast.success("Password updated");
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to update your password."));
    }
  };

  return (
    <Card className={SECTION_CARD}>
      <CardHeader>
        <CardTitle>Change password</CardTitle>
      </CardHeader>
      <CardContent>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => void handleSubmit(e)}
      >
        <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
          <div className="sm:col-span-2 sm:max-w-[calc(50%-0.625rem)]">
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
          </div>
          <Field
            label="New password"
            htmlFor={ids.next}
            error={sameAsCurrent ? "New password cannot be the same as your current password." : undefined}
          >
            <PasswordInput
              id={ids.next}
              className={CONTROL_SIZE}
              value={next}
              onChange={(e) => setNext(e.target.value)}
              autoComplete="new-password"
              aria-invalid={sameAsCurrent || undefined}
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
        </div>
        <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-slate-700">
          <Checkbox checked={signOutOthers} onCheckedChange={(checked) => setSignOutOthers(checked)} />
          Sign me out on other devices
        </label>
        <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
          <Button
            type="button"
            variant="outline"
            className="h-10 rounded-lg px-5 text-sm"
            disabled={current.length === 0 && next.length === 0 && confirm.length === 0 && signOutOthers}
            onClick={() => {
              setCurrent("");
              setNext("");
              setConfirm("");
              setSignOutOthers(true);
            }}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={!ready} className="h-10 rounded-lg px-5 text-sm">
            {changePassword.isPending ? <Loader2 className="size-4 animate-spin" /> : "Update password"}
          </Button>
        </div>
      </form>
      </CardContent>
    </Card>
  );
}

function AuthenticationMethods({ signUpProvider }: { signUpProvider: string }) {
  const normalized = signUpProvider.toLowerCase();
  const methods = [
    {
      key: "password",
      name: "Email & password",
      icon: <MailCheck className="size-4 text-primary" aria-hidden="true" />,
      hint: "Sign in with your account email and password.",
    },
    {
      key: "google",
      name: "Google",
      icon: <FcGoogle className="size-4" aria-hidden="true" />,
      hint: "Use “Continue with Google” on the sign-in page.",
    },
    {
      key: "github",
      name: "GitHub sign-in",
      icon: <FaGithub className="size-4 text-slate-900" aria-hidden="true" />,
      hint: "Use “Continue with GitHub” on the sign-in page.",
    },
  ];
  const activeMethod = methods.find((m) => m.key === normalized) ?? methods[0];
  return (
    <Card className={SECTION_CARD}>
      <CardHeader>
        <CardTitle>Authentication methods</CardTitle>
        <CardDescription>The sign-up method used for your account.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 p-3">
          <span className="flex size-9 items-center justify-center rounded-[10px] bg-slate-100" aria-hidden="true">
            {activeMethod.icon}
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold text-slate-900">{activeMethod.name}</div>
            <div className="text-xs text-slate-500">{activeMethod.hint}</div>
          </div>
          <DotPill tone="positive" label="Used for sign up" dot={false} />
        </div>
      </CardContent>
    </Card>
  );
}

interface ConnectedFormState {
  gitHubUrl: string;
  linkedInUrl: string;
  portfolioUrl: string;
}

function ConnectedAccounts({ profile }: { profile: UserResponse }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<ConnectedFormState>({
    gitHubUrl: profile.gitHubUrl ?? "",
    linkedInUrl: profile.linkedInUrl ?? "",
    portfolioUrl: profile.portfolioUrl ?? "",
  });
  const updateConnected = useUpdateConnectedAccountsMutation();

  const accounts: {
    key: keyof ConnectedFormState;
    name: string;
    placeholder: string;
    icon: React.ReactNode;
    value: string | null | undefined;
  }[] = [
    {
      key: "gitHubUrl",
      name: "GitHub",
      placeholder: "https://github.com/username",
      icon: <FaGithub className="size-4 text-slate-900" aria-hidden="true" />,
      value: profile.gitHubUrl,
    },
    {
      key: "linkedInUrl",
      name: "LinkedIn",
      placeholder: "https://linkedin.com/in/username",
      icon: <FaLinkedin className="size-4 text-[#0A66C2]" aria-hidden="true" />,
      value: profile.linkedInUrl,
    },
    {
      key: "portfolioUrl",
      name: "Coding & portfolio profile",
      placeholder: "https://your-portfolio.dev",
      icon: <Globe className="size-4 text-slate-700" aria-hidden="true" />,
      value: profile.portfolioUrl,
    },
  ];

  const handleOpenEdit = () => {
    setDraft({
      gitHubUrl: profile.gitHubUrl ?? "",
      linkedInUrl: profile.linkedInUrl ?? "",
      portfolioUrl: profile.portfolioUrl ?? "",
    });
    setEditing(true);
  };

  const handleSave = async () => {
    try {
      await updateConnected.mutateAsync({
        gitHubUrl: draft.gitHubUrl.trim() || null,
        linkedInUrl: draft.linkedInUrl.trim() || null,
        portfolioUrl: draft.portfolioUrl.trim() || null,
      });
      setEditing(false);
      toast.success("Connected accounts updated");
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to update connected accounts."));
    }
  };

  return (
    <Card className={SECTION_CARD}>
      <CardHeader>
        <CardTitle>Connected accounts</CardTitle>
        <CardDescription>External developer and career profiles linked to your account.</CardDescription>
        {!editing ? (
          <CardAction>
            <Button type="button" variant="outline" size="sm" className="rounded-lg" onClick={handleOpenEdit}>
              <Pencil className="size-3.5" />
              Edit
            </Button>
          </CardAction>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-2.5">
        {editing ? (
          <>
            {accounts.map((a) => (
              <div key={a.key} className="flex flex-col gap-1.5 rounded-xl border border-slate-200 p-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  {a.icon}
                  <span>{a.name}</span>
                </div>
                <Input
                  type="url"
                  className={CONTROL_SIZE}
                  placeholder={a.placeholder}
                  maxLength={300}
                  value={draft[a.key]}
                  onChange={(e) => setDraft((prev) => ({ ...prev, [a.key]: e.target.value }))}
                />
              </div>
            ))}
            <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
              <Button
                type="button"
                variant="outline"
                className="h-9 rounded-lg px-4 text-sm"
                disabled={updateConnected.isPending}
                onClick={() => setEditing(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                className="h-9 rounded-lg px-4 text-sm"
                disabled={updateConnected.isPending}
                onClick={() => void handleSave()}
              >
                {updateConnected.isPending ? <Loader2 className="size-4 animate-spin" /> : "Save"}
              </Button>
            </div>
          </>
        ) : (
          accounts.map((a) => (
            <div key={a.key} className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 p-3">
              <span className="flex size-9 items-center justify-center rounded-[10px] bg-slate-100" aria-hidden="true">
                {a.icon}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-slate-900">{a.name}</div>
                <div className="truncate text-xs text-slate-500">
                  {a.value ? a.value : "Not connected"}
                </div>
              </div>
              {a.value ? (
                <div className="flex items-center gap-1.5">
                  <DotPill tone="positive" label="Connected" dot={false} />
                  <a
                    href={a.value}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Open ${a.name}`}
                    className="inline-flex size-7 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                  >
                    <ExternalLink className="size-3.5" />
                  </a>
                </div>
              ) : (
                <DotPill tone="neutral" label="Not linked" dot={false} />
              )}
            </div>
          ))
        )}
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

export function SecuritySection({ portalMode = false }: { portalMode?: boolean } = {}) {
  const profile = useMyProfile();

  if (profile.isPending) {
    return <SettingsSectionSkeleton variant="security" />;
  }

  if (profile.isError || !profile.data) {
    return (
      <QueryErrorState
        what="your security settings"
        description={getErrorMessage(profile.error)}
        onRetry={() => void profile.refetch()}
        isRetrying={profile.isFetching}
      />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <PasswordCard />
      {portalMode ? (
        <AuthenticationMethods signUpProvider={profile.data.signUpProvider ?? "password"} />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <AuthenticationMethods signUpProvider={profile.data.signUpProvider ?? "password"} />
          <ConnectedAccounts profile={profile.data} />
        </div>
      )}
      <SignedInDevices />
    </div>
  );
}
