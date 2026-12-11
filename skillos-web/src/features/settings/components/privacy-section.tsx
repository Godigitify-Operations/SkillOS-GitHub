"use client";

import Link from "next/link";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { ApiError, getErrorMessage } from "@/services/errors";
import { STUDENT_SKILL_PASSPORT_PATH } from "@/lib/routes";
import {
  useMySkillPassport,
  useUpdatePassportSettingsMutation,
} from "@/features/skill-passport/data/queries";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { QueryErrorState } from "@/components/shared/query-error-state";
import { DotPill } from "@/components/shared/status-pill";
import { CONTROL_SIZE, SECTION_CARD, SettingsSectionSkeleton } from "./settings-parts";

const NOT_YET: { label: string; hint: string }[] = [
  { label: "Show me on leaderboards", hint: "Your name and photo appear in course and contest rankings." },
  { label: "Show my university on my passport", hint: "Recruiters see where you study." },
  { label: "Let recruiters contact me", hint: "Verified employers can send you messages through SkillOS." },
];

function SettingRow({
  label,
  hint,
  control,
}: {
  label: string;
  hint: string;
  control: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-4 border-b border-[#EEF0F5] py-3.5 last:border-b-0">
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold text-slate-900">{label}</div>
        <div className="text-xs leading-[18px] text-slate-500">{hint}</div>
      </div>
      {control}
    </div>
  );
}

export function PrivacySection() {
  const passport = useMySkillPassport();
  const update = useUpdatePassportSettingsMutation();

  if (passport.isPending) return <SettingsSectionSkeleton variant="privacy" />;

  const isNotFound = passport.isError && passport.error instanceof ApiError && passport.error.status === 404;

  if (passport.isError && !isNotFound) {
    return (
      <QueryErrorState
        what="your Skill Passport privacy settings"
        description={getErrorMessage(passport.error)}
        onRetry={() => void passport.refetch()}
        isRetrying={passport.isFetching}
      />
    );
  }

  if (isNotFound || !passport.data) {
    return (
      <Card className={SECTION_CARD}>
        <CardHeader>
          <CardTitle>Skill Passport &amp; privacy</CardTitle>
          <CardDescription>
            Your Skill Passport isn&apos;t set up yet. Once it is, you can choose who sees it here.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" size="lg" nativeButton={false} render={<Link href={STUDENT_SKILL_PASSPORT_PATH} />}>
            Go to Skill Passport
          </Button>
        </CardContent>
      </Card>
    );
  }

  const data = passport.data;
  const shareUrl = data.shareUrl;

  const togglePublic = (isPublic: boolean) => {
    update.mutate(
      { isPublic },
      {
        onSuccess: () => toast.success(isPublic ? "Your Skill Passport is public" : "Your Skill Passport is private"),
        onError: (error) => toast.error(getErrorMessage(error, "We couldn't update your passport.")),
      },
    );
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy the link. Select it and copy it yourself.");
    }
  };

  return (
    <Card className={SECTION_CARD}>
      <CardHeader>
        <CardTitle>Skill Passport &amp; privacy</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
      <div className="flex flex-col">
        <SettingRow
          label="Public Skill Passport"
          hint="Anyone with your link can see your verified skills, projects and badges."
          control={
            <Switch
              checked={data.isPublic}
              disabled={update.isPending}
              onCheckedChange={(checked) => togglePublic(checked)}
              aria-label="Public Skill Passport"
              className="data-checked:bg-portal-theme-blue"
            />
          }
        />
        {NOT_YET.map((row) => (
          <SettingRow key={row.label} label={row.label} hint={row.hint} control={<DotPill tone="neutral" label="Soon" dot={false} />} />
        ))}
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="text-xs font-semibold text-slate-700" aria-hidden="true">Public link</div>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            readOnly
            value={shareUrl}
            aria-label="Public link"
            className={`${CONTROL_SIZE} min-w-0 flex-1 font-mono`}
            onFocus={(e) => e.currentTarget.select()}
          />
          <Button variant="outline" size="lg" onClick={copy}>
            Copy link
          </Button>
        </div>
        {!data.isPublic && (
          <div className="text-xs text-slate-500">Your passport is private, so this link shows nothing until you make it public.</div>
        )}
      </div>
      </CardContent>
    </Card>
  );
}
