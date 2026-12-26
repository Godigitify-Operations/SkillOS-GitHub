using ErrorOr;
using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Attributes;
using SkillOS.Api.Features.Users.DTOs;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteSettings;

public sealed record UpdateMyInstituteRequest
{
    public string Name { get; init; } = string.Empty;
    public string? ShortName { get; init; }
    public string? ShortDescription { get; init; }
    public string? WebsiteUrl { get; init; }
    public string City { get; init; } = string.Empty;
    public string? Region { get; init; }
    public string Country { get; init; } = "India";
    public string? Address { get; init; }
    public int? FoundedYear { get; init; }
    public string? ContactEmail { get; init; }
    public string? ContactPhone { get; init; }
}

public sealed record UpdateMyInstituteCommand(UpdateMyInstituteRequest Payload) : IRequest<ErrorOr<InstituteProfileDto>>;

public sealed class UpdateMyInstituteHandler(
    IUniversityRepository universities,
    IUserRepository users,
    IUserRoleRepository userRoles,
    UserContext userContext,
    IStringLocalizer localizer) : IRequestHandler<UpdateMyInstituteCommand, ErrorOr<InstituteProfileDto>>
{
    public async Task<ErrorOr<InstituteProfileDto>> Handle(UpdateMyInstituteCommand request, CancellationToken ct)
    {
        var tenantResult = await InstituteTenantHelper.ResolveTenantContextAsync(
            userContext, users, userRoles, localizer, ct);
        if (tenantResult.IsError)
        {
            return tenantResult.Errors;
        }
        var tenant = tenantResult.Value;
        if (!tenant.UniversityId.HasValue)
        {
            return Error.NotFound(ErrorCodes.Institute.NotFound, localizer[ErrorCodes.Institute.NotFound]);
        }

        var university = await universities.Get()
            .AsTracking()
            .FirstOrDefaultAsync(u => u.Id == tenant.UniversityId.Value && !u.IsDeleted, ct);
        if (university == null)
        {
            return Error.NotFound(ErrorCodes.Institute.NotFound, localizer[ErrorCodes.Institute.NotFound]);
        }

        var p = request.Payload;
        if (string.IsNullOrWhiteSpace(p.Name))
        {
            return Error.Validation(ErrorCodes.Validation.Required, "Institute name is required.");
        }
        if (string.IsNullOrWhiteSpace(p.City))
        {
            return Error.Validation(ErrorCodes.Validation.Required, "City is required.");
        }
        if (p.FoundedYear.HasValue && (p.FoundedYear.Value < 1000 || p.FoundedYear.Value > DateTime.UtcNow.Year))
        {
            return Error.Validation(ErrorCodes.Validation.InvalidRange, "Enter a valid founded year.");
        }

        university.Name = p.Name.Trim();
        university.ShortName = string.IsNullOrWhiteSpace(p.ShortName) ? null : p.ShortName.Trim();
        university.ShortDescription = p.ShortDescription?.Trim() ?? string.Empty;
        university.WebsiteUrl = string.IsNullOrWhiteSpace(p.WebsiteUrl) ? null : p.WebsiteUrl.Trim();
        university.City = p.City.Trim();
        university.Region = string.IsNullOrWhiteSpace(p.Region) ? null : p.Region.Trim();
        university.Country = string.IsNullOrWhiteSpace(p.Country) ? "India" : p.Country.Trim();
        university.Address = string.IsNullOrWhiteSpace(p.Address) ? null : p.Address.Trim();
        university.FoundedYear = p.FoundedYear;
        university.ContactEmail = string.IsNullOrWhiteSpace(p.ContactEmail) ? null : p.ContactEmail.Trim();
        university.ContactPhone = string.IsNullOrWhiteSpace(p.ContactPhone) ? null : p.ContactPhone.Trim();
        university.UpdatedAt = DateTime.UtcNow;
        university.UpdatedBy = userContext.UserId;

        await universities.SaveChangesAsync(ct);

        return new InstituteProfileDto
        {
            Id = university.Id,
            Name = university.Name,
            ShortName = university.ShortName,
            Code = university.Code,
            ShortDescription = university.ShortDescription,
            WebsiteUrl = university.WebsiteUrl,
            LogoUrl = university.LogoUrl,
            City = university.City,
            Region = university.Region,
            Country = university.Country,
            Address = university.Address,
            FoundedYear = university.FoundedYear,
            ContactEmail = university.ContactEmail,
            ContactPhone = university.ContactPhone,
        };
    }
}

public sealed class InstituteSettingsGroup : Group
{
    public InstituteSettingsGroup()
    {
        Configure("institute/settings", ep =>
        {
            ep.Description(x => x.WithTags("Institute Settings"));
        });
    }
}

[SkillOSAccess(MenuTypes.InstituteSettings, PermissionType.Edit)]
public sealed class UpdateMyInstituteEndpoint(IMediator mediator)
    : Endpoint<UpdateMyInstituteRequest, Results<Ok<ApiResponse<InstituteProfileDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>>
{
    public override void Configure()
    {
        Put("");
        Group<InstituteSettingsGroup>();
    }

    public override async Task<Results<Ok<ApiResponse<InstituteProfileDto>>, BadRequest<ApiErrorResponse>, NotFound<ApiErrorResponse>, JsonHttpResult<ApiErrorResponse>>> ExecuteAsync(
        UpdateMyInstituteRequest req,
        CancellationToken ct)
    {
        var result = await mediator.Send(new UpdateMyInstituteCommand(req), ct);
        return ResponseHandler.ProcessErrorOrOk(result);
    }
}
