using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Features.Auth.Queries.ValidateInvitation;
using SkillOS.Api.Features.InstituteStudents.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.Auth.Endpoints;

public class ValidateInvitationEndpoint : Endpoint<
    ValidateInvitationQuery,
    Results<Ok<ApiResponse<ValidateInvitationResponseDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    private readonly IMediator _mediator;

    public ValidateInvitationEndpoint(IMediator mediator)
    {
        _mediator = mediator;
    }

    public override void Configure()
    {
        Get("invitation/validate");
        Group<AuthGroup>();
        AllowAnonymous();
        Summary(s =>
        {
            s.Summary = "Validate an invitation token for a student";
            s.Description = "Returns the student's name, email, and university metadata if the invitation token is active and valid.";
        });
    }

    public override async Task<Results<Ok<ApiResponse<ValidateInvitationResponseDto>>, BadRequest<ApiErrorResponse>, Conflict<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        ValidateInvitationQuery req,
        CancellationToken ct)
    {
        var result = await _mediator.Send(req, ct);
        return ResponseHandler.ProcessErrorOrOkWithConflict(result);
    }
}
