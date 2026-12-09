"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { Copy, Download, ExternalLink, Link2, Lock, Share2 } from "lucide-react";
import { toast } from "sonner";
import { PUBLIC_PASSPORT_BASE_PATH } from "@/lib/routes";

interface SharePassportCardProps {
  shareUrl: string;
  publicHandle: string;
  fullName: string;
  isPublic: boolean;
}

const subscribeNoop = () => () => {};

export function SharePassportCard({
  shareUrl,
  publicHandle,
  fullName,
  isPublic,
}: SharePassportCardProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const origin = useSyncExternalStore(
    subscribeNoop,
    () => window.location.origin,
    () => "",
  );

  const relativePath = publicHandle
    ? `${PUBLIC_PASSPORT_BASE_PATH}/${encodeURIComponent(publicHandle)}`
    : "";

  const resolvedShareUrl = useMemo(() => {
    if (origin && relativePath) {
      return `${origin}${relativePath}`;
    }
    return shareUrl;
  }, [origin, relativePath, shareUrl]);

  const displayUrl = resolvedShareUrl.replace(/^https?:\/\//, "");

  useEffect(() => {
    if (!resolvedShareUrl) return;
    let active = true;

    QRCode.toDataURL(resolvedShareUrl, {
      width: 240,
      margin: 1,
      errorCorrectionLevel: "M",
      color: {
        dark: "#0D1538",
        light: "#FFFFFF",
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl("");
      });

    return () => {
      active = false;
    };
  }, [resolvedShareUrl]);

  const handleCopyLink = async () => {
    if (!resolvedShareUrl) return;
    try {
      await navigator.clipboard.writeText(resolvedShareUrl);
      toast.success(
        isPublic
          ? "Skill Passport link copied to clipboard!"
          : "Link copied! Remember to enable Public Passport in Edit so visitors can view it.",
      );
    } catch {
      toast.info(`Passport Link: ${resolvedShareUrl}`);
    }
  };

  const handleShare = async () => {
    if (!resolvedShareUrl) return;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${fullName} — Skill Passport™`,
          text: `Check out ${fullName}'s verified Skill Passport on Techlearns`,
          url: resolvedShareUrl,
        });
        return;
      } catch (err) {
        // Ignore user cancel; fallback to copy only if Web Share failed unexpectedly
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
      }
    }
    await handleCopyLink();
  };

  const handleDownloadQr = async () => {
    if (!resolvedShareUrl) return;
    try {
      const highResUrl = await QRCode.toDataURL(resolvedShareUrl, {
        width: 512,
        margin: 2,
        errorCorrectionLevel: "H",
        color: {
          dark: "#0D1538",
          light: "#FFFFFF",
        },
      });
      const link = document.createElement("a");
      link.href = highResUrl;
      link.download = `skill-passport-${publicHandle || "qr"}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("QR code downloaded as PNG!");
    } catch {
      toast.error("Failed to generate downloadable QR code.");
    }
  };

  return (
    <section
      aria-label="Share My Skill Passport"
      className="flex h-full min-w-0 flex-col justify-between rounded-2xl border border-[#198541] bg-[#EDF9F2] p-5 sm:p-6 dark:border-course-green-border dark:bg-status-success-soft"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-course-green-btn text-white shadow-2xs">
            <Share2 className="size-4.5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[#15142E] dark:text-foreground">
              Share My Skill Passport™
            </h2>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Let others view your verified skills, projects and achievements.
            </p>
          </div>
        </div>

        {!isPublic && (
          <span
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800"
            title="Enable Public Passport in Edit settings to allow external viewers"
          >
            <Lock className="size-3" />
            Private
          </span>
        )}
      </div>

      {/* Body: Live Scannable QR Code + Action Stack */}
      <div className="mt-5 flex flex-col items-center gap-4 sm:flex-row sm:items-stretch sm:gap-5">
        {/* QR Code Box */}
        <div className="flex w-[144px] shrink-0 flex-col items-center justify-center rounded-xl border border-course-green-border bg-card p-3 shadow-2xs">
          <div className="relative flex size-[104px] items-center justify-center">
            {qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrDataUrl}
                alt={`QR Code for ${fullName}'s Skill Passport`}
                width={104}
                height={104}
                className="size-[104px] rounded-sm object-contain"
              />
            ) : (
              <div className="size-[104px] animate-pulse rounded bg-muted" />
            )}
          </div>
          <span className="mt-1.5 text-xs font-bold text-course-green-btn">
            Scan QR Code
          </span>
        </div>

        {/* Action Buttons + Live Public URL Bar */}
        <div className="flex w-full min-w-0 flex-1 flex-col justify-between gap-2.5">
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 text-xs font-semibold text-foreground shadow-2xs transition-colors hover:bg-muted/60 cursor-pointer"
          >
            <Link2 className="size-3.5 text-muted-foreground" />
            <span>Copy Link</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 text-xs font-semibold text-foreground shadow-2xs transition-colors hover:bg-muted/60 cursor-pointer"
          >
            <Share2 className="size-3.5 text-muted-foreground" />
            <span>Share</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadQr}
            className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 text-xs font-semibold text-foreground shadow-2xs transition-colors hover:bg-muted/60 cursor-pointer"
          >
            <Download className="size-3.5 text-muted-foreground" />
            <span>Download QR</span>
          </button>

          <div className="flex h-9 w-full items-center justify-between gap-1.5 rounded-lg border border-course-green-border bg-card px-3 text-xs text-muted-foreground shadow-2xs">
            <span className="truncate font-medium select-all" title={resolvedShareUrl}>
              {displayUrl}
            </span>
            <div className="flex shrink-0 items-center gap-0.5">
              <button
                type="button"
                onClick={handleCopyLink}
                aria-label="Copy passport URL"
                title="Copy URL"
                className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
              >
                <Copy className="size-3.5" />
              </button>
              {relativePath && (
                <Link
                  href={relativePath}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Open public Skill Passport page"
                  title="Open public page in new tab"
                  className="rounded p-1 text-course-green-btn transition-colors hover:bg-status-success-soft hover:text-course-green-btn-hover"
                >
                  <ExternalLink className="size-3.5" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
