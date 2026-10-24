using System.Net;
using SkillOS.Api.Shared.Response;
using Microsoft.AspNetCore.Http.HttpResults;
using ErrorOr;

namespace SkillOS.Api.Shared;

/// <summary>
/// Centralized response handler for all API endpoints that process ErrorOr results.
///
/// This class provides methods to handle ErrorOr results from command/query handlers and convert them
/// to appropriate HTTP responses based on the error type and success scenario.
///
/// Usage Examples:
///
/// 1. For GET operations (returns Ok with data):
///    return ResponseHandler.ProcessErrorOrOk(result);
///
/// 2. For POST operations (returns Created with location):
///    return ResponseHandler.ProcessErrorOrCreated(result, "/api/users");
///
/// 3. For POST operations with dynamic location:
///    return ResponseHandler.ProcessErrorOrCreated(result, $"/api/users/{result.Value.Id}");
///
/// 4. For DELETE operations (returns NoContent):
///    return ResponseHandler.ProcessErrorOrNoContent(result);
///
/// 5. For async operations (returns Accepted):
///    return ResponseHandler.ProcessErrorOrAccepted(result);
///
/// 6. For custom responses:
///    return ResponseHandler.ProcessErrorOrResult(result, data =>
///        TypedResults.Ok(new { message = "Custom response", data = data }));
///
/// Error Mapping:
/// - Validation errors -> 400 Bad Request
/// - Conflict errors -> 409 Conflict
/// - NotFound errors -> 404 Not Found
/// - Unauthorized errors -> 401 Unauthorized
/// - Forbidden errors -> 403 Forbidden
/// - Failure errors -> 500 Internal Server Error
/// </summary>
public static class ResponseHandler
{
    /// <summary>
    /// Processes an ErrorOr result and returns Created response for successful results
    /// </summary>
    /// <typeparam name="T">The success data type</typeparam>
    /// <param name="result">The ErrorOr result from command handler</param>
    /// <param name="location">The location header for the created resource</param>
    /// <returns>Created response or appropriate error response</returns>
    public static Results<Created<ApiResponse<T>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>> ProcessErrorOrCreated<T>(
        ErrorOr<T> result,
        string location,
        string message = "Resource created successfully")
    {
        if (result.IsError)
        {
            var firstError = result.FirstError;
            var errorResponse = CreateErrorResponse(result.Errors);

            return firstError.Type switch
            {
                ErrorType.Validation   => TypedResults.BadRequest(errorResponse),
                ErrorType.Conflict     => TypedResults.Conflict(errorResponse),
                ErrorType.NotFound     => TypedResults.NotFound(errorResponse),
                ErrorType.Unauthorized => TypedResults.Json(errorResponse, statusCode: StatusCodes.Status401Unauthorized),
                ErrorType.Forbidden    => TypedResults.Json(errorResponse, statusCode: StatusCodes.Status403Forbidden),
                ErrorType.Failure      => TypedResults.Json(errorResponse, statusCode: StatusCodes.Status500InternalServerError),
                _                      => TypedResults.BadRequest(errorResponse)
            };
        }

        var apiResponse = new ApiResponse<T>(HttpStatusCode.Created, message, result.Value);
        return TypedResults.Created(location, apiResponse);
    }

    /// <summary>
    /// Processes an ErrorOr result and returns Ok response for successful results
    /// </summary>
    /// <typeparam name="T">The success data type</typeparam>
    /// <param name="result">The ErrorOr result from command handler</param>
    /// <returns>Ok response or appropriate error response</returns>
    public static Results<Ok<ApiResponse<T>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>> ProcessErrorOrOk<T>(
        ErrorOr<T> result,
        string message = "Operation completed successfully")
    {
        if (result.IsError)
        {
            var firstError = result.FirstError;
            var errorResponse = CreateErrorResponse(result.Errors);

            return firstError.Type switch
            {
                ErrorType.Validation   => TypedResults.BadRequest(errorResponse),
                ErrorType.NotFound     => TypedResults.NotFound(errorResponse),
                ErrorType.Unauthorized => TypedResults.Json(errorResponse, statusCode: StatusCodes.Status401Unauthorized),
                ErrorType.Forbidden    => TypedResults.Json(errorResponse, statusCode: StatusCodes.Status403Forbidden),
                ErrorType.Failure      => TypedResults.Json(errorResponse, statusCode: StatusCodes.Status500InternalServerError),
                _                      => TypedResults.BadRequest(errorResponse)
            };
        }

        return TypedResults.Ok(new ApiResponse<T>(HttpStatusCode.OK, message, result.Value));
    }

    /// <summary>
    /// Processes an ErrorOr result and returns Ok response for successful results (with Conflict variant)
    /// </summary>
    /// <typeparam name="T">The success data type</typeparam>
    /// <param name="result">The ErrorOr result from command handler</param>
    /// <returns>Ok response or appropriate error response including 409 Conflict</returns>
    public static Results<Ok<ApiResponse<T>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>> ProcessErrorOrOkWithConflict<T>(
        ErrorOr<T> result,
        string message = "Operation completed successfully")
    {
        if (result.IsError)
        {
            var firstError = result.FirstError;
            var errorResponse = CreateErrorResponse(result.Errors);

            return firstError.Type switch
            {
                ErrorType.Validation   => TypedResults.BadRequest(errorResponse),
                ErrorType.Conflict     => TypedResults.Conflict(errorResponse),
                ErrorType.NotFound     => TypedResults.NotFound(errorResponse),
                ErrorType.Unauthorized => TypedResults.Json(errorResponse, statusCode: StatusCodes.Status401Unauthorized),
                ErrorType.Forbidden    => TypedResults.Json(errorResponse, statusCode: StatusCodes.Status403Forbidden),
                ErrorType.Failure      => TypedResults.Json(errorResponse, statusCode: StatusCodes.Status500InternalServerError),
                _                      => TypedResults.BadRequest(errorResponse)
            };
        }

        return TypedResults.Ok(new ApiResponse<T>(HttpStatusCode.OK, message, result.Value));
    }

