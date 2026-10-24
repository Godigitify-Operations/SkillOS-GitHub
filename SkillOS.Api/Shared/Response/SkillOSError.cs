using System;

namespace SkillOS.Api.Shared.Response;

/// <summary>
/// Validation error details with error code support
/// </summary>
public class SkillOSError
{
    public string ErrorCode { get; set; } = string.Empty;
    public string? PropertyName { get; set; } = string.Empty;
    public string ErrorMessage { get; set; } = string.Empty;
    public object? AttemptedValue { get; set; }

    public SkillOSError()
    {
    }

    public SkillOSError(string errorCode, string errorMessage)
    {
        ErrorCode = errorCode;
        ErrorMessage = errorMessage;
    }

    public SkillOSError(string errorCode, string propertyName, string errorMessage, object? attemptedValue = null)
    {
        ErrorCode = errorCode;
        PropertyName = propertyName;
        ErrorMessage = errorMessage;
        AttemptedValue = attemptedValue;
    }

    // Backward compatibility constructor
    public SkillOSError(string propertyName, string errorMessage, object? attemptedValue = null)
    {
        ErrorCode = string.Empty;
        PropertyName = propertyName;
        ErrorMessage = errorMessage;
        AttemptedValue = attemptedValue;
    }
}
