"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { useValidateInvitation } from "@/features/institute-students/data/queries";
import { ActivateAccountCard } from "@/features/institute-students/components/activate/activate-account-card";
import { ActivateAccountSkeleton } from "@/features/institute-students/components/activate/activate-account-skeleton";
import { SIGN_IN_PATH } from "@/lib/routes";

function ActivateContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const { data: invitationData, isLoading, error } = useValidateInvitation(token);

  if (!token) {
    return (
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl">
        <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-200">
          <AlertCircle className="size-6" />
        </div>
        <h2 className="mt-4 text-xl font-bold text-slate-900">Missing Invitation Link</h2>
        <p className="mt-2 text-xs sm:text-sm text-slate-500">
          No invitation token was provided in the URL. Please verify the link in your email.
        </p>
        <div className="mt-6">
          <Link
            href={SIGN_IN_PATH}
            className="inline-flex rounded-xl bg-brand px-6 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-brand/90"
          >
            Go to Sign In
          </Link>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return <ActivateAccountSkeleton />;
  }

  if (error || !invitationData) {
    return (
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl">
        <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-200">
          <AlertCircle className="size-6" />
        </div>
        <h2 className="mt-4 text-xl font-bold text-slate-900">Invalid or Expired Link</h2>
        <p className="mt-2 text-xs sm:text-sm text-slate-500">
          This invitation link is invalid, has expired, or has already been accepted.
        </p>
        <div className="mt-6 flex flex-col gap-2">
          <Link
            href={SIGN_IN_PATH}
            className="inline-flex justify-center rounded-xl bg-brand px-6 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-brand/90"
          >
            Sign In to Existing Account
          </Link>
        </div>
      </div>
    );
  }

  return <ActivateAccountCard token={token} invitationData={invitationData} />;
}

export default function ActivatePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4 py-12">
      <Suspense fallback={<ActivateAccountSkeleton />}>
        <ActivateContent />
      </Suspense>
    </div>
  );
}
