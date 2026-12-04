"use client";

import { useState, useSyncExternalStore } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Award, BarChart3, BadgeCheck, ClipboardCheck, Pencil, Trophy } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { applyApiFieldErrors } from "@/components/form/api-field-errors";
import { PUBLIC_PASSPORT_BASE_PATH } from "@/lib/routes";
import { ErrorCode, isApiError } from "@/services/errors";
import type {
  SkillPassportStatsDto,
  UpdatePassportSettingsRequest,
} from "@/services/types/skill-passport-types";
import {
  passportSettingsSchema,
  type PassportSettingsFormValues,
} from "../schemas/passport-settings";

const subscribeNoop = () => () => {};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (parts[0]?.slice(0, 2) || "US").toUpperCase();
}

interface PassportProfileBannerProps {
  fullName: string;
  educationSummary: string;
  titleBadge: string;
  publicHandle: string;
  shareUrl?: string;
  isPublic: boolean;
  isVerified: boolean;
  stats: SkillPassportStatsDto;
  onUpdateSettings?: (payload: UpdatePassportSettingsRequest) => Promise<void>;
  isUpdating?: boolean;
  readOnly?: boolean;
}

export function PassportProfileBanner({
  fullName,
  educationSummary,
  titleBadge,
  publicHandle,
  shareUrl,
  isPublic,
  isVerified,
  stats,
  onUpdateSettings,
  isUpdating = false,
  readOnly = false,
}: PassportProfileBannerProps) {
  const [editOpen, setEditOpen] = useState(false);

  const form = useForm<PassportSettingsFormValues>({
    resolver: zodResolver(passportSettingsSchema),
    mode: "onTouched",
    defaultValues: {
      titleBadge,
      publicHandle,
      isPublic,
    },
  });

  const watchedHandle = useWatch({ control: form.control, name: "publicHandle" });
  const watchedIsPublic = useWatch({ control: form.control, name: "isPublic" });
  const { errors } = form.formState;

  const formattedPoints = stats.totalPoints.toLocaleString("en-US");
  const educationParts = educationSummary
    .split("\u2022")
    .map((part) => part.trim())
    .filter(Boolean);
  const programmeLine = educationParts[0] ?? educationSummary;
  const instituteLine = educationParts.slice(1).join(" \u2022 ");

  const handleOpenEdit = () => {
    form.reset({
      titleBadge,
      publicHandle,
      isPublic,
    });
    setEditOpen(true);
  };

  const handleSave = form.handleSubmit(async (values) => {
    if (!onUpdateSettings) return;
    try {
      await onUpdateSettings({
        titleBadge: values.titleBadge,
        publicHandle: values.publicHandle,
        isPublic: values.isPublic,
      });
      setEditOpen(false);
    } catch (err) {
      if (isApiError(err) && err.code === ErrorCode.PassportHandleAlreadyExists) {
        form.setError("publicHandle", { message: err.message });
      } else {
        applyApiFieldErrors(err, form.setError, ["publicHandle", "titleBadge"]);
      }
    }
  });

  const hostOrigin = useSyncExternalStore(
    subscribeNoop,
    () => window.location.host,
    () => "",
  );

  const handleBaseOrigin = hostOrigin
    ? `${hostOrigin}${PUBLIC_PASSPORT_BASE_PATH}/`
    : shareUrl
      ? shareUrl.replace(/^https?:\/\//, "").replace(/[^/]+$/, "")
      : `${PUBLIC_PASSPORT_BASE_PATH}/`;

  return (
    <>
      <section
        aria-label="Learner Passport Summary"
        className="relative flex h-full min-w-0 flex-col justify-between rounded-2xl bg-gradient-to-br from-portal-theme-blue via-brand to-brand-hover p-5 sm:p-6 text-white shadow-md"
      >
        {/* Edit Handle / Visibility Trigger */}
        {!readOnly && onUpdateSettings && (
          <button
            type="button"
            onClick={handleOpenEdit}
            aria-label="Edit passport settings"
            title="Edit passport headline & sharing settings"
            className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-white/20 cursor-pointer"
          >
            <Pencil className="size-3" />
            <span>Edit</span>
          </button>
        )}

        {/* Top Row: Avatar + Identity */}
        <div className="flex flex-col items-start gap-4 pr-14 sm:flex-row sm:items-center sm:gap-5">
          <div className="relative shrink-0">
            <div className="flex size-24 sm:size-[104px] items-center justify-center rounded-full bg-brand-soft-50/35 p-2">
              <div
                aria-hidden="true"
                className="flex size-full items-center justify-center rounded-full bg-brand-soft text-2xl sm:text-3xl font-bold tracking-tight text-brand-deep select-none"
              >
                {getInitials(fullName)}
              </div>
            </div>

            {isVerified && (
              <span
                className="absolute bottom-1 right-1 flex size-6 items-center justify-center rounded-full border-2 border-white bg-emerald-500 text-white shadow-xs"
                title="Verified SkillOS Learner"
              >
                <svg className="size-3.5" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path
                    d="M3.5 8.5L6.5 11.5L12.5 5.5"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-xl font-bold tracking-tight text-white sm:text-2xl">
                {fullName}
              </h1>
              {isVerified && (
                <BadgeCheck className="size-5 shrink-0 fill-white text-brand" aria-label="Verified" />
              )}
            </div>

            <div className="space-y-0.5">
              <p className="text-xs font-medium leading-snug text-white/90 sm:text-sm">
                {programmeLine}
              </p>
              {instituteLine && (
                <p className="text-xs font-normal leading-snug text-white/80">
                  {instituteLine}
                </p>
              )}
            </div>

            <div className="pt-1">
              <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-white px-3.5 py-1 text-xs font-semibold text-brand shadow-xs">
                <Trophy className="size-3.5 shrink-0 text-indigo-600" />
                <span className="truncate">{titleBadge}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Bottom System-Calculated Stats Bar */}
        <div className="mt-6 grid grid-cols-2 gap-y-4 border-t border-white/15 pt-4 sm:grid-cols-4 sm:gap-0">
          <div className="flex flex-col items-center justify-center px-2 text-center sm:border-r sm:border-white/20">
            <div className="mb-1.5 flex size-8 items-center justify-center rounded-full bg-white/15 text-brand-soft">
              <ClipboardCheck className="size-4" />
            </div>
            <span className="text-lg font-bold leading-tight">{stats.contestsCount}</span>
            <span className="mt-0.5 text-xs font-medium text-white/80">Contests</span>
          </div>

          <div className="flex flex-col items-center justify-center px-2 text-center sm:border-r sm:border-white/20">
            <div className="mb-1.5 flex size-8 items-center justify-center rounded-full bg-amber-100 text-amber-600">
              <Award className="size-4" />
            </div>
            <span className="text-lg font-bold leading-tight">{stats.awardsCount}</span>
            <span className="mt-0.5 text-xs font-medium text-white/80">Awards</span>
          </div>

          <div className="flex flex-col items-center justify-center px-2 text-center sm:border-r sm:border-white/20">
            <div className="mb-1.5 flex size-8 items-center justify-center rounded-full bg-violet-100 text-violet-600">
              <Trophy className="size-4" />
            </div>
            <span className="text-lg font-bold leading-tight">
              {stats.instituteRank ?? "--"}
            </span>
            <span className="mt-0.5 text-xs font-medium text-white/80">Institute Rank</span>
          </div>

          <div className="flex flex-col items-center justify-center px-2 text-center">
            <div className="mb-1.5 flex size-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <BarChart3 className="size-4" />
            </div>
            <span className="text-lg font-bold leading-tight">{formattedPoints}</span>
            <span className="mt-0.5 text-xs font-medium text-white/80">Total Points</span>
          </div>
        </div>
      </section>

      {/* Edit Passport Settings Dialog (Headline, Handle & Visibility only) */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="w-[calc(100%-2rem)] sm:max-w-[540px] rounded-3xl p-7 sm:p-8 gap-5">
          <DialogHeader className="space-y-1.5 pr-8">
            <DialogTitle className="text-xl font-bold tracking-tight text-brand-deep">
              Passport Sharing Settings
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Customize your Skill Passport headline, public URL handle, and privacy visibility.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-5" noValidate>
            <div className="space-y-2">
              <label htmlFor="passport-title-badge" className="block text-xs font-bold text-foreground">
                Headline Badge
              </label>
              <Input
                id="passport-title-badge"
                maxLength={120}
                disabled={isUpdating}
                aria-invalid={Boolean(errors.titleBadge)}
                className="h-11 rounded-xl border-input px-3.5 text-base sm:text-sm text-foreground focus-visible:border-portal-theme-blue focus-visible:ring-portal-theme-blue/15"
                {...form.register("titleBadge")}
              />
              {errors.titleBadge?.message && (
                <p className="text-xs text-destructive">{errors.titleBadge.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <label htmlFor="passport-public-handle" className="block text-xs font-bold text-foreground">
                Public Handle{" "}
                <span className="font-normal text-muted-foreground">
                  (lowercase letters, numbers, hyphens)
                </span>
              </label>
              <Input
                id="passport-public-handle"
                maxLength={80}
                disabled={isUpdating}
                aria-invalid={Boolean(errors.publicHandle)}
                className="h-11 rounded-xl border-input px-3.5 text-base sm:text-sm text-foreground focus-visible:border-portal-theme-blue focus-visible:ring-portal-theme-blue/15"
                {...form.register("publicHandle", {
                  onChange: (e) => {
                    const input = e.target as HTMLInputElement;
                    const raw = input.value;
                    const cursor = input.selectionStart ?? raw.length;
                    const sanitizedBeforeCursor = raw
                      .slice(0, cursor)
                      .toLowerCase()
                      .replace(/[^a-z0-9-]/g, "");
                    const sanitized = raw.toLowerCase().replace(/[^a-z0-9-]/g, "");
                    if (sanitized !== raw) {
                      form.setValue("publicHandle", sanitized, { shouldValidate: true });
                      requestAnimationFrame(() => {
                        input.setSelectionRange(
                          sanitizedBeforeCursor.length,
                          sanitizedBeforeCursor.length,
                        );
                      });
                    }
                  },
                })}
              />
              {errors.publicHandle?.message && (
                <p className="text-xs text-destructive">{errors.publicHandle.message}</p>
              )}
              <p className="text-xs text-muted-foreground">
                Public link:{" "}
                <span className="font-medium text-foreground">
                  {handleBaseOrigin}
                  {watchedHandle || "your-handle"}
                </span>
              </p>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-muted/50 px-4 py-3.5">
              <div>
                <label htmlFor="passport-is-public" className="block text-sm font-semibold text-foreground cursor-pointer">
                  Public Passport
                </label>
                <p className="text-xs text-muted-foreground">Allow anyone with your link or QR to view</p>
              </div>
              <Switch
                id="passport-is-public"
                checked={watchedIsPublic}
                disabled={isUpdating}
                onCheckedChange={(checked) =>
                  form.setValue("isPublic", checked, { shouldDirty: true })
                }
              />
            </div>

            <DialogFooter className="pt-2 gap-3">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setEditOpen(false)}
                className="px-5 text-sm font-semibold text-portal-theme-blue hover:text-portal-theme-blue-hover"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isUpdating}
                className="h-10 rounded-full bg-portal-theme-blue px-7 text-sm font-semibold hover:bg-portal-theme-blue-hover"
              >
                {isUpdating ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
