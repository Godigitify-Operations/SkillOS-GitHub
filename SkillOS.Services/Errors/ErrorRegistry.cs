using ErrorOr;
using Microsoft.Extensions.Localization;

namespace SkillOS.Api.Shared.Errors;

/// <summary>Builds localized ErrorOr errors.</summary>
public static class ErrorRegistry
{
    public static Error NotFound(string errorCode, IStringLocalizer localizer, params object[] args)
    {
        var message = localizer[errorCode, args];
        return Error.NotFound(errorCode, message);
    }

    public static Error Validation(string errorCode, IStringLocalizer localizer, params object[] args)
    {
        var message = localizer[errorCode, args];
        return Error.Validation(errorCode, message);
    }

    public static Error Conflict(string errorCode, IStringLocalizer localizer, params object[] args)
    {
        var message = localizer[errorCode, args];
        return Error.Conflict(errorCode, message);
    }

    public static Error Unauthorized(string errorCode, IStringLocalizer localizer, params object[] args)
    {
        var message = localizer[errorCode, args];
        return Error.Unauthorized(errorCode, message);
    }

    public static Error Forbidden(string errorCode, IStringLocalizer localizer, params object[] args)
    {
        var message = localizer[errorCode, args];
        return Error.Forbidden(errorCode, message);
    }

    public static Error Internal(string errorCode, IStringLocalizer localizer, params object[] args)
    {
        var message = localizer[errorCode, args];
        return Error.Failure(errorCode, message);
    }

    public static Error Custom(ErrorType errorType, string errorCode, IStringLocalizer localizer, params object[] args)
    {
        var message = localizer[errorCode, args];   
        return Error.Custom((int)errorType, errorCode, message);
    }
}

