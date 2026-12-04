"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Lock,
  ShieldCheck,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { AUTH_ACTIVATE_API_PATH, SIGN_IN_PATH, DASHBOARD_PATH } from "@/lib/routes";
import { getErrorMessage } from "@/services/errors";

import type { ValidateInvitationResponseDto } from "@/services/institute-students-api";

const ACTIVATION_FAILED_MESSAGE =
  "Failed to activate account. The invitation link may have expired.";

interface Props {
  token: string;
  invitationData: ValidateInvitationResponseDto;
}

function getUniversityBadgeText(name: string): string {
  if (!name) return "INSTITUTE";
  if (name.length <= 14) return name.toUpperCase();
  const acronym = name
    .split(/[\s,.-]+/)
    .filter((w) => w.length > 0 && !["of", "and", "&", "in", "the", "for"].includes(w.toLowerCase()))
    .map((w) => w[0].toUpperCase())
    .join("");
  return acronym.length >= 2 && acronym.length <= 8 ? acronym : name.slice(0, 12).toUpperCase() + "…";
}

export function ActivateAccountCard({ token, invitationData }: Props) {
  const [firstName, setFirstName] = useState(() => {
    if (invitationData.fullName) {
      return invitationData.fullName.split(" ")[0] || "";
    }
    const emailPrefix = invitationData.email.split("@")[0] || "";
    const cleanPrefix = emailPrefix.split(/[._0-9]/)[0] || "";
    return cleanPrefix ? cleanPrefix.charAt(0).toUpperCase() + cleanPrefix.slice(1) : "";
  });
  const [lastName, setLastName] = useState(() => {
    if (invitationData.fullName && invitationData.fullName.includes(" ")) {
      return invitationData.fullName.split(" ").slice(1).join(" ") || "";
    }
    const emailPrefix = invitationData.email.split("@")[0] || "";
    const parts = emailPrefix.split(/[._]/).filter((p) => !/^\d+$/.test(p));
    if (parts.length > 1) {
      const last = parts[1];
      return last ? last.charAt(0).toUpperCase() + last.slice(1) : "";
    }
    return "";
  });

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Criteria calculations matching Figma #1088:510
  const criteria = useMemo(() => {
    return {
      minLength: password.length >= 8,
      hasUpper: /[A-Z]/.test(password),
      hasNumber: /[0-9]/.test(password),
      hasSymbol: /[!@#$%^&*(),.?":{}|<>]/.test(password),
    };
  }, [password]);

  const satisfiedCount = Object.values(criteria).filter(Boolean).length;

  const strengthLabel = useMemo(() => {
    if (satisfiedCount === 0) return "";
    if (satisfiedCount <= 2) return "Weak";
    if (satisfiedCount === 3) return "Medium";
    return "Strong";
  }, [satisfiedCount]);

  const strengthColor = useMemo(() => {
    if (satisfiedCount <= 2) return "bg-rose-500";
    if (satisfiedCount === 3) return "bg-amber-500";
    return "bg-[#10B981]";
  }, [satisfiedCount]);

  const isMatch = Boolean(password && confirmPassword && password === confirmPassword);
  const canSubmit = satisfiedCount === 4 && isMatch && firstName.trim().length > 0 && !isSubmitting;

  const displayName = `${firstName} ${lastName}`.trim() || invitationData.fullName || invitationData.email.split("@")[0];
  const initial = (firstName.trim() || displayName).charAt(0).toUpperCase() || "S";

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    setError(null);
    setIsSubmitting(true);
    try {
      // Post to Next.js route so session cookie (skillos_session) is written for the student
      const res = await fetch(AUTH_ACTIVATE_API_PATH, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          password,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || ACTIVATION_FAILED_MESSAGE);
      }

      // Hard redirect ensures full session cookie reload into the student dashboard
      window.location.href = DASHBOARD_PATH;
    } catch (err: unknown) {
      const message = getErrorMessage(err, ACTIVATION_FAILED_MESSAGE);
      setError(message);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-[540px] rounded-[32px] bg-white p-7 sm:p-10 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.08)] border border-slate-100">
      {/* 1. Header (Figma: Clean bold title, no subtitle) */}
      <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-[#0F172A]">
        Activate Your Account
      </h1>

      {/* 2. Student Context Metadata Card (Figma #1088:469) */}
      <div className="mt-6 flex items-center justify-between gap-3 rounded-2xl border border-[#E0E7FF] bg-[#F8FAFF] p-3.5 sm:px-4 sm:py-3.5">
        <div className="flex items-center gap-3.5 min-w-0 flex-1">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#E0E7FF] text-[#2563EB] font-bold text-base">
            {initial}
          </div>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2 whitespace-nowrap">
              <span className="text-sm sm:text-base font-bold text-[#0F172A]">
                {displayName}
              </span>
              <span className="shrink-0 rounded-md bg-[#EEF2FF] px-2 py-0.5 text-[11px] font-semibold text-[#4F46E5]">
                Student
              </span>
            </div>
            <span className="text-xs sm:text-sm text-[#64748B] whitespace-nowrap overflow-hidden text-ellipsis">
              {invitationData.email}
            </span>
          </div>
        </div>

        {/* University Badge (Figma: Graduation Cap Icon + Name in crisp pill e.g. DUCAT / IKGPTU) */}
        <div
          className="shrink-0 flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-[#0F172A] border border-[#E5E7EB] shadow-2xs"
          title={invitationData.universityName}
        >
          <GraduationCap className="size-4 text-[#2563EB] shrink-0" />
          <span>{getUniversityBadgeText(invitationData.universityName)}</span>
        </div>
      </div>

      {/* 3. Activation Form */}
      <form onSubmit={handleActivate} className="mt-7 flex flex-col gap-5">
        {/* Student Name Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-[#1E293B] uppercase tracking-wider">
              First Name <span className="text-rose-500">*</span>
            </label>
            <div className="relative flex items-center">
              <div className="pointer-events-none absolute left-3.5 flex items-center text-[#64748B]">
                <User className="size-4" />
              </div>
              <input
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="First name"
                className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-white pl-10 pr-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] shadow-2xs focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 transition-all"
                required
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-[#1E293B] uppercase tracking-wider">
              Last Name
            </label>
            <div className="relative flex items-center">
              <div className="pointer-events-none absolute left-3.5 flex items-center text-[#64748B]">
                <User className="size-4" />
              </div>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Last name"
                className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-white pl-10 pr-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] shadow-2xs focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 transition-all"
              />
            </div>
          </div>
        </div>

        {/* Field 1: Create Password */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-semibold text-[#1E293B]">
              Create Password
            </label>
            {strengthLabel && (
              <span
                className={cn(
                  "text-sm font-semibold",
                  satisfiedCount === 4
                    ? "text-[#10B981]"
                    : satisfiedCount === 3
                      ? "text-amber-500"
                      : "text-rose-500"
                )}
              >
                {strengthLabel}
              </span>
            )}
          </div>

          <div className="relative flex items-center">
            <div className="pointer-events-none absolute left-4 flex items-center text-[#64748B]">
              <Lock className="size-4.5" />
            </div>
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter strong password"
              className="h-13 w-full rounded-2xl border border-[#E2E8F0] bg-white pl-11 pr-11 text-sm sm:text-base font-mono tracking-wider text-[#0F172A] placeholder:text-[#94A3B8] placeholder:font-sans placeholder:tracking-normal shadow-2xs focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 transition-all"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 text-[#64748B] hover:text-[#0F172A] cursor-pointer transition-colors"
            >
              {showPassword ? <EyeOff className="size-4.5" /> : <Eye className="size-4.5" />}
            </button>
          </div>

          {/* 4-Segment Strength Progress Bar (Figma: 4 distinct horizontal green bars) */}
          <div className="mt-1 grid grid-cols-4 gap-2">
            {[1, 2, 3, 4].map((index) => (
              <div
                key={index}
                className={cn(
                  "h-1.5 rounded-full transition-all duration-200",
                  satisfiedCount >= index
                    ? (satisfiedCount === 4 ? "bg-[#10B981]" : strengthColor)
                    : "bg-[#E2E8F0]"
                )}
              />
            ))}
          </div>

          {/* 4 Criteria Pills (Figma: Mint-green soft pills with checkmark) */}
          <div className="mt-2.5 flex flex-wrap gap-2">
            <div
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all select-none",
                criteria.minLength
                  ? "bg-[#E6F9F0] text-[#059669]"
                  : "bg-[#F1F5F9] text-[#94A3B8]"
              )}
            >
              {criteria.minLength ? <Check className="size-3.5 stroke-[3]" /> : null}
              <span>8+ chars</span>
            </div>

            <div
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all select-none",
                criteria.hasUpper
                  ? "bg-[#E6F9F0] text-[#059669]"
                  : "bg-[#F1F5F9] text-[#94A3B8]"
              )}
            >
              {criteria.hasUpper ? <Check className="size-3.5 stroke-[3]" /> : null}
              <span>Uppercase</span>
            </div>

            <div
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all select-none",
                criteria.hasNumber
                  ? "bg-[#E6F9F0] text-[#059669]"
                  : "bg-[#F1F5F9] text-[#94A3B8]"
              )}
            >
              {criteria.hasNumber ? <Check className="size-3.5 stroke-[3]" /> : null}
              <span>Number</span>
            </div>

            <div
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all select-none",
                criteria.hasSymbol
                  ? "bg-[#E6F9F0] text-[#059669]"
                  : "bg-[#F1F5F9] text-[#94A3B8]"
              )}
            >
              {criteria.hasSymbol ? <Check className="size-3.5 stroke-[3]" /> : null}
              <span>Symbol</span>
            </div>
          </div>
        </div>

        {/* Field 2: Confirm Password */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-semibold text-[#1E293B]">
              Confirm Password
            </label>
            {isMatch && (
              <div className="inline-flex items-center gap-1 text-xs font-bold text-[#10B981]">
                <CheckCircle2 className="size-4 fill-[#10B981] text-white" />
                <span>Match</span>
              </div>
            )}
          </div>

          <div className="relative flex items-center">
            <div className="pointer-events-none absolute left-4 flex items-center text-[#64748B]">
              <Lock className="size-4.5" />
            </div>
            <input
              type={showConfirmPassword ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm your password"
              className="h-13 w-full rounded-2xl border border-[#E2E8F0] bg-white pl-11 pr-11 text-sm sm:text-base font-mono tracking-wider text-[#0F172A] placeholder:text-[#94A3B8] placeholder:font-sans placeholder:tracking-normal shadow-2xs focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 transition-all"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute right-4 text-[#64748B] hover:text-[#0F172A] cursor-pointer transition-colors"
            >
              {showConfirmPassword ? <EyeOff className="size-4.5" /> : <Eye className="size-4.5" />}
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            {error}
          </div>
        )}

        {/* Primary CTA Button (Figma: Vibrant Royal Blue with deep blur glow shadow) */}
        <Button
          type="submit"
          disabled={!canSubmit}
          className={cn(
            "mt-3 h-14 w-full rounded-2xl text-base font-bold text-white transition-all duration-200 select-none",
            canSubmit
              ? "bg-gradient-to-r from-[#2563EB] to-[#4338CA] hover:from-[#1D4ED8] hover:to-[#3730A3] shadow-[0_12px_28px_-6px_rgba(37,99,235,0.45)] cursor-pointer active:scale-[0.99]"
              : "bg-gradient-to-r from-[#2563EB]/70 to-[#4338CA]/70 text-white/90 shadow-[0_8px_20px_-6px_rgba(37,99,235,0.25)] cursor-not-allowed opacity-80"
          )}
        >
          {isSubmitting ? (
            <div className="flex items-center gap-2">
              <Loader2 className="size-5 animate-spin" />
              <span>Activating Account...</span>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-2">
              <span>Activate Account &amp; Launch</span>
              <span className="text-lg leading-none">&rarr;</span>
            </div>
          )}
        </Button>
      </form>

      {/* 4. Footer Security & Sign In Link (Figma #1088:556) */}
      <div className="mt-8 flex items-center justify-between border-t border-[#F1F5F9] pt-5 text-xs text-[#64748B]">
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="size-4 text-[#10B981]" />
          <span>256-bit TLS Encrypted</span>
        </div>
        <div>
          <span>Already activated? </span>
          <Link href={SIGN_IN_PATH} className="font-bold text-[#2563EB] hover:underline">
            Sign in &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
}
