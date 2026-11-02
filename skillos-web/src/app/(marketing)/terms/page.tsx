import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Shield, FileText, CheckCircle2, Lock, Mail } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms and Conditions | Techlearns",
  description:
    "Terms and Conditions, learner code of conduct, and service agreements for Techlearns.",
};

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100/60 py-12 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl rounded-2xl bg-white p-6 sm:p-10 md:p-12 shadow-sm border border-slate-200">
        <Link
          href="/auth?mode=signup"
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#3148D0] hover:text-[#2838A6] hover:underline mb-8 transition-colors"
        >
          <ArrowLeft size={16} /> Back to Sign Up
        </Link>

        <div className="border-b border-slate-100 pb-6 mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#3148D0]/10 text-[#3148D0] text-xs font-semibold mb-3">
            <FileText className="size-3.5" />
            <span>Legal Agreement</span>
          </div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
            Terms and Conditions
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-slate-500">
            Effective Date: November 2, 2026 · Version 2.4
          </p>
        </div>

        <div className="space-y-8 text-xs sm:text-sm leading-relaxed text-slate-600">
          {/* Section 1 */}
          <section className="space-y-2.5">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded-md bg-slate-100 text-xs font-semibold text-slate-800">
                1
              </span>
              Acceptance of Terms
            </h2>
            <p>
              Welcome to <strong className="text-slate-800">Techlearns</strong> (&quot;the Platform&quot;, &quot;we&quot;, &quot;us&quot;, or &quot;our&quot;).
              By accessing, browsing, registering an account, or otherwise using the Techlearns learning operating system, educational simulations,
              or APIs, you acknowledge that you have read, understood, and agree to be bound by these Terms and Conditions and our Privacy Policy.
              If you do not agree to these terms, you must not create an account or use the Platform.
            </p>
          </section>

          {/* Section 2 */}
          <section className="space-y-2.5">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded-md bg-slate-100 text-xs font-semibold text-slate-800">
                2
              </span>
              Account Registration & Security
            </h2>
            <p>
              To access certain features of Techlearns, you must register for an account. You agree to provide true, accurate, current, and complete information,
              including your legal name, an authorized academic or enterprise email address, and a valid mobile contact number.
            </p>
            <p>
              You are responsible for maintaining the confidentiality of your login credentials and for all activities that occur under your account.
              You must immediately notify Techlearns at <a href="mailto:security@techlearns.com" className="text-[#3148D0] underline">security@techlearns.com</a> of any unauthorized access or security breach.
            </p>
          </section>

          {/* Section 3 */}
          <section className="space-y-2.5">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded-md bg-slate-100 text-xs font-semibold text-slate-800">
                3
              </span>
              Account-Related Communications
            </h2>
            <p>
              By creating an account, you agree that Techlearns may deliver important account-related updates, service notifications,
              multi-factor verification codes, security alerts, and administrative messages to your registered email address and mobile number.
            </p>
            <p>
              These operational communications are essential for platform access, transaction receipts, identity verification, and credential security.
            </p>
          </section>

          {/* Section 4 */}
          <section className="space-y-2.5">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded-md bg-slate-100 text-xs font-semibold text-slate-800">
                4
              </span>
              Academic Integrity & Code of Honor
            </h2>
            <p>
              Techlearns upholds strict professional and academic standards. All programming assessments, coding sandbox executions,
              and capstone projects must be your original work unless explicitly designated as collaborative coursework.
            </p>
            <ul className="list-disc pl-5 space-y-1 text-slate-600">
              <li>Submissions are subject to automated AST plagiarism detection and similarity indexing.</li>
              <li>Attempting to bypass evaluation sandboxes or reverse-engineer test suites constitutes a direct violation.</li>
              <li>Violations may result in immediate revocation of verified skill credentials and suspension of access.</li>
            </ul>
          </section>

          {/* Section 5 */}
          <section className="space-y-2.5">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded-md bg-slate-100 text-xs font-semibold text-slate-800">
                5
              </span>
              Simulation Environments & Cloud Sandboxes
            </h2>
            <p>
              Interactive cloud IDEs, virtual terminal runners, and corporate simulation modules are provisioned solely for educational diagnostics and technical evaluations.
              You agree not to deploy malware, conduct denial-of-service tests, mine cryptocurrency, or perform unauthorized network scanning against Techlearns infrastructure.
            </p>
          </section>

          {/* Section 6 */}
          <section className="space-y-2.5">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded-md bg-slate-100 text-xs font-semibold text-slate-800">
                6
              </span>
              Intellectual Property Rights
            </h2>
            <p>
              All course content, interactive benchmarks, assessment schemas, proprietary UI designs, and software frameworks provided by Techlearns
              remain the exclusive intellectual property of Techlearns and its licensors. You are granted a revocable, non-exclusive, non-transferable license
              to access the materials for personal educational development.
            </p>
          </section>

          {/* Section 7 */}
          <section className="space-y-2.5">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded-md bg-slate-100 text-xs font-semibold text-slate-800">
                7
              </span>
              Account Termination
            </h2>
            <p>
              We reserve the right to suspend or terminate accounts that breach these Terms, tamper with verification tokens,
              infringe on other users&apos; privacy, or engage in abusive conduct. You may terminate your account at any time by contacting our support team.
            </p>
          </section>

          {/* Section 8 */}
          <section className="space-y-2.5">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded-md bg-slate-100 text-xs font-semibold text-slate-800">
                8
              </span>
              Contact Information
            </h2>
            <p>
              For legal inquiries, dispute resolution, or questions regarding these terms, please contact our compliance office at{" "}
              <a href="mailto:legal@techlearns.com" className="text-[#3148D0] font-medium underline">
                legal@techlearns.com
              </a>.
            </p>
          </section>
        </div>

        {/* Footer Navigation */}
        <div className="mt-10 pt-6 border-t border-slate-200 flex flex-col sm:flex-row gap-4 justify-between items-center">
          <Link
            href="/privacy"
            className="text-xs sm:text-sm font-semibold text-[#3148D0] hover:underline"
          >
            View Privacy Policy →
          </Link>
          <Link
            href="/auth?mode=signup"
            className="inline-flex items-center justify-center rounded-xl bg-[#3148D0] px-5 py-2.5 text-xs sm:text-sm font-medium text-white shadow-none transition-colors hover:bg-[#2838A6]"
          >
            Continue to Sign Up
          </Link>
        </div>
      </div>
    </div>
  );
}
