import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { AuthFormSkeleton } from "@/features/auth/components/auth-form-skeleton";
import { RegisterForm } from "@/features/auth/components/register-form";

/**
 * Create an account — a hybrid page, for the same reasons as /signin.
 *
 * The route is a **Server Component**: only `<RegisterForm>` is `"use client"`. That split is what
 * buys the SEO. `metadata` exports are honoured only in Server Components, so an all-client page
 * could carry no tag beyond the layout's defaults — and this is the page a prospective learner is
 * most likely to arrive at from a search or an ad. The artwork, the headline and the `<h1>` are all
 * in the first HTML response, and a crawler sees it fully formed with no JavaScript.
 *
 * It is not fully server-side, and shouldn't be. Two independent verification flows, a dialog, a
 * password reveal and per-field validation are real interactive state; a Server Action would still
 * leave every one of them on the client.
 *
 * The page stays statically prerenderable, but it now needs the same Suspense boundary /signin has:
 * `<SocialSignIn>` reads `authError` from the query string, which a full-page Google callback puts
 * there, and an unbounded `useSearchParams` opts the whole route out of static rendering.
 *
 * `openGraph` is declared here for a page-specific title, which REPLACES the root's object rather
 * than merging into it — taking the root `opengraph-image`'s `og:image` with it. Hence the
 * `opengraph-image.tsx` beside this file. See lib/seo/og-image.tsx.
 */
export const metadata: Metadata = {
  title: "Create your account",
  description:
    "Create a free SkillOS account. Follow a role pathway, practise, build real work and collect evidence for your Skill Passport.",
  alternates: { canonical: "/register" },
  openGraph: {
    url: "/register",
    title: "Create your free SkillOS account",
    description:
      "Follow a role pathway, practise, build real work and collect evidence for your Skill Passport.",
  },
  twitter: {
    title: "Create your free SkillOS account",
    description:
      "Follow a role pathway, practise, build real work and collect evidence for your Skill Passport.",
  },
};

export default function RegisterPage() {
  return (
    <AuthShell
      title="Create your account"
      subtitle="Build skills through real work."
      // Per Assets/register.png — this screen opens straight on the heading. See AuthShell's prop.
      showLogo={false}
    >
      {/* Five fields — name, email, mobile, password, confirm — and the "verify your email address
          to continue" line under a Create Account button that starts disabled. The fallback is the
          prerendered HTML for this column, so it is a skeleton rather than `null`; see
          auth-form-skeleton.tsx. */}
      <Suspense fallback={<AuthFormSkeleton fields={5} showButtonHint />}>
        <RegisterForm />
      </Suspense>
    </AuthShell>
  );
}
