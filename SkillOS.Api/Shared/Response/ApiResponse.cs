using System.Net;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Shared;

/// <summary>
/// Standard API response wrapper for all endpoints
/// </summary>
/// <typeparam name="T">Type of data being returned</typeparam>
public class ApiResponse<T>
{
    public HttpStatusCode StatusCode { get; set; }
    public string Message { get; set; } = string.Empty;
    public T? Data { get; set; }
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;

    public ApiResponse()
    {
    }

    public ApiResponse(HttpStatusCode statusCode, string message, T? data = default)
    {
        StatusCode = statusCode;
        Message = message;
        Data = data;
    }

    public ApiResponse(HttpStatusCode statusCode, string message, List<SkillOSError> errors)
    {
        StatusCode = statusCode;
        Message = message;
    }
}

