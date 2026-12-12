using System.Net;
using FastEndpoints;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Shared;
using SkillOS.Domain.Common;

namespace SkillOS.Api.Features.Auth.Endpoints;

public sealed record LanguageOptionDto(string Code, string Label, bool Available);

public sealed class GetLanguagesEndpoint : EndpointWithoutRequest<Ok<ApiResponse<IReadOnlyList<LanguageOptionDto>>>>
{
    private static readonly IReadOnlyList<LanguageOptionDto> SupportedLanguages =
    [
        new(LanguageCodes.English, "English", true),
        new(LanguageCodes.Hindi, "हिन्दी · Hindi", false),
    ];

    public override void Configure()
    {
        Get("languages");
        Group<AuthGroup>();
        AllowAnonymous();
        Summary(s =>
        {
            s.Summary = "List supported UI languages";
            s.Description = "Returns available language choices and whether each translation is live.";
        });
    }

    public override Task<Ok<ApiResponse<IReadOnlyList<LanguageOptionDto>>>> ExecuteAsync(CancellationToken ct)
    {
        return Task.FromResult(TypedResults.Ok(new ApiResponse<IReadOnlyList<LanguageOptionDto>>(
            HttpStatusCode.OK,
            "Languages retrieved",
            SupportedLanguages)));
    }
}
