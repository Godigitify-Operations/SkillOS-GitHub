using System;
using System.Net;

namespace SkillOS.Api.Shared.Response;

public class ApiErrorResponse
{
    public HttpStatusCode StatusCode { get; set; }
    public string? Message { get; set; }
    public List<SkillOSError> Errors { get; set; } = new List<SkillOSError>();
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;

    public ApiErrorResponse(HttpStatusCode statusCode, List<SkillOSError> errors)
    {
        StatusCode = statusCode;
        Errors = errors;
    }

    public ApiErrorResponse(HttpStatusCode statusCode, string message, List<SkillOSError> errors)
    {
        StatusCode = statusCode;
        Message = message;
        Errors = errors;
    }

    public ApiErrorResponse(HttpStatusCode statusCode, string message)
    {
        StatusCode = statusCode;
        Message = message;
    }
}
