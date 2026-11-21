using System.Net;
using SkillOS.Api.Shared.Response;
using Microsoft.AspNetCore.Http.HttpResults;
using ErrorOr;

namespace SkillOS.Api.Shared;

/// <summary>
/// Converts ErrorOr results to typed HTTP results. Validation → 400, Conflict → 409, NotFound → 404,
/// Unauthorized → 401, Forbidden → 403, Failure → 500.
/// </summary>
public static class ResponseHandler
{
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
                ErrorType.Conflict     => TypedResults.Conflict(errorResponse),
                ErrorType.Unauthorized => TypedResults.Json(errorResponse, statusCode: StatusCodes.Status401Unauthorized),
                ErrorType.Forbidden    => TypedResults.Json(errorResponse, statusCode: StatusCodes.Status403Forbidden),
                ErrorType.Failure      => TypedResults.Json(errorResponse, statusCode: StatusCodes.Status500InternalServerError),
                _                      => TypedResults.BadRequest(errorResponse)
            };
        }

        return TypedResults.NoContent();
    }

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
