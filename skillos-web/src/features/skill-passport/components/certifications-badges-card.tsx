"use client";

import { useState } from "react";
import Link from "next/link";
import { Award, Cloud, Code2, Layers, Plus, ShieldCheck, Trophy } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { COURSES_PATH } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { SkillPassportCertificationDto } from "@/services/types/skill-passport-types";

interface CertificationsBadgesCardProps {
  certifications: SkillPassportCertificationDto[];
  searchQuery?: string;
}

function safeExternalUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

const THEME_STYLES: Record<string, { card: string; iconBg: string; iconText: string }> = {
  amber: {
    card: "bg-status-warning-soft border-amber-200",
    iconBg: "bg-amber-200/70",
    iconText: "text-amber-700",
  },
  purple: {
    card: "bg-tint-lavender/60 border-violet-200",
    iconBg: "bg-violet-200",
    iconText: "text-violet-700",
  },
  blue: {
    card: "bg-brand-soft/60 border-brand-soft-20",
    iconBg: "bg-blue-200",
    iconText: "text-blue-700",
  },
  green: {
    card: "bg-status-success-soft border-course-green-border",
    iconBg: "bg-status-success",
    iconText: "text-white",
  },
};

function BadgeGlyph({ badgeKey, className }: { badgeKey: string; className?: string }) {
  switch (badgeKey.toLowerCase()) {
    case "trophy":
      return <Trophy className={className} />;
    case "code":
      return <Code2 className={className} />;
    case "layers":
      return <Layers className={className} />;
    case "cloud":
      return <Cloud className={className} />;
    default:
      return <ShieldCheck className={className} />;
  }
}

