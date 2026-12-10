"use client";

import { useId, useState } from "react";
import { toast } from "sonner";
import { comingSoon } from "@/lib/coming-soon";
import { getErrorMessage } from "@/services/errors";
import { useMyProfile } from "@/features/account/data/queries";
import { useOnboardingProfile } from "@/features/onboarding/data/queries";
import {
  useMySkillPassport,
  useUpdatePassportSettingsMutation,
} from "@/features/skill-passport/data/queries";
import { Field, fieldAria } from "@/components/form/field";
import { Input } from "@/components/ui/input";
import type { UserResponse } from "@/services/types/auth-types";
import type { CompleteOnboardingPayload } from "@/features/onboarding/schemas/onboarding";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DotPill } from "@/components/shared/status-pill";
import { QueryErrorState } from "@/components/shared/query-error-state";
import { UnsavedChangesBar } from "@/components/form/unsaved-changes-bar";
import { getInitials } from "@/lib/initials";
import { CONTROL_SIZE, SECTION_CARD, SettingsSectionSkeleton } from "./settings-parts";

const HEADLINE_MAX = 80;
const EMAIL_HELP = "Changing your sign-in email is coming soon.";
const PHONE_HELP = "Phone verification is coming soon.";

interface ProfileForm {
  first: string;
  last: string;
  phone: string;
  city: string;
  headline: string;
}

function splitName(fullName: string | null | undefined): { first: string; last: string } {
  const parts = (fullName ?? "").trim().split(/\s+/).filter(Boolean);
  return { first: parts[0] ?? "", last: parts.slice(1).join(" ") };
}

function CampusCard({ onboarding }: { onboarding: CompleteOnboardingPayload | null | undefined }) {
  const isCampus = Boolean(onboarding?.universityId);
  const rows: [string, string | null | undefined][] = isCampus
    ? [
        ["University", onboarding?.universityName],
        ["Programme", onboarding?.course],
      ]
    : [
        ["Institution", onboarding?.institution],
        ["Course", onboarding?.course],
      ];

  return (
    <Card className={SECTION_CARD}>
      <CardHeader>
        <CardTitle>{isCampus ? "Campus" : "Education"}</CardTitle>
        <CardAction className="text-xs font-semibold text-muted-foreground">
          {isCampus ? "Managed by your institute" : "From your onboarding"}
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
      <dl className="m-0 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
        {rows.map(([label, value]) => (
          <div key={label} className="rounded-xl bg-slate-50 px-4 py-3">
            <dt className="text-xs font-semibold text-slate-500">{label}</dt>
            <dd className="m-0 mt-0.5 text-sm font-semibold text-slate-900">{value?.trim() || "Not set"}</dd>
          </div>
        ))}
      </dl>
      <div className="text-[13px] text-slate-600">
        {isCampus ? (
          <>
            Something wrong here?{" "}
            <Button variant="link" className="h-auto p-0 text-[13px] font-semibold" onClick={() => comingSoon("Contacting your institute admin")}>
              Contact your institute admin
            </Button>
          </>
        ) : (
          "Change these under Learning profile."
        )}
      </div>
      </CardContent>
    </Card>
  );
}

