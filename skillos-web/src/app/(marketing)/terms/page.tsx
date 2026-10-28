import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Terms of Service | SkillOS",
  description: "Terms of Service, learner conduct, and academic honor code for Techlearns SkillOS.",
};

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-slate-50 py-16 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl rounded-2xl bg-white p-8 sm:p-12 shadow-sm border border-slate-200">
        <Link href="/auth?mode=signup" className="inline-flex items-center gap-2 text-sm font-medium text-[#364DD2] hover:underline mb-6">
          <ArrowLeft size={16} /> Back to Sign Up
        </Link>

        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Terms of Service
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Last updated: October 28, 2026
        </p>

        <div className="mt-8 space-y-6 text-sm sm:text-base leading-relaxed text-slate-700">
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">1. Acceptance of Terms</h2>
            <p>
              By accessing or using Techlearns SkillOS (&quot;the Platform&quot;), you agree to be bound by these Terms of Service
              and our Academic Honor Code. If you do not agree to these terms, you may not register or use the Platform.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">2. Account Registration & Security</h2>
            <p>
              You must provide accurate and verifiable credentials during registration, including your legal name and valid academic or corporate email address.
              You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your session.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">3. Academic Honor Code & Anti-Plagiarism</h2>
            <p>
              SkillOS maintains rigorous standards of academic and professional integrity. All code submitted to the Judgebox sandbox,
              competitive programming arena, and corporate engineering simulations must be your original work. Submissions are subjected to automated AST plagiarism analysis.
              Violations may result in immediate suspension and revocation of verified Skill Passport™ credentials.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">4. Corporate Engineering Simulations</h2>
            <p>
              Corporate workspaces, Jira backlogs, and simulated GitHub repositories provided on SkillOS are for educational and diagnostic assessment purposes only.
              You agree not to attempt to breach, compromise, or reverse-engineer the Judgebox execution sandboxes or underlying cloud infrastructure.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">5. Termination & Revocation</h2>
            <p>
              We reserve the right to suspend or terminate any account that violates these terms, engages in abusive behavior,
              or tampers with authentication, rate limits, or telemetry verification tokens.
            </p>
          </section>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-200 flex justify-between items-center">
          <Link href="/privacy" className="text-sm font-medium text-[#364DD2] hover:underline">
            View Privacy Policy →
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
