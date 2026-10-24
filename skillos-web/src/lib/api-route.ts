import { NextResponse, type NextRequest } from "next/server";
import { StatusCodes } from "http-status-codes";
import type { ZodType } from "zod";
import { ApiError } from "@/services/errors";

/**
 * The shape every JSON route handler in `app/api/auth/` has: validate the body, call the .NET API,
 * turn an `ApiError` back into a response.
 *
 * It exists because the third copy of that try/catch was where the first divergence would have
 * appeared — and the divergence that matters is silent: a handler that lets an `ApiError` escape
 * answers a 500 with a Next.js stack page, throwing away the API's localized message and its error
 * code, which is the only thing the client can react to.
 *
 * `app/api/auth/signin/route.ts` predates this and still hand-rolls the same steps. It is left alone
 * on purpose: it needs two different messages for a malformed body and a failed schema, and the
 * distinction is worth more on the credential route than the shared helper is.
 */
export async function jsonRoute<TBody>(
  req: NextRequest,
  schema: ZodType<TBody>,
  /**
   * Shown when the body is not JSON or does not match the schema.
   *
   * Say what the route needs, not what was wrong with what it got. This validation is a guard
   * against a malformed request, not the user-facing one — a real caller has already been through
   * the form's own rules, so anything reaching here is a bug or a hand-written request.
   */
  invalidMessage: string,
  run: (body: TBody) => Promise<NextResponse>,
): Promise<NextResponse> {
  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return invalid(invalidMessage);
  }

  const parsed = schema.safeParse(payload);
  if (!parsed.success) return invalid(invalidMessage);

  try {
    return await run(parsed.data);
  } catch (error) {
    if (error instanceof ApiError) {
      // `code` is what the client branches on (VERIF_006, USER_002 …); `message` is already
      // localized by the API's IStringLocalizer, so it is shown verbatim rather than reworded here.
      return NextResponse.json({ message: error.message, code: error.code }, { status: httpStatus(error) });
    }
    // Anything else is a bug in this app, not an answer from the API. Let it reach the error
    // boundary with its stack rather than laundering it into a tidy 500.
    throw error;
  }
}

function invalid(message: string): NextResponse {
  return NextResponse.json({ message }, { status: StatusCodes.BAD_REQUEST });
}

/**
 * `NextResponse.json` throws a RangeError on a status below 200, and `ApiError.status` is 0 when the
 * request never reached a server. The server transport maps that case to 503 already — this is the
 * belt to its braces, and 502 is the honest answer for it: we are the gateway that could not reach
 * the API.
 */
function httpStatus(error: ApiError): number {
  return error.status >= 200 ? error.status : StatusCodes.BAD_GATEWAY;
}