export function CertificationsBadgesCard({
  certifications,
  searchQuery = "",
}: CertificationsBadgesCardProps) {
  const [viewAllOpen, setViewAllOpen] = useState(false);
  const [selectedCert, setSelectedCert] = useState<SkillPassportCertificationDto | null>(null);

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filteredCerts = normalizedSearch
    ? certifications.filter(
        (cert) =>
          cert.title.toLowerCase().includes(normalizedSearch) ||
          cert.issuer.toLowerCase().includes(normalizedSearch) ||
          (cert.category ?? "").toLowerCase().includes(normalizedSearch) ||
          (cert.type ?? "").toLowerCase().includes(normalizedSearch),
      )
    : certifications;

  const visibleCerts = filteredCerts.slice(0, 7);
  const safeSelectedCredentialUrl = safeExternalUrl(selectedCert?.credentialUrl);

  return (
    <>
      <section
        aria-label="Certifications and Badges"
        className="border border-[#D9D9D9] bg-white/90 p-5 sm:p-6 dark:border-border dark:bg-card"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-status-warning-soft text-amber-600">
              <Award className="size-4.5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#15142E] dark:text-foreground">
                Certifications &amp; Badges
              </h2>
              <p className="text-xs text-ink-secondary">
                Earned automatically as you complete courses, labs, and contests.
              </p>
            </div>
          </div>

          {certifications.length > 0 && (
            <button
              type="button"
              onClick={() => setViewAllOpen(true)}
              className="shrink-0 text-xs font-semibold text-brand-deep transition-colors hover:text-portal-theme-blue hover:underline cursor-pointer"
            >
              View All →
            </button>
          )}
        </div>

        {/* Earned Badge Strip or Clean Empty State */}
        {visibleCerts.length > 0 ? (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {visibleCerts.map((cert) => {
              const theme = THEME_STYLES[cert.colorTheme] ?? THEME_STYLES.blue;
              return (
                <button
                  key={cert.id}
                  type="button"
                  onClick={() => setSelectedCert(cert)}
                  className={cn(
                    "flex flex-col items-center justify-center rounded-xl border px-3 py-4 text-center transition-all hover:-translate-y-0.5 hover:shadow-sm cursor-pointer",
                    theme.card
                  )}
                >
                  <div
                    className={cn(
                      "mb-2.5 flex size-9 items-center justify-center rounded-lg",
                      theme.iconBg,
                      theme.iconText
                    )}
                  >
                    <BadgeGlyph badgeKey={cert.badgeKey} className="size-4.5" />
                  </div>
                  <span className="line-clamp-2 text-xs font-bold leading-snug text-brand-deep">
                    {cert.title}
                  </span>
                </button>
              );
            })}

            <Link
              href={COURSES_PATH}
              className="flex flex-col items-center justify-center rounded-xl border border-dashed border-brand-soft-50 bg-brand-soft/60 px-3 py-4 text-center transition-colors hover:bg-brand-soft"
            >
              <div className="mb-2.5 flex size-9 items-center justify-center rounded-full bg-portal-theme-blue text-white shadow-2xs">
                <Plus className="size-4.5" />
              </div>
              <span className="text-xs font-bold leading-snug text-portal-theme-blue">
                Earn Certificate
              </span>
            </Link>
          </div>
        ) : certifications.length > 0 && normalizedSearch ? (
          <div className="mt-5 rounded-xl border border-dashed border-border bg-muted/40 p-5 text-center text-xs text-muted-foreground">
            No certifications or badges match &quot;{searchQuery.trim()}&quot;.
          </div>
        ) : (
          <div className="mt-5 flex flex-col items-center justify-between gap-4 rounded-xl border border-dashed border-border bg-muted/40 p-5 sm:flex-row">
            <div>
              <p className="text-sm font-semibold text-brand-deep">
                No certifications or badges earned yet
              </p>
              <p className="mt-0.5 text-xs text-ink-secondary">
                Verified badges and certificates appear here automatically when you complete courses, labs, or contests.
              </p>
            </div>
            <Link
              href={COURSES_PATH}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-portal-theme-blue px-4 text-xs font-semibold text-white transition-colors hover:bg-portal-theme-blue-hover"
            >
              <span>Earn Certificate</span>
            </Link>
          </div>
        )}
      </section>

      {/* View All Certifications Dialog */}
      <Dialog open={viewAllOpen} onOpenChange={setViewAllOpen}>
        <DialogContent className="w-[calc(100%-2rem)] sm:max-w-[640px] rounded-3xl p-6 sm:p-7">
          <DialogHeader>
            <DialogTitle>All Earned Certifications &amp; Badges</DialogTitle>
            <DialogDescription>
              Verified credentials earned across SkillOS courses, labs, and coding contests.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 max-h-[60vh] overflow-y-auto pr-1">
            {certifications.map((cert) => {
              const theme = THEME_STYLES[cert.colorTheme] ?? THEME_STYLES.blue;
              return (
                <div
                  key={cert.id}
                  className={cn(
                    "flex items-center gap-3 rounded-xl border p-3.5",
                    theme.card
                  )}
                >
                  <div
                    className={cn(
                      "flex size-10 shrink-0 items-center justify-center rounded-lg",
                      theme.iconBg,
                      theme.iconText
                    )}
                  >
                    <BadgeGlyph badgeKey={cert.badgeKey} className="size-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-brand-deep">
                      {cert.title}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">{cert.issuer}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Earned {new Date(cert.earnedAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                        timeZone: "UTC",
                      })}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>

      {/* Single Certificate Preview Dialog */}
      <Dialog open={Boolean(selectedCert)} onOpenChange={(open) => !open && setSelectedCert(null)}>
        <DialogContent className="w-[calc(100%-2rem)] sm:max-w-[480px] rounded-3xl p-6 sm:p-7">
          {selectedCert && (
            <>
              <DialogHeader>
                <DialogTitle>{selectedCert.title}</DialogTitle>
                <DialogDescription>
                  Issued by {selectedCert.issuer}
                  {selectedCert.type ? ` • ${selectedCert.type}` : ""}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 pt-1 text-xs text-muted-foreground">
                {selectedCert.description && (
                  <p className="rounded-lg bg-muted/50 p-3 text-muted-foreground leading-relaxed">
                    {selectedCert.description}
                  </p>
                )}
                <div className="flex items-center justify-between rounded-lg bg-muted/50 p-3">
                  <span className="font-medium">Verification Status</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-status-success">
                    <ShieldCheck className="size-4" />
                    {selectedCert.isVerified ? "Verified Credential" : "Earned"}
                  </span>
                </div>
                {selectedCert.credentialId && (
                  <div className="flex items-center justify-between rounded-lg bg-muted/50 p-3">
                    <span className="font-medium">Credential ID</span>
                    <span className="font-mono font-semibold text-foreground">
                      {selectedCert.credentialId}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between rounded-lg bg-muted/50 p-3">
                  <span className="font-medium">Issued Date</span>
                  <span className="font-semibold text-foreground">
                    {new Date(selectedCert.earnedAt).toLocaleDateString("en-US", {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                      timeZone: "UTC",
                    })}
                  </span>
                </div>
                {safeSelectedCredentialUrl && (
                  <a
                    href={safeSelectedCredentialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block rounded-lg border border-border p-3 text-center font-semibold text-portal-theme-blue hover:bg-muted/50"
                  >
                    View Credential Link ↗
                  </a>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
