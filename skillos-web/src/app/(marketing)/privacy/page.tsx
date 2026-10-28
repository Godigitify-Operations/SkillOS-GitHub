import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Privacy Policy | SkillOS",
  description: "Privacy policy, data protection, and telemetry governance for Techlearns SkillOS.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-50 py-16 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl rounded-2xl bg-white p-8 sm:p-12 shadow-sm border border-slate-200">
        <Link href="/auth?mode=signup" className="inline-flex items-center gap-2 text-sm font-medium text-[#364DD2] hover:underline mb-6">
          <ArrowLeft size={16} /> Back to Sign Up
        </Link>

        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Last updated: October 28, 2026
        </p>

        <div className="mt-8 space-y-6 text-sm sm:text-base leading-relaxed text-slate-700">
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">1. Overview & Commitment</h2>
            <p>
              Techlearns SkillOS (&quot;SkillOS&quot;, &quot;we&quot;, &quot;us&quot;, or &quot;our&quot;) is committed to protecting your privacy and personal data.
              This Privacy Policy explains how we collect, process, store, and safeguard your personal information when you use our educational simulation platform,
              cloud engineering workspaces, diagnostic assessment tools, and corporate learning portal.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">2. Information We Collect</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Account Credentials:</strong> Full legal name, academic or enterprise email address, password hash, and optional phone contact.</li>
              <li><strong>Authentication Data:</strong> Cryptographic verification codes, session tokens, audit event logs, and Google OAuth federated identity identifiers.</li>
              <li><strong>Telemetry & Code Execution:</strong> Coding arena submissions, Judgebox sandbox execution telemetry, and Git commit reviews.</li>
              <li><strong>Academic & Institution Records:</strong> Enrolled courses, cohorts, benchmark diagnostic scores, and verified Skill Passport™ credentials.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">3. How We Use Your Information</h2>
            <p>
              We use your data solely to deliver verified educational experiences, generate diagnostic skill assessments, maintain secure authenticated sessions,
              and enforce academic integrity within competitive coding simulations. We never sell your personal information to third parties.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">4. Data Security & Cryptography</h2>
            <p>
              All passwords are cryptographic salted hashes (PBKDF2-SHA256 with 100,000 iterations). Refresh tokens are stored strictly as SHA-256 hashes
              with single-flight token rotation. Active web sessions use encrypted HttpOnly secure cookies.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">5. Contact Information</h2>
            <p>
              If you have any questions or data access requests regarding this policy, please reach out to our privacy team at{" "}
              <a href="mailto:privacy@techlearns.com" className="text-[#364DD2] underline font-medium">privacy@techlearns.com</a>.
            </p>
          </section>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-200 flex justify-between items-center">
          <Link href="/terms" className="text-sm font-medium text-[#364DD2] hover:underline">
            View Terms of Service →
          </Link>
          <Link
            href="/auth?mode=signup"
            className="inline-flex items-center justify-center rounded-lg bg-[#364DD2] px-4 py-2 text-sm font-medium text-white shadow-none hover:bg-[#5B72F0]"
          >
            Continue to Sign Up
          </Link>
        </div>
      </div>
    </div>
  );
}
