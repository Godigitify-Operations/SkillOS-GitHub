using FastEndpoints;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Attributes;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.InstituteContests.Endpoints;

public sealed record CheckContestCodeRequest
{
    [QueryParam]
    public string Code { get; init; } = string.Empty;

    [QueryParam]
    public Guid? UniversityId { get; init; }

    [QueryParam]
    public Guid? ExcludeId { get; init; }
}

public sealed record CheckContestCodeResponse(bool Available);

[SkillOSAccess(MenuTypes.InstituteContests, PermissionType.View)]
public sealed class CheckContestCodeEndpoint(
    IInstituteContestRepository contests,
    IUserRepository users,
    IUserRoleRepository userRoles,
    UserContext userContext,
    IStringLocalizer localizer)
    : Endpoint<CheckContestCodeRequest, Results<Ok<ApiResponse<CheckContestCodeResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Get("check-code");
        Group<InstituteContestsGroup>();
        Summary(s =>
        {
            s.Summary = "Check if a contest code is available";
        });
    }

    public override async Task<Results<Ok<ApiResponse<CheckContestCodeResponse>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        CheckContestCodeRequest req,
        CancellationToken ct)
    {
        var code = req.Code?.Trim().ToUpperInvariant() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(code))
        {
            return ResponseHandler.ProcessErrorOrOk<CheckContestCodeResponse>(new CheckContestCodeResponse(false));
        }

        var tenantResult = await InstituteTenantHelper.ResolveTenantContextAsync(
            userContext, users, userRoles, localizer, ct);
        if (tenantResult.IsError)
        {
            return ResponseHandler.ProcessErrorOrOk<CheckContestCodeResponse>(tenantResult.Errors);
        }

        var tenant = tenantResult.Value;
        Guid? targetUniversityId = tenant.IsSuperAdmin ? req.UniversityId : tenant.UniversityId;

        var codeExists = await contests.ExistsAsync(
            c => !c.IsDeleted
              && (!req.ExcludeId.HasValue || c.Id != req.ExcludeId.Value)
              && (targetUniversityId.HasValue ? c.UniversityId == targetUniversityId.Value : c.UniversityId == null)
              && c.Code == code,
            ct);

        return ResponseHandler.ProcessErrorOrOk<CheckContestCodeResponse>(new CheckContestCodeResponse(!codeExists));
    }
}
