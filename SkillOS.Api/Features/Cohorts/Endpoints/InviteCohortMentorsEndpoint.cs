using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.Cohorts.Commands.InviteCohortMentors;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Cohorts.Endpoints;

[SkillOSAccess(MenuTypes.InstituteStudents, PermissionType.Add)]
[SkillOSAccess(MenuTypes.InstituteStudents, PermissionType.Edit)]
public class InviteCohortMentorsEndpoint : Endpoint<
    InviteCohortMentorsCommand,
    Results<Ok<ApiResponse<List<MentorInvitationDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public InviteCohortMentorsEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Post("{cohortId:guid}/mentors/invite");
        Group<CohortsGroup>();
        Summary(s =>
        {
            s.Summary = "Invite or assign mentors to a cohort";
            s.Description = "Assigns existing mentor accounts directly or creates mentor invitation tokens and emails onboarding links.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<List<MentorInvitationDto>>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        InviteCohortMentorsCommand req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
