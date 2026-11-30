using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Api.Features.InstituteCourses.DTOs;

namespace SkillOS.Api.Features.InstituteCourses.Queries.GetInstituteDepartments;

public class GetInstituteDepartmentsHandler : IRequestHandler<GetInstituteDepartmentsQuery, ErrorOr<List<DepartmentOptionDto>>>
{
    private readonly IProgrammeRepository _programmes;

    public GetInstituteDepartmentsHandler(IProgrammeRepository programmes)
    {
        _programmes = programmes;
    }

    public async Task<ErrorOr<List<DepartmentOptionDto>>> Handle(
        GetInstituteDepartmentsQuery request,
        CancellationToken cancellationToken)
    {
        return await _programmes.Get()
            .AsNoTracking()
            .Where(p => !p.IsDeleted && p.Status == ProgrammeStatus.Active)
            .OrderBy(p => p.Name)
            .Select(p => new DepartmentOptionDto { Id = p.Id, Name = p.Name })
            .ToListAsync(cancellationToken);
    }
}
