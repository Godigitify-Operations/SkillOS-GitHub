import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonScreen } from "@/components/shared/skeleton-screen";
import { cn } from "@/lib/utils";
import { CONTROL } from "../constants";

/**
 * The placeholder that stands in for `<SignInForm>` and `<RegisterForm>` inside `<AuthShell>`.
 *
 * ## This one is not about slow data — it is what the first paint looks like
 *
 * Both auth routes are statically prerendered, and both forms read the query string
 * (`next` on sign-in, `authError` on register, through `<SocialSignIn>`). `useSearchParams()` cannot
 * be resolved at build time, so React renders the Suspense fallback into the prerendered HTML and
 * swaps the form in on the client. The fallback used to be `null`: the artwork, the logo, the
 * heading and the subtitle arrived as HTML, and then the right-hand column was **empty** until the
 * bundle loaded and hydrated. On a phone on a slow connection that is a sign-in page with no sign-in
 * on it — and the fields then appear all at once and push the footer link down.
 *
 * So this draws the column at its real height. Nothing here is waiting on a request; it is waiting
 * on JavaScript, which is exactly the wait a static page is supposed to be able to ride out.
 *
 * ## Sizing comes from `CONTROL`, geometry is repeated on purpose
 *
 * The gaps are `CONTROL`'s own classes, so the rhythm cannot drift from the form's. The control
 * *shape* — `--auth-control` tall, `rounded-2xl` — is written out instead of reusing `CONTROL.field`,
 * because that class also carries `bg-surface-subtle`, and a placeholder painted in the field's own
 * fill colour reads as an empty form rather than as a loading one.
 *
 * Like every `.auth-fit` consumer these resolve against variables published by `<AuthShell>`, and
 * each carries the design value as its fallback — an undefined variable would otherwise invalidate
 * the whole declaration and collapse the field to nothing. See `../constants.ts`.
 */

/** Height and radius of a field, a button, or their placeholder. Mirrors `CONTROL.field`. */
const CONTROL_SHAPE = "h-[var(--auth-control,3.375rem)] w-full rounded-2xl";

interface Props {
  /**
   * How many label-and-control pairs the real form draws — 2 on sign-in, 5 on register. Passed in
   * rather than inferred from a `variant`, because the number IS the difference: everything else on
   * the two screens is the same block in the same order.
   */
  fields: number;
  /**
   * Index of the field whose label row carries an action on its right — sign-in's "Forgot
   * password?", on the password field. It is not decoration: `<Field>` lays that row out as
   * `items-center justify-between`, so the taller of the two decides the row's height, and a label
   * row with an action is 20px against a plain one's 14px.
   */
  labelActionAt?: number;
  /**
   * Draws the line under the submit button. Register has one — "Verify your email address to
   * continue", shown while the button is disabled, which is the state that form opens in — and
   * sign-in has none.
   *
   * There is deliberately no counterpart for register's password strength meter: `PasswordStrength`
   * returns `null` for an empty value, so the real form has no meter on its first paint either.
   * Reserving space for it would create the shift this component exists to avoid.
   */
  showButtonHint?: boolean;
}

export function AuthFormSkeleton({ fields, labelActionAt, showButtonHint }: Props) {
  return (
    <SkeletonScreen
      label="Loading the form"
      className={cn("flex flex-col", CONTROL.block_gap)}
    >
      <div className={cn("flex flex-col", CONTROL.form_gap)}>
        {Array.from({ length: fields }, (_, index) => (
          <div key={index} className={cn("flex flex-col", CONTROL.field_gap)}>
            {/* The label row. `h-3.5` is the label's own 14px line box; the action beside it is a
                text-sm button at 20px, and it is what sets the row's height when present. */}
            <div className="flex items-center justify-between gap-3">
              <Skeleton className="h-3.5 w-28" />
              {labelActionAt === index && <Skeleton className="h-5 w-32" />}
            </div>
            <Skeleton className={CONTROL_SHAPE} />
          </div>
        ))}

        <div className="flex flex-col gap-2">
          <Skeleton className={CONTROL_SHAPE} />
          {/* `h-4` — the hint is `text-xs`, whose line box is 16px. */}
          {showButtonHint && <Skeleton className="h-4 w-56 self-center" />}
        </div>
      </div>

      {/* The federated block: the "or continue with" rule, then the Google button. */}
      <div className="flex flex-col gap-[calc(var(--auth-u,1rem)*1.4)]">
        <div className="flex items-center gap-4">
          <Skeleton className="h-px flex-1 rounded-none" />
          {/* `h-5`, not `h-4`: "or continue with" is text-sm, whose 20px line box is what makes this
              row 20px tall. Every text line below is sized the same way. */}
          <Skeleton className="h-5 w-32 shrink-0" />
          <Skeleton className="h-px flex-1 rounded-none" />
        </div>
        <Skeleton className={CONTROL_SHAPE} />
      </div>

      {/* The "New to SkillOS? / Already have an account?" line. */}
      <Skeleton className="h-5 w-64 max-w-full self-center" />
    </SkeletonScreen>
  );
}
