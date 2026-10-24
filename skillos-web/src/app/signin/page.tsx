import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { AuthFormSkeleton } from "@/features/auth/components/auth-form-skeleton";
import { SignInForm } from "@/features/auth/components/signin-form";

/**
 * Sign in — a hybrid page, and worth being explicit about why.
 *
 * The route itself is a **Server Component**. Only `<SignInForm>` is `"use client"`. That split is
 * what buys the SEO the design asks for: `metadata` exports are only honoured in Server Components,
 * so an all-client page could not carry a single tag beyond the layout's defaults.
 * Now the artwork, the headline, the testimonials, and the `<h1>` are all in the first HTML response,
 * and a crawler sees the page fully formed with no JavaScript.
 *
 * It is not fully server-side, and shouldn't be. Submitting through a Server Action would work, but
 * the form has real interactive state either way — a password reveal toggle, per-field validation,
 * a pending state — so the client boundary exists regardless. Given that, posting to the existing
 * `/api/auth/signin` route keeps ONE place that turns credentials into a session cookie (see
 * docs/04-auth.md) instead of a second copy of that logic in an action.
 *
 * The page also stays statically prerenderable: the `next` query parameter is read client-side
 * inside the Suspense boundary below, so nothing here opts the route into dynamic rendering.
 *
 * ## It is no longer indexed, and that was always the plan
 *
 * `robots: { index: false }` below. This page used to be the brand's only public URL — it doubled as
 * the landing page, carrying the headline and the product promise as real
 * server-rendered text, and it was the single entry in `sitemap.xml`. `docs/09-seo.md` said to revisit
 * that the moment a real marketing page existed, because a sign-in form is a poor search result on its
 * own and would compete with the page you actually want ranking. `/` now exists, so it does.
 *
 * `follow` is deliberately left on: the page still links to `/register`, and there is no reason to
 * stop a crawler walking through to it. Only the indexing of *this* URL is turned off.
 *
 * `/register` is NOT given the same treatment. It is a genuine conversion landing page — the one a
 * search for "SkillOS sign up" or an ad click should be able to land on — and it carries its
 * own headline and copy rather than only a form.
 */
export const metadata: Metadata = {
  title: "Sign in",
  description:
    "Sign in to SkillOS to continue your pathway, practice, labs and assessments.",
  alternates: { canonical: "/signin" },
  // See the note above. `follow: true` is explicit rather than implied, so nobody "tidies" it into a
  // bare `noindex` and silently makes the page a dead end for the crawl.
  robots: { index: false, follow: true },
  openGraph: {
    url: "/signin",
    title: "Sign in to SkillOS",
    description:
      "Continue your pathway, practice, labs and assessments.",
  },
  twitter: {
    title: "Sign in to SkillOS",
    description:
      "Continue your pathway, practice, labs and assessments.",
  },
};

export default function SignInPage() {
  return (
    <AuthShell title="Sign in" subtitle="Continue your journey to a brighter future.">
      {/* useSearchParams needs a Suspense boundary — without one, Next.js opts the whole route out
          of static rendering at build time and warns.

          The fallback is what the prerendered HTML actually contains, so it is a skeleton of the
          form rather than `null`: with nothing there, the column beside the artwork is blank until
          the bundle hydrates, and the fields then appear all at once. See auth-form-skeleton.tsx.
          Two fields — email and password, the second with "Forgot password?" beside its label. */}
      <Suspense fallback={<AuthFormSkeleton fields={2} labelActionAt={1} />}>
        <SignInForm />
      </Suspense>
    </AuthShell>
  );
}
