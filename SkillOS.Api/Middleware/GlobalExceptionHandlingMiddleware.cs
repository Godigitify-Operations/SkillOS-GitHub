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

public class GlobalExceptionHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<GlobalExceptionHandlingMiddleware> _logger;
    
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        AllowDuplicateProperties = false,
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        DefaultIgnoreCondition = JsonIgnoreCondition.Never,
        WriteIndented = true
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
            // The client went away (e.g. a superseded search): answer 499 quietly, not a 500.
            _logger.LogDebug("Request {Method} {Path} was cancelled by the client.",
                context.Request.Method, context.Request.Path);

            if (!context.Response.HasStarted)
                context.Response.StatusCode = 499;
        }
        catch (Exception ex)
        {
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
            case BadHttpRequestException badHttpEx when badHttpEx.StatusCode == StatusCodes.Status413PayloadTooLarge:
                response = HandlePayloadTooLargeException(localizer);
                break;
            case InvalidDataException invalidDataEx when invalidDataEx.Message.Contains("length limit", StringComparison.OrdinalIgnoreCase):
                response = HandlePayloadTooLargeException(localizer);
                break;
            case BadHttpRequestException badHttpEx:
                response = HandleBadHttpRequestException(badHttpEx, localizer);
                break;
            default:
                response = HandleGenericException(exception, localizer);
                break;
        }

        if (IsUniqueViolation(exception))
        {
            // A lost race, not a fault: one line, no stack. The constraint name is logged, never returned.
            _logger.LogWarning(
                "Unique violation ({Constraint}) on {Method} {Path}; returning 409.",
                (exception.InnerException as PostgresException)?.ConstraintName,
                context.Request.Method, context.Request.Path);
        }
        else if (exception.GetType() != typeof(ValidationException))
        {
            var serviceMethodInfo = GetServiceMethodInfo(exception);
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
    /// SQLSTATE 23505: two requests passed a handler's pre-check and the loser lands here as 409.
    /// Handlers that need a different answer catch it themselves.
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

    private ApiErrorResponse HandlePayloadTooLargeException(IStringLocalizer localizer)
    {
        var error = new SkillOSError
        {
            ErrorCode = ErrorCodes.System.PayloadTooLarge,
            ErrorMessage = localizer[ErrorCodes.System.PayloadTooLarge]
        };

        return new ApiErrorResponse(HttpStatusCode.RequestEntityTooLarge, "Request payload too large", new List<SkillOSError> { error });
    }

    private ApiErrorResponse HandleBadHttpRequestException(BadHttpRequestException badHttpEx, IStringLocalizer localizer)
    {
        var error = new SkillOSError
        {
            ErrorCode = ErrorCodes.Validation.InvalidRequest,
            ErrorMessage = localizer[ErrorCodes.Validation.InvalidRequest]
        };

        return new ApiErrorResponse((HttpStatusCode)badHttpEx.StatusCode, badHttpEx.Message, new List<SkillOSError> { error });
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
