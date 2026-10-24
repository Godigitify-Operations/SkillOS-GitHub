using ErrorOr;
using Microsoft.Extensions.Localization;

namespace SkillOS.Api.Shared.Errors;

/// <summary>
/// Centralized error registry for creating localized ErrorOr errors
/// </summary>
public static class ErrorRegistry
{
    /// <summary>
    /// Creates a NotFound error with localized message
    /// </summary>
    public static Error NotFound(string errorCode, IStringLocalizer localizer, params object[] args)
    {
        var message = localizer[errorCode, args];
        return Error.NotFound(errorCode, message);
    }

    /// <summary>
    /// Creates a Validation error with localized message
    /// </summary>
    public static Error Validation(string errorCode, IStringLocalizer localizer, params object[] args)
    {
        var message = localizer[errorCode, args];
        return Error.Validation(errorCode, message);
    }

    /// <summary>
    /// Creates a Conflict error with localized message
    /// </summary>
    public static Error Conflict(string errorCode, IStringLocalizer localizer, params object[] args)
    {
        var message = localizer[errorCode, args];
        return Error.Conflict(errorCode, message);
    }

    /// <summary>
    /// Creates an Unauthorized error with localized message
    /// </summary>
    public static Error Unauthorized(string errorCode, IStringLocalizer localizer, params object[] args)
    {
        var message = localizer[errorCode, args];
        return Error.Unauthorized(errorCode, message);
    }

    /// <summary>
    /// Creates a Forbidden error with localized message
    /// </summary>
    public static Error Forbidden(string errorCode, IStringLocalizer localizer, params object[] args)
    {
        var message = localizer[errorCode, args];
        return Error.Forbidden(errorCode, message);
    }

    /// <summary>
    /// Creates an Internal/Failure error with localized message
    /// </summary>
    public static Error Internal(string errorCode, IStringLocalizer localizer, params object[] args)
    {
        var message = localizer[errorCode, args];
        return Error.Failure(errorCode, message);
    }

    /// <summary>
    /// Creates a custom error with specified type and localized message
    /// </summary>
    public static Error Custom(ErrorType errorType, string errorCode, IStringLocalizer localizer, params object[] args)
    {
        var message = localizer[errorCode, args];   
        return Error.Custom((int)errorType, errorCode, message);
    }
}

