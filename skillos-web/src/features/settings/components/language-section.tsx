"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { comingSoon } from "@/lib/coming-soon";
import { getErrorMessage } from "@/services/errors";
import {
  useLanguageOptions,
  useMyProfile,
  useUpdateMyLanguageMutation,
} from "@/features/account/data/queries";
import { ChoiceChips } from "@/components/form/choice-chips";
import { QueryErrorState } from "@/components/shared/query-error-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SECTION_CARD, SettingsSectionSkeleton } from "./settings-parts";

export function LanguageSection() {
  const { data: profile, isPending, isError, error, refetch } = useMyProfile();
  const {
    data: languageOptions = [],
    isPending: isLanguagesPending,
    isError: isLanguagesError,
    error: languagesError,
    refetch: refetchLanguages,
  } = useLanguageOptions();
  const updateLanguage = useUpdateMyLanguageMutation();
  const [selectedOverride, setSelectedOverride] = useState<string | null>(null);

  if (isPending || isLanguagesPending) {
    return <SettingsSectionSkeleton variant="language" />;
  }

  if (isError || isLanguagesError) {
    return (
      <QueryErrorState
        what="your language settings"
        description={getErrorMessage(isError ? error : languagesError)}
        onRetry={() => {
          if (isError) void refetch();
          if (isLanguagesError) void refetchLanguages();
        }}
      />
    );
  }

  const savedLanguage = profile?.languageCode ?? languageOptions[0]?.code ?? "";
  const currentLanguage = selectedOverride ?? savedLanguage;
  const isDirty = Boolean(currentLanguage) && currentLanguage !== savedLanguage;

  const handleSave = async () => {
    if (!currentLanguage) return;
    try {
      await updateLanguage.mutateAsync({ languageCode: currentLanguage });
      setSelectedOverride(null);
      toast.success("Language preference saved");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <Card className={SECTION_CARD}>
        <CardHeader>
          <CardTitle id="settings-language-title">Language</CardTitle>
          <CardDescription>
            Used for localized API responses, messages, and emails.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <ChoiceChips
            labelledBy="settings-language-title"
            options={languageOptions.map((opt) => ({ value: opt.code, label: opt.label }))}
            value={currentLanguage}
            onChange={(value) => {
              const option = languageOptions.find((o) => o.code === value);
              if (option && !option.available) {
                comingSoon(`SkillOS in ${option.label}`);
                return;
              }
              setSelectedOverride(value === savedLanguage ? null : value);
            }}
          />
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <Button
              type="button"
              variant="outline"
              className="h-10 rounded-lg px-5 text-sm"
              disabled={!isDirty || updateLanguage.isPending}
              onClick={() => setSelectedOverride(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              className="h-10 rounded-lg px-5 text-sm"
              disabled={!isDirty || updateLanguage.isPending}
              onClick={handleSave}
            >
              {updateLanguage.isPending ? <Loader2 className="size-4 animate-spin" /> : "Save changes"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className={SECTION_CARD}>
        <CardHeader>
          <CardTitle>Delete account</CardTitle>
          <CardDescription>
            Your account is linked to your institute, so deletion is handled by your institute admin. Your grades stay
            with your institute&apos;s records.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            variant="destructive"
            className="h-10 rounded-lg px-5 text-sm"
            onClick={() => comingSoon("Account deletion requests")}
          >
            Request deletion
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
