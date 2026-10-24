using System.Net;
using System.Text.Json;
using FluentValidation.Results;
using SkillOS.Api.Shared.Response;
using Xunit;

namespace SkillOS.Tests.Api;

/// <summary>
/// Pins the wire shape of the API's error envelope.
///
/// The frontend reads these bodies without a schema — `skillos-web/src/services/errors.ts`
/// branches on whether `errors` is an array. It was written when the API had THREE error shapes
/// (ResponseHandler's array, the auth pre-processor's anonymous `success` object, and FastEndpoints'
/// field-keyed dictionary). Those are now one. These tests fail if a second shape comes back.
/// </summary>
public class ErrorResponseContractTests
{
    // The same options FastEndpoints serializes with: JsonSerializerDefaults.Web, and NO
    // JsonStringEnumConverter registered anywhere in Program.cs.
    private static readonly JsonSerializerOptions ApiSerializerOptions = new(JsonSerializerDefaults.Web);

    private static JsonElement Serialize(object value) =>
        JsonDocument.Parse(JsonSerializer.Serialize(value, ApiSerializerOptions)).RootElement;

    [Fact]
    public void ValidationFailures_SerializeErrorsAsAnArray_NotAFieldKeyedObject()
    {
        var failures = new List<ValidationFailure>
        {
            new("UserName", "'User Name' must not be empty.") { ErrorCode = "VAL_001", AttemptedValue = "" },
        };

        var json = Serialize(ValidationErrorResponseBuilder.Build(failures, 400));

        // The regression this guards: FastEndpoints' built-in shape is an OBJECT here.
        Assert.Equal(JsonValueKind.Array, json.GetProperty("errors").ValueKind);
    }

    [Fact]
    public void ValidationFailures_CarryCodePropertyAndMessagePerError()
    {
        // Property names are camelCase here because FastEndpoints applies the JSON naming policy
        // before the failures reach the builder — confirmed against the running API, which answers
        // `"propertyName":"userName"` for POST /api/users/login with an empty body.
        var failures = new List<ValidationFailure>
        {
            new("userName", "'user Name' must not be empty.") { ErrorCode = "VAL_001", AttemptedValue = "" },
            new("password", "'password' must be at least 8 characters.") { ErrorCode = "VAL_003" },
        };

        var errors = Serialize(ValidationErrorResponseBuilder.Build(failures, 400)).GetProperty("errors");

        Assert.Equal(2, errors.GetArrayLength());

        var first = errors[0];
        Assert.Equal("VAL_001", first.GetProperty("errorCode").GetString());
        // The frontend keys its form field errors off this, so losing it silently breaks
        // per-field validation messages in the UI.
        Assert.Equal("userName", first.GetProperty("propertyName").GetString());
        Assert.Equal("'user Name' must not be empty.", first.GetProperty("errorMessage").GetString());
    }

    [Fact]
    public void ValidationFailure_WithoutAnErrorCode_SerializesEmptyRatherThanNull()
    {
        // A failure carrying no ErrorCode at all. (A real rule gets FluentValidation's default —
        // the validator name — so this is the belt-and-braces case.) The frontend types errorCode
        // as a string, so it must never serialize as JSON null.
        var failures = new List<ValidationFailure> { new("email", "Invalid email.") };

        var errors = Serialize(ValidationErrorResponseBuilder.Build(failures, 400)).GetProperty("errors");

        Assert.Equal(string.Empty, errors[0].GetProperty("errorCode").GetString());
    }

    [Fact]
    public void ErrorEnvelope_SerializesStatusCodeAsNumber_NotAnEnumName()
    {
        // ApiErrorResponse.StatusCode is an HttpStatusCode enum. With no JsonStringEnumConverter
        // registered it serializes as 401; registering one would make it "Unauthorized" and break
        // every client reading statusCode as a number.
        var response = new ApiErrorResponse(
            HttpStatusCode.Unauthorized,
            "Authentication required",
            new List<SkillOSError> { new("USER_004", "Authentication required") });

        var json = Serialize(response);

        Assert.Equal(JsonValueKind.Number, json.GetProperty("statusCode").ValueKind);
        Assert.Equal(401, json.GetProperty("statusCode").GetInt32());
    }

    [Fact]
    public void AuthFailureEnvelope_MatchesTheHandlerFailureEnvelope()
    {
        // The pre-processor's 401/403 used to be an anonymous { success = false, ... } object with
        // no statusCode and no timestamp. It now builds ApiErrorResponse like everything else, so
        // a client needs exactly one parse path.
        var authFailure = Serialize(new ApiErrorResponse(
            HttpStatusCode.Forbidden,
            "You do not have permission",
            new List<SkillOSError> { new("USER_005", "You do not have permission") }));

        var handlerFailure = Serialize(new ApiErrorResponse(
            HttpStatusCode.Conflict,
            "An error occurred while processing your request",
            new List<SkillOSError> { new("USER_002", "That email is already registered.") }));

        Assert.Equal(
            handlerFailure.EnumerateObject().Select(p => p.Name).OrderBy(n => n),
            authFailure.EnumerateObject().Select(p => p.Name).OrderBy(n => n));

        Assert.False(authFailure.TryGetProperty("success", out _));
        Assert.Equal(JsonValueKind.Array, authFailure.GetProperty("errors").ValueKind);
    }
}
