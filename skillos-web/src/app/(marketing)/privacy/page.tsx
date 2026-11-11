import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Shield, Lock, Eye, Bell, Database } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy | Techlearns",
  description:
    "Privacy Policy, telemetry handling, data security, and communication governance for Techlearns.",
};

export default function PrivacyPolicyPage() {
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
            <Shield className="size-3.5" />
            <span>Privacy & Security</span>
          </div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
            Privacy Policy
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
              Overview & Commitment
            </h2>
            <p>
              At <strong className="text-slate-800">Techlearns</strong> (&quot;Techlearns&quot;, &quot;we&quot;, &quot;us&quot;, or &quot;our&quot;), we are committed to safeguarding your personal data and upholding transparency in how information is collected, processed, and protected.
              This Privacy Policy applies to all users registering for or interacting with our learning platform, sandbox execution environments, assessment tools, and communication services.
            </p>
          </section>

          {/* Section 2 */}
          <section className="space-y-2.5">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded-md bg-slate-100 text-xs font-semibold text-slate-800">
                2
              </span>
              Information We Collect
            </h2>
            <p>We collect information you provide directly to us when creating your account and using our services:</p>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
              <li>
                <strong className="text-slate-800">Account Credentials:</strong> First name, last name, academic or enterprise email address, mobile phone number, and hashed passwords.
              </li>
              <li>
                <strong className="text-slate-800">Authentication & Security Records:</strong> One-time cryptographic verification codes (OTP tokens), single-flight session tokens, IP address records, and OAuth federation identifiers (e.g., Google or GitHub).
              </li>
              <li>
                <strong className="text-slate-800">Learning & Execution Telemetry:</strong> Code submitted in simulation environments, assessment scores, sandbox build metrics, and verified Skill Passport credentials.
              </li>
              <li>
                <strong className="text-slate-800">Communication History:</strong> Records of transactional notifications, support tickets, and service inquiries.
              </li>
            </ul>
          </section>

          {/* Section 3 */}
          <section className="space-y-2.5">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded-md bg-slate-100 text-xs font-semibold text-slate-800">
                3
              </span>
              How We Use Your Information
            </h2>
            <p>Your data is used strictly for legitimate educational, operational, and security purposes:</p>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
              <li>To establish, authenticate, and manage your user account.</li>
              <li>To evaluate diagnostic programming benchmarks and deliver personalized learning trajectories.</li>
              <li>To prevent academic dishonesty, code plagiarism, and unauthorized access to cloud sandboxes.</li>
              <li>To deliver account-related updates, verification codes, system announcements, and technical support.</li>
            </ul>
          </section>

          {/* Section 4 */}
          <section className="space-y-2.5">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded-md bg-slate-100 text-xs font-semibold text-slate-800">
                4
              </span>
              Account-Related Communications Policy
            </h2>
            <p>
              By continuing and creating an account with Techlearns, you acknowledge and agree that we may send you important account-related updates.
              These communications include:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-slate-600">
              <li>Identity verification codes (email OTP) and security alerts.</li>
              <li>Password reset confirmations and active session notifications.</li>
              <li>Critical service updates, platform maintenance schedules, and policy revisions.</li>
            </ul>
            <p className="mt-2 text-slate-500 text-xs">
              Because these communications are essential to the operation and security of your account, you may not opt out of critical transactional notices while maintaining an active account.
            </p>
          </section>

          {/* Section 5 */}
          <section className="space-y-2.5">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded-md bg-slate-100 text-xs font-semibold text-slate-800">
                5
              </span>
              Data Protection & Cryptography
            </h2>
            <p>
              We implement industry-grade technical safeguards to secure your personal data:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-slate-600">
              <li>Passwords are protected using cryptographic PBKDF2-SHA256 hashing with 100,000 iterations and unique random salts.</li>
              <li>Data in transit is encrypted using modern Transport Layer Security (TLS 1.3).</li>
              <li>Session persistence uses secure HttpOnly cookies with strict SameSite attributes.</li>
              <li>Execution sandboxes run in isolated, unprivileged containers with ephemeral lifetimes.</li>
            </ul>
          </section>

          {/* Section 6 */}
          <section className="space-y-2.5">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded-md bg-slate-100 text-xs font-semibold text-slate-800">
                6
              </span>
              Third-Party Sharing
            </h2>
            <p>
              <strong className="text-slate-800">We do not sell, rent, or trade your personal data.</strong> Information is only shared with verified infrastructure providers who perform necessary platform functions (such as cloud hosting and transactional email delivery via Azure Communication Services) under strict confidentiality agreements.
            </p>
          </section>

          {/* Section 7 */}
          <section className="space-y-2.5">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded-md bg-slate-100 text-xs font-semibold text-slate-800">
                7
              </span>
              Your Data Rights & Contact Information
            </h2>
            <p>
              You have the right to request access to, correction of, or deletion of your personal information stored with Techlearns.
              To exercise these rights or raise inquiries regarding our data handling practices, please contact our privacy officer at{" "}
              <a href="mailto:privacy@techlearns.com" className="text-[#3148D0] font-medium underline">
                privacy@techlearns.com
              </a>.
            </p>
          </section>
        </div>

        {/* Footer Navigation */}
        <div className="mt-10 pt-6 border-t border-slate-200 flex flex-col sm:flex-row gap-4 justify-between items-center">
          <Link
            href="/terms"
            className="text-xs sm:text-sm font-semibold text-[#3148D0] hover:underline"
          >
            View Terms and Conditions →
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
