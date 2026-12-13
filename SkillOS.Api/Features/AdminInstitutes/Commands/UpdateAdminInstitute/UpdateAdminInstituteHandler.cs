using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.AdminInstitutes.DTOs;
using SkillOS.Api.Features.AdminInstitutes.Queries.GetAdminInstituteById;
using SkillOS.Api.Features.AdminInstitutes.Shared;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.AdminInstitutes.Commands.UpdateAdminInstitute;

/// <summary>Edits the institute's details. The slug is left alone so links to it keep working.</summary>
public sealed class UpdateAdminInstituteHandler
    : IRequestHandler<UpdateAdminInstituteCommand, ErrorOr<AdminInstituteDetailDto>>
{
    private readonly IUniversityRepository _universities;
    private readonly IMediator _mediator;
    private readonly IStringLocalizer _localizer;

    public UpdateAdminInstituteHandler(IUniversityRepository universities, IMediator mediator, IStringLocalizer localizer)
    {
        _universities = universities;
        _mediator = mediator;
        _localizer = localizer;
    }

    public async Task<ErrorOr<AdminInstituteDetailDto>> Handle(
        UpdateAdminInstituteCommand request,
        CancellationToken cancellationToken)
    {
        var university = await _universities.Get()
            .AsTracking()
            .FirstOrDefaultAsync(u => u.Id == request.Id && !u.IsDeleted, cancellationToken);

        if (university is null)
        {
            return Error.NotFound(ErrorCodes.Institute.NotFound, _localizer[ErrorCodes.Institute.NotFound]);
        }

        if (await InstituteHelper.CodeTakenAsync(_universities, request.Code, university.Id, cancellationToken))
        {
            return Error.Conflict(ErrorCodes.Institute.CodeAlreadyExists, _localizer[ErrorCodes.Institute.CodeAlreadyExists]);
        }

        university.Name = request.Name.Trim();
        university.ShortName = InstituteHelper.Optional(request.ShortName);
        university.Code = InstituteHelper.NormalizeCode(request.Code);
        university.Country = request.Country.Trim();
        university.Region = request.State.Trim();
        university.City = request.City.Trim();
        university.Aliases = InstituteHelper.NormalizeAliases(request.Aliases);
        university.LogoUrl = InstituteHelper.Optional(request.LogoUrl);

        await _universities.UpdateAsync(university, cancellationToken);

        return await _mediator.Send(new GetAdminInstituteByIdQuery { Id = university.Id }, cancellationToken);
    }
}
