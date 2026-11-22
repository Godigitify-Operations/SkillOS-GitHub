using System.Net;
using FluentValidation.Results;

namespace SkillOS.Api.Shared.Response;

/// <summary>
/// Normalizes FastEndpoints validation failures to the standard <see cref="SkillOSError"/> array
/// (the built-in shape keys errors by field). Wired up in Program.cs.
/// </summary>
public static class ValidationErrorResponseBuilder
{
    public const string Message = "One or more validation errors occurred";

    public static ApiErrorResponse Build(List<ValidationFailure> failures, int statusCode) => new(
        (HttpStatusCode)statusCode,
        Message,
        failures.Select(failure => new SkillOSError(
            // VAL_* codes come from LocalizedValidatorBase helpers; a bare RuleFor(...) gets FluentValidation's
            // default code (e.g. "NotEmptyValidator"). LoginValidator is in that second group.
            failure.ErrorCode ?? string.Empty,
            // Already camelCase: FastEndpoints applies the JSON naming policy first.
            failure.PropertyName,
            failure.ErrorMessage,
            failure.AttemptedValue)).ToList());
}