function ProfileForm({
  profile,
  headline,
  headlineAvailable,
}: {
  profile: UserResponse;
  headline: string;
  headlineAvailable: boolean;
}) {
  const ids = {
    first: useId(),
    last: useId(),
    email: useId(),
    phone: useId(),
    city: useId(),
    headline: useId(),
  };
  const name = splitName(profile.fullName);
  const [base, setBase] = useState<ProfileForm>({
    first: name.first,
    last: name.last,
    phone: profile.phone ?? "",
    city: "",
    headline,
  });
  const [form, setForm] = useState<ProfileForm>(base);
  const updatePassport = useUpdatePassportSettingsMutation();

  const dirty = (Object.keys(base) as (keyof ProfileForm)[]).some((k) => base[k] !== form[k]);
  const set = (key: keyof ProfileForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const save = async () => {
    const unsupported = form.first !== base.first || form.last !== base.last || form.phone !== base.phone || form.city !== base.city;
    const headlineChanged = form.headline.trim() !== base.headline.trim();

    if (headlineChanged) {
      try {
        await updatePassport.mutateAsync({ titleBadge: form.headline.trim() });
      } catch (error) {
        toast.error(getErrorMessage(error, "We couldn't save your headline."));
        return;
      }
    }

    if (unsupported) {
      // No endpoint updates a learner's own name, phone or city yet: put them back rather than
      // leave the page showing values that were never saved.
      setForm((f) => ({ ...f, first: base.first, last: base.last, phone: base.phone, city: base.city }));
      comingSoon(
        "Changing your name, phone or city",
        headlineChanged ? "Your headline was saved; the other changes were discarded." : "Your changes were discarded.",
      );
    } else if (headlineChanged) {
      toast.success("Profile saved");
    }

    if (headlineChanged) {
      const saved = { ...base, headline: form.headline.trim() };
      setBase(saved);
      setForm((f) => ({ ...f, headline: saved.headline }));
    }
  };

  const fullName = `${base.first} ${base.last}`.trim() || profile.userName;
  const headlineHelp = headlineAvailable
    ? `${form.headline.length} / ${HEADLINE_MAX}`
    : "Your Skill Passport isn't set up yet, so there's nowhere to show a headline.";

  return (
    <>
      <Card className={SECTION_CARD}>
        <CardContent className="flex flex-wrap items-center gap-5">
          <Avatar className="size-[84px]" aria-hidden="true">
            <AvatarFallback className="bg-primary text-2xl font-extrabold text-primary-foreground">
              {getInitials(fullName)}
            </AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <CardTitle>Profile picture</CardTitle>
            <CardDescription>
              Shown on your Skill Passport, leaderboards and to your instructors. JPG, PNG or WebP, up to 5 MB.
            </CardDescription>
            <Button variant="outline" size="lg" className="self-start" onClick={() => comingSoon("Profile photos")}>
              Upload new photo
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className={SECTION_CARD}>
        <CardHeader>
          <CardTitle>Basic details</CardTitle>
        </CardHeader>
        <CardContent>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4">
          <Field label="First name" htmlFor={ids.first}>
            <Input id={ids.first} className={CONTROL_SIZE} value={form.first} onChange={set("first")} autoComplete="given-name" />
          </Field>
          <Field label="Last name" htmlFor={ids.last}>
            <Input id={ids.last} className={CONTROL_SIZE} value={form.last} onChange={set("last")} autoComplete="family-name" />
          </Field>
          <Field label="Email" htmlFor={ids.email} description={EMAIL_HELP}>
            <Input
              id={ids.email}
              className={CONTROL_SIZE}
              value={profile.email ?? ""}
              readOnly
              {...fieldAria(ids.email, undefined, EMAIL_HELP)}
            />
          </Field>
          <Field
            label="Phone"
            htmlFor={ids.phone}
            labelAction={profile.phone ? <DotPill tone="warning" label="Not verified" /> : undefined}
            description={PHONE_HELP}
          >
            <Input
              id={ids.phone}
              type="tel"
              className={CONTROL_SIZE}
              value={form.phone}
              onChange={set("phone")}
              autoComplete="tel"
              {...fieldAria(ids.phone, undefined, PHONE_HELP)}
            />
          </Field>
          <Field label="City" htmlFor={ids.city}>
            <Input id={ids.city} className={CONTROL_SIZE} value={form.city} onChange={set("city")} autoComplete="address-level2" />
          </Field>
          <Field
            label={
              <>
                Headline <span className="font-normal text-muted-foreground">(on your Skill Passport)</span>
              </>
            }
            htmlFor={ids.headline}
            description={headlineHelp}
          >
            <Input
              id={ids.headline}
              className={CONTROL_SIZE}
              value={form.headline}
              onChange={set("headline")}
              maxLength={HEADLINE_MAX}
              disabled={!headlineAvailable}
              {...fieldAria(ids.headline, undefined, headlineHelp)}
            />
          </Field>
        </div>
        </CardContent>
      </Card>

      {dirty && (
        <UnsavedChangesBar
          onDiscard={() => setForm(base)}
          onSave={save}
          saving={updatePassport.isPending}
        />
      )}
    </>
  );
}

export function ProfileSection() {
  const profile = useMyProfile();
  const passport = useMySkillPassport();
  const onboarding = useOnboardingProfile();

  if (profile.isPending || passport.isPending) return <SettingsSectionSkeleton />;
  if (profile.isError || !profile.data) {
    return <QueryErrorState what="your profile" onRetry={() => profile.refetch()} isRetrying={profile.isFetching} />;
  }

  // A learner without a passport gets a 404 here; that just means "no headline yet", not a page error.
  const headlineAvailable = !passport.isError && Boolean(passport.data);

  return (
    <div className="flex flex-col gap-5">
      <ProfileForm
        key={`${profile.data.id}:${passport.data?.titleBadge ?? ""}`}
        profile={profile.data}
        headline={passport.data?.titleBadge ?? ""}
        headlineAvailable={headlineAvailable}
      />
      <CampusCard onboarding={onboarding.data} />
    </div>
  );
}
