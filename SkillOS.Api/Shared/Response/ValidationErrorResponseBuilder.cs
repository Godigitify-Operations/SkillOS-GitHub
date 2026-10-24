using System.Net;
using FluentValidation.Results;

namespace SkillOS.Api.Shared.Response;

/// <summary>
/// Builds the response for FastEndpoints request-validation failures.
/// </summary>
/// <remarks>
/// Validation short-circuits before the handler runs, so it never reaches
/// <c>ResponseHandler</c> and would otherwise answer with the FastEndpoints built-in
/// <c>ErrorResponse</c> — which keys <c>errors</c> BY FIELD NAME instead of using the
/// <see cref="SkillOSError"/> array every other failure uses. One field name carrying two
/// different JSON types forces every client to branch on the shape before it can read an error.
///
/// Wired up in Program.cs via <c>c.Errors.ResponseBuilder</c>. Lives here rather than as a lambda
/// so the contract can be asserted in a test — see ValidationErrorResponseBuilderTests.
/// </remarks>
public static class ValidationErrorResponseBuilder
{
    public const string Message = "One or more validation errors occurred";

    /// <summary>
    /// Maps FluentValidation failures onto the standard error envelope. The per-field detail that
    /// the built-in shape carried in its dictionary keys is preserved in
    /// <see cref="SkillOSError.PropertyName"/>, so nothing is lost by normalizing.
    /// </summary>
    public static ApiErrorResponse Build(List<ValidationFailure> failures, int statusCode) => new(
        (HttpStatusCode)statusCode,
        Message,
        failures.Select(failure => new SkillOSError(
            // VAL_* when the rule was declared through LocalizedValidatorBase's helpers, which
            // attach WithErrorCode. A rule written as a bare RuleFor(...).NotEmpty() instead gets
            // FluentValidation's default — the validator name, e.g. "NotEmptyValidator" — and only
            // a hand-built failure leaves it null. LoginValidator is currently in that second group.
            failure.ErrorCode ?? string.Empty,
            // Arrives camelCase (`userName`): FastEndpoints applies the JSON naming policy to
            // property names before validation failures reach here.
            failure.PropertyName,
            failure.ErrorMessage,
            failure.AttemptedValue)).ToList());
}
