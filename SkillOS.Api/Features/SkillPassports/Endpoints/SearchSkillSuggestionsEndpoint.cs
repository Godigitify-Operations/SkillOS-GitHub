using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.SkillPassports.DTOs;
using SkillOS.Api.Features.SkillPassports.Queries.SearchSkillSuggestions;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.SkillPassports.Endpoints;

[SkillOSAccess(MenuTypes.SkillPassport, PermissionType.View)]
public class SearchSkillSuggestionsEndpoint : Endpoint<
    SearchSkillSuggestionsQuery,
    Results<Ok<ApiResponse<List<SkillSuggestionDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Get("skills/suggestions");
        Group<SkillPassportsGroup>();
        Summary(s =>
        {
            s.Summary = "Search skill recommendations for Skill Passport";
            s.Description = "Searches the curated skill catalog with prefix/alias matching and prioritizes skills recommended for the learner's target roles.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<List<SkillSuggestionDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        SearchSkillSuggestionsQuery req,
        CancellationToken ct)
    {
        var mediator = Resolve<IMediator>();
        var result = await mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
