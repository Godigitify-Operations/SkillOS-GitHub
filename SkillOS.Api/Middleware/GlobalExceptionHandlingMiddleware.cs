using System.Net;
using System.Text.Json;
using System.Text.Json.Serialization;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Services.Errors;
using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using Npgsql;
using System.Diagnostics;
using System.Reflection;

namespace SkillOS.Api.Middleware;

/// <summary>
/// Global exception handling middleware with FluentValidation support and localization
/// </summary>
public class GlobalExceptionHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<GlobalExceptionHandlingMiddleware> _logger;
    
    // .NET 10 strict serialization preset for security and consistency
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        AllowDuplicateProperties = false, // Prevents duplicate key security vulnerabilities
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        DefaultIgnoreCondition = JsonIgnoreCondition.Never,
        WriteIndented = true // Better readability for error responses
    };

    public GlobalExceptionHandlingMiddleware(RequestDelegate next, ILogger<GlobalExceptionHandlingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (OperationCanceledException) when (context.RequestAborted.IsCancellationRequested)
        {
            // The client went away (e.g. a debounced search superseded by the next keystroke). This is a
            // normal client-cancelled request, not a server fault — log it quietly and return 499 (Client
            // Closed Request) instead of surfacing it as a 500/Critical error. Nothing is written to the
            // (already-aborted) response body.
            _logger.LogDebug("Request {Method} {Path} was cancelled by the client.",
                context.Request.Method, context.Request.Path);

            if (!context.Response.HasStarted)
                context.Response.StatusCode = 499;
        }
        catch (Exception ex)
        {
            // Resolve IStringLocalizer from request scope
            var localizer = context.RequestServices.GetRequiredService<IStringLocalizer>();
            await HandleExceptionAsync(context, ex, localizer);
        }
    }

    private async Task HandleExceptionAsync(HttpContext context, Exception exception, IStringLocalizer localizer)
    {
        context.Response.ContentType = "application/json";
        ApiErrorResponse response;

        switch (exception)
        {
            case ValidationException validationEx:
                response = HandleValidationException(validationEx, localizer);
                break;
            case var _ when IsUniqueViolation(exception):
                response = HandleUniqueViolation(localizer);
                break;
            case ArgumentNullException argNullEx:
                response = HandleArgumentNullException(argNullEx, localizer);
                break;
            case ArgumentException argEx:
                response = HandleArgumentException(argEx, localizer);
                break;
            case InvalidOperationException invalidOpEx:
                response = HandleInvalidOperationException(invalidOpEx, localizer);
                break;
            case TimeoutException timeoutEx:
                response = HandleTimeoutException(timeoutEx, localizer);
                break;
            default:
                response = HandleGenericException(exception, localizer);
                break;
        }

        if (IsUniqueViolation(exception))
        {
            // An expected outcome of a lost race, not a fault: one line, no stack, and not Critical.
            // The constraint name goes to the log only — it names schema, so it never reaches the caller.
            _logger.LogWarning(
                "Unique violation ({Constraint}) on {Method} {Path}; returning 409.",
                (exception.InnerException as PostgresException)?.ConstraintName,
                context.Request.Method, context.Request.Path);
        }
        else if (exception.GetType() != typeof(ValidationException))
        {
            // Get service method information for logging
            var serviceMethodInfo = GetServiceMethodInfo(exception);
            // Log the exception with comprehensive details
            LogException(exception, serviceMethodInfo, context);
        }

        context.Response.StatusCode = (int)response.StatusCode;

        var jsonResponse = JsonSerializer.Serialize(response, JsonOptions);

        await context.Response.WriteAsync(jsonResponse);
    }

    private ApiErrorResponse HandleValidationException(ValidationException validationEx, IStringLocalizer localizer)
    {
        var errors = validationEx.Errors.Select(error => new SkillOSError
        {
            ErrorCode = GetValidationErrorCode(error),
            PropertyName = error.PropertyName,
            ErrorMessage = GetLocalizedValidationMessage(error, localizer),
            AttemptedValue = error.AttemptedValue
        }).ToList();

        return new ApiErrorResponse(HttpStatusCode.BadRequest, "Validation failed", errors);
    }

    /// <summary>
    /// A write hit a unique index (SQLSTATE 23505). A handler's pre-check reads then writes, so two
    /// concurrent requests can both pass it and the loser lands here — in every feature, not just the
    /// one that happened to notice. Handlers that must answer something other than 409 for a duplicate
    /// (an idempotent subscribe returns the existing row) catch it themselves before it gets this far.
    /// </summary>
    private static bool IsUniqueViolation(Exception exception) =>
        exception is DbUpdateException { InnerException: PostgresException { SqlState: PostgresErrorCodes.UniqueViolation } };

    private ApiErrorResponse HandleUniqueViolation(IStringLocalizer localizer)
    {
        var error = new SkillOSError
        {
            ErrorCode = ErrorCodes.System.DuplicateRecord,
            ErrorMessage = localizer[ErrorCodes.System.DuplicateRecord]
        };

        return new ApiErrorResponse(HttpStatusCode.Conflict, "Duplicate record", new List<SkillOSError> { error });
    }

    private ApiErrorResponse HandleArgumentNullException(ArgumentNullException argNullEx, IStringLocalizer localizer)
    {
        var error = new SkillOSError
        {
            ErrorCode = ErrorCodes.Validation.Required,
            PropertyName = argNullEx.ParamName ?? "Parameter",
            ErrorMessage = localizer[ErrorCodes.Validation.Required, argNullEx.ParamName ?? "Parameter"]
        };

        return new ApiErrorResponse(HttpStatusCode.BadRequest, "Invalid parameter", new List<SkillOSError> { error });
    }

    private ApiErrorResponse HandleArgumentException(ArgumentException argEx, IStringLocalizer localizer)
    {
        var error = new SkillOSError
        {
            ErrorCode = ErrorCodes.Validation.InvalidFormat,
            PropertyName = argEx.ParamName ?? "Parameter",
            ErrorMessage = argEx.Message
        };

        return new ApiErrorResponse(HttpStatusCode.BadRequest, "Invalid argument", new List<SkillOSError> { error });
    }

    private ApiErrorResponse HandleInvalidOperationException(InvalidOperationException invalidOpEx, IStringLocalizer localizer)
    {
        var error = new SkillOSError
        {
            ErrorCode = ErrorCodes.System.InternalError,
            ErrorMessage = invalidOpEx.Message
        };

        return new ApiErrorResponse(HttpStatusCode.BadRequest, "Invalid operation", new List<SkillOSError> { error });
    }

    private ApiErrorResponse HandleTimeoutException(TimeoutException timeoutEx, IStringLocalizer localizer)
    {
        var error = new SkillOSError
        {
            ErrorCode = ErrorCodes.System.ServiceUnavailable,
            ErrorMessage = localizer[ErrorCodes.System.ServiceUnavailable]
        };

        return new ApiErrorResponse(HttpStatusCode.RequestTimeout, "Request timed out", new List<SkillOSError> { error });
    }

    private ApiErrorResponse HandleGenericException(Exception exception, IStringLocalizer localizer)
    {
        var error = new SkillOSError
        {
            ErrorCode = ErrorCodes.System.InternalError,
            ErrorMessage = localizer[ErrorCodes.System.InternalError]
        };

        return new ApiErrorResponse(HttpStatusCode.InternalServerError, "An unexpected error occurred", new List<SkillOSError> { error });
    }

    private string GetValidationErrorCode(FluentValidation.Results.ValidationFailure error)
    {
        if (error.ErrorCode.StartsWith("VAL_", StringComparison.OrdinalIgnoreCase))
        {
            return error.ErrorCode;
        }

        return error.ErrorCode switch
        {
            "NotEmptyValidator" => ErrorCodes.Validation.Required,
            "MaximumLengthValidator" => ErrorCodes.Validation.MaxLength,
            "MinimumLengthValidator" => ErrorCodes.Validation.MinLength,
            "EmailValidator" => ErrorCodes.Validation.InvalidEmail,
            "PhoneValidator" or "MatchesValidator" => ErrorCodes.Validation.InvalidPhone,
            "LessThanValidator" or "GreaterThanValidator" => ErrorCodes.Validation.InvalidRange,
            "DateTimeValidator" => ErrorCodes.Validation.InvalidDate,
            "GuidValidator" => ErrorCodes.Validation.InvalidGuid,
            "NumericValidator" => ErrorCodes.Validation.InvalidNumber,
            _ => ErrorCodes.Validation.InvalidFormat
        };
    }

    private string GetLocalizedValidationMessage(FluentValidation.Results.ValidationFailure error, IStringLocalizer localizer)
    {
        var errorCode = GetValidationErrorCode(error);

        return errorCode switch
        {
            ErrorCodes.Validation.Required => localizer[errorCode, localizer["FIELD_Generic"]],
            ErrorCodes.Validation.MaxLength => localizer[errorCode, localizer["FIELD_Generic"], error.FormattedMessagePlaceholderValues?.GetValueOrDefault("MaxLength", "N/A") ?? "N/A"],
            ErrorCodes.Validation.MinLength => localizer[errorCode, localizer["FIELD_Generic"], error.FormattedMessagePlaceholderValues?.GetValueOrDefault("MinLength", "N/A") ?? "N/A"],
            ErrorCodes.Validation.InvalidEmail => localizer[errorCode, localizer["FIELD_Generic"]],
            ErrorCodes.Validation.InvalidPhone => localizer[errorCode, localizer["FIELD_Generic"]],
            ErrorCodes.Validation.InvalidRange => localizer[errorCode, localizer["FIELD_Generic"]],
            ErrorCodes.Validation.InvalidDate => localizer[errorCode, localizer["FIELD_Generic"]],
            ErrorCodes.Validation.InvalidGuid => localizer[errorCode, localizer["FIELD_Generic"]],
            ErrorCodes.Validation.InvalidNumber => localizer[errorCode, localizer["FIELD_Generic"]],
            _ => error.ErrorMessage
        };
    }

    private void LogException(Exception exception, ServiceMethodInfo? serviceMethodInfo, HttpContext context)
    {
         var logMessage = $"Exception occurred in {serviceMethodInfo?.ServiceName}.{serviceMethodInfo?.MethodName} " +
                        $"(Line: {serviceMethodInfo?.LineNumber}, Column: {serviceMethodInfo?.ColumnNumber}) " +
                        $"for request {context.Request.Method} {context.Request.Path}";

        var exceptionDetails = new
        {
            ExceptionType = exception.GetType().Name,
            Message = exception.Message,
            StackTrace = exception.StackTrace,
            InnerException = exception.InnerException?.Message,
            InnerStackTrace = exception.InnerException?.StackTrace,
            ServiceMethod = serviceMethodInfo,
            RequestPath = context.Request.Path,
            RequestMethod = context.Request.Method,
            UserAgent = context.Request.Headers.UserAgent.ToString(),
            CorrelationId = context.TraceIdentifier
        };

        _logger.LogCritical(exception, "{LogMessage} | Details: {@ExceptionDetails}", logMessage, exceptionDetails);
    }

    private ServiceMethodInfo? GetServiceMethodInfo(Exception exception)
    {
        var stackTrace = new StackTrace(exception, true);
        var frame = stackTrace.GetFrames()?.FirstOrDefault(f =>
            f.GetMethod()?.DeclaringType?.Namespace?.StartsWith("SkillOS") == true &&
            !f.GetMethod()?.DeclaringType?.Namespace?.Contains("Middleware") == true);

        if (frame?.GetMethod() != null)
        {
            var method = frame.GetMethod();
            return new ServiceMethodInfo
            {
                ServiceName = method?.DeclaringType?.Name ?? "Unknown",
                MethodName = method?.Name ?? "Unknown",
                LineNumber = frame.GetFileLineNumber(),
                ColumnNumber = frame.GetFileColumnNumber(),
                Namespace = method?.DeclaringType?.Namespace ?? "Unknown"
            };
        }

        return null;
    }

    private class ServiceMethodInfo
    {
        public string ServiceName { get; set; } = string.Empty;
        public string MethodName { get; set; } = string.Empty;
        public int LineNumber { get; set; }
        public int ColumnNumber { get; set; }
        public string Namespace { get; set; } = string.Empty;
    }
}