    /// <summary>
    /// Processes an ErrorOr result and returns NoContent response for successful results
    /// </summary>
    /// <typeparam name="T">The success data type</typeparam>
    /// <param name="result">The ErrorOr result from command handler</param>
    /// <returns>NoContent response or appropriate error response</returns>
    public static Results<NoContent, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>> ProcessErrorOrNoContent<T>(
        ErrorOr<T> result)
    {
        if (result.IsError)
        {
            var firstError = result.FirstError;
            var errorResponse = CreateErrorResponse(result.Errors);

            return firstError.Type switch
            {
                ErrorType.Validation   => TypedResults.BadRequest(errorResponse),
                ErrorType.NotFound     => TypedResults.NotFound(errorResponse),
                // Without this a Conflict fell through to the default and went out as 400, while
                // CreateErrorResponse still stamped 409 into the envelope — the body and the wire
                // disagreeing, on a method whose Results<> union promises Conflict.
                ErrorType.Conflict     => TypedResults.Conflict(errorResponse),
                ErrorType.Unauthorized => TypedResults.Json(errorResponse, statusCode: StatusCodes.Status401Unauthorized),
                ErrorType.Forbidden    => TypedResults.Json(errorResponse, statusCode: StatusCodes.Status403Forbidden),
                ErrorType.Failure      => TypedResults.Json(errorResponse, statusCode: StatusCodes.Status500InternalServerError),
                _                      => TypedResults.BadRequest(errorResponse)
            };
        }

        return TypedResults.NoContent();
    }

    /// <summary>
    /// Processes an ErrorOr result and returns NoContent response for successful results (no Conflict variant)
    /// </summary>
    /// <typeparam name="T">The success data type</typeparam>
    /// <param name="result">The ErrorOr result from command handler</param>
    /// <returns>NoContent response or appropriate error response</returns>
    public static Results<NoContent, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>> ProcessErrorOrNoContentWithoutConflict<T>(
        ErrorOr<T> result)
    {
        if (result.IsError)
        {
            var firstError = result.FirstError;
            var errorResponse = CreateErrorResponse(result.Errors);

            return firstError.Type switch
            {
                ErrorType.Validation   => TypedResults.BadRequest(errorResponse),
                ErrorType.NotFound     => TypedResults.NotFound(errorResponse),
                ErrorType.Unauthorized => TypedResults.Json(errorResponse, statusCode: StatusCodes.Status401Unauthorized),
                ErrorType.Forbidden    => TypedResults.Json(errorResponse, statusCode: StatusCodes.Status403Forbidden),
                ErrorType.Failure      => TypedResults.Json(errorResponse, statusCode: StatusCodes.Status500InternalServerError),
                _                      => TypedResults.BadRequest(errorResponse)
            };
        }

        return TypedResults.NoContent();
    }

    /// <summary>
    /// Processes an ErrorOr result and returns Accepted response for successful results
    /// </summary>
    /// <typeparam name="T">The success data type</typeparam>
    /// <param name="result">The ErrorOr result from command handler</param>
    /// <returns>Accepted response or appropriate error response</returns>
    public static Results<Accepted, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>> ProcessErrorOrAccepted<T>(
    ErrorOr<T> result)
    {
        if (result.IsError)
        {
            var firstError = result.FirstError;
            var errorResponse = CreateErrorResponse(result.Errors);

            return firstError.Type switch
            {
                ErrorType.Validation   => TypedResults.BadRequest(errorResponse),
                ErrorType.NotFound     => TypedResults.NotFound(errorResponse),
                ErrorType.Unauthorized => TypedResults.Json(errorResponse, statusCode: StatusCodes.Status401Unauthorized),
                ErrorType.Forbidden    => TypedResults.Json(errorResponse, statusCode: StatusCodes.Status403Forbidden),
                ErrorType.Conflict     => TypedResults.Conflict(errorResponse),
                ErrorType.Failure      => TypedResults.Json(errorResponse, statusCode: StatusCodes.Status500InternalServerError),
                _                      => TypedResults.BadRequest(errorResponse)
            };
        }

        return TypedResults.Accepted(string.Empty);
    }

    /// <summary>
    /// Creates an ApiErrorResponse from an ErrorOr error
    /// </summary>
    /// <param name="error">The error from ErrorOr</param>
    /// <returns>ApiErrorResponse with appropriate HTTP status code</returns>
    private static ApiErrorResponse CreateErrorResponse(List<Error> errors)
    {
        var firstError = errors.FirstOrDefault();
        var statusCode = firstError.Type switch
        {
            ErrorType.Unauthorized => HttpStatusCode.Unauthorized,
            ErrorType.Forbidden    => HttpStatusCode.Forbidden,
            ErrorType.NotFound     => HttpStatusCode.NotFound,
            ErrorType.Conflict     => HttpStatusCode.Conflict,
            ErrorType.Failure      => HttpStatusCode.InternalServerError,
            _                      => HttpStatusCode.BadRequest
        };
        return new ApiErrorResponse(statusCode, message: "An error occurred while processing your request", errors.Select(error => new SkillOSError(error.Code, error.Description)).ToList());
    }
}
