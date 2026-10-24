/**
 * The panel beside the auth forms.
 *
 * Copy is the SkillOS landing language from the developer specification (§21.1): the hero line and
 * the four-step "how it works". It makes no claim the product cannot back — no placement guarantee,
 * no "certified" — because the spec forbids those unless a specific, evidenced basis exists.
 *
 * `display: none` below `lg`, where the form takes the full width.
 */
const STEPS = [
  "Choose your target role.",
  "Practise and build real work.",
  "Receive assessment and review.",
  "Share your evidence through Skill Passport.",
] as const;

export function BrandShowcase() {
  return (
    <div className="relative hidden h-full flex-col justify-center overflow-hidden bg-brand-deep px-16 text-white lg:flex">
      <p className="text-sm font-semibold tracking-[0.2em] text-white/70 uppercase">
        Techlearns SkillOS
      </p>

      {/* An <h2> because the form panel owns the page's <h1>. */}
      <h2 className="mt-4 max-w-md text-5xl/[1.1] font-bold tracking-tight">
        Build skills through real work.
      </h2>

      <p className="mt-6 max-w-md text-lg/relaxed text-white/80">
        Practise, complete labs, build projects and take on challenges. Connect your learning to clear
        feedback and evidence you can carry into your Skill Passport.
      </p>

      <ol className="mt-10 flex max-w-md flex-col gap-4">
        {STEPS.map((step, index) => (
          <li key={step} className="flex items-center gap-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/15 text-sm font-bold">
              {index + 1}
            </span>
            <span className="text-white/90">{step}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
