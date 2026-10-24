import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { isApiError } from "@/services/errors";

/**
 * Maps an `ApiError`'s field-level validation messages onto a react-hook-form instance.
 *
 * `propertyName` arrives camelCase — FastEndpoints applies the JSON naming policy, not the PascalCase
 * C# property name — which is why `fields` can simply be the form's own field names; see the note in
 * `services/errors.ts`. Only the first message per field is applied, matching what every hand-written
 * form in this codebase did before this helper existed (`register-form.tsx`, `cta-form.tsx`).
 *
 * A non-`ApiError` throw (a network failure, an aborted request) is a no-op — there is no per-field
 * detail to place, only the banner text `getErrorMessage` produces separately. Call that alongside
 * this rather than folding it in here, since callers sometimes need to branch on specific error codes
 * (a taken email, an expired proof) before falling through to the generic field loop this covers.
 */
export function applyApiFieldErrors<TFieldValues extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<TFieldValues>,
  fields: readonly Path<TFieldValues>[],
): void {
  if (!isApiError(error)) return;

  for (const field of fields) {
    const [first] = error.fieldErrors[field] ?? [];
    if (first) setError(field, { message: first });
  }
}
