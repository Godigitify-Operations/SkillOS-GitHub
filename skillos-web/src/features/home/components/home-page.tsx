import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { REGISTER_PATH } from "@/lib/routes";

/**
 * The SkillOS landing page.
 *
 * Copy is §21.1 of the developer specification ("Portal website content and product language"). The
 * spec's rule for it is binding: publish only capabilities available in the release, and avoid
 * "100% employable", "globally certified" or "industry approved" without an evidenced basis. So the
 * page describes the operating model rather than listing modules that are not live yet.
 *
 * A Server Component with no state — every word arrives in the first HTML response.
 */
const AUDIENCES = [
  {
    id: "learners",
    heading: "For learners",
    body: "Follow a role pathway, identify your gaps and build work you can explain. See the difference between practice progress, reviewed projects and verified assessments.",
  },
  {
    id: "faculty",
    heading: "For faculty",
    body: "Turn your syllabus into organized labs and assessments. Draft content with AI, review it before publication and track each learner's submissions, feedback and demonstrated skills.",
  },
  {
    id: "campuses",
    heading: "For campuses",
    body: "Bring course delivery, lab records, assessments and skill evidence into one view. Identify where learners need support and document progress with clear outcome mappings.",
  },
  {
    id: "employers",
    heading: "For employers",
    body: "Set relevant challenges and review skills through selected evidence. Discover candidates who have chosen to share their work and achievements.",
  },
] as const;

const STEPS = [
  "Choose your target.",
  "Practise and build.",
  "Receive assessment and review.",
  "Share your evidence through Skill Passport.",
] as const;

export function HomePage() {
  return (
    <>
      <section className="bg-brand-deep pt-[calc(var(--marketing-header)+4rem)] pb-24 text-white -mt-(--marketing-header)">
        <div className="mx-auto max-w-[84rem] px-5 sm:px-8 lg:px-10">
          <p className="text-sm font-semibold tracking-[0.2em] text-white/70 uppercase">
            Techlearns SkillOS
          </p>
          <h1 className="mt-4 max-w-3xl text-5xl/[1.05] font-bold tracking-tight sm:text-6xl">
            Build skills through real work.
          </h1>
          <p className="mt-6 max-w-2xl text-lg/relaxed text-white/80">
            Practise, complete labs, build projects and take on challenges in Techlearns SkillOS.
            Connect your learning to clear feedback and evidence you can carry into your Skill Passport.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              href={REGISTER_PATH}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 font-semibold text-brand transition-colors hover:bg-white/90"
            >
              Start practising
              <ArrowUpRight className="size-4" />
            </Link>
            <Link
              href="#campuses"
              className="inline-flex h-12 items-center gap-2 rounded-full px-6 font-semibold text-white ring-1 ring-white/40 transition-colors ring-inset hover:bg-white/10"
            >
              Explore for campuses
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-[84rem] gap-6 px-5 py-20 sm:grid-cols-2 sm:px-8 lg:px-10">
        {AUDIENCES.map((audience) => (
          <article
            key={audience.id}
            id={audience.id}
            className="scroll-mt-(--marketing-header) rounded-2xl border bg-background p-8"
          >
            <h2 className="text-xl font-bold">{audience.heading}</h2>
            <p className="mt-3 leading-relaxed text-muted-foreground">{audience.body}</p>
          </article>
        ))}
      </section>

      <section id="how-it-works" className="scroll-mt-(--marketing-header) bg-brand-tint/50 py-20">
        <div className="mx-auto max-w-[84rem] px-5 sm:px-8 lg:px-10">
          <h2 className="text-3xl font-bold tracking-tight">How it works</h2>
          <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => (
              <li key={step} className="rounded-2xl bg-background p-6">
                <span className="grid size-10 place-items-center rounded-full bg-brand text-sm font-bold text-white">
                  {index + 1}
                </span>
                <p className="mt-4 font-semibold">{step}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
