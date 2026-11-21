using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Persistance;
using SkillOS.Api.Features.InstituteCourses.DTOs;

namespace SkillOS.Api.Features.InstituteCourses.Queries.GetInstituteDepartments;

public class GetInstituteDepartmentsHandler : IRequestHandler<GetInstituteDepartmentsQuery, ErrorOr<List<DepartmentOptionDto>>>
{
    private readonly ApplicationDbContext _dbContext;

    public GetInstituteDepartmentsHandler(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<ErrorOr<List<DepartmentOptionDto>>> Handle(
        GetInstituteDepartmentsQuery request,
        CancellationToken cancellationToken)
    {
        // Same population the courses table lists, so every option filters to at least one row.
        return await _dbContext.FieldsOfStudy
            .AsNoTracking()
            .Where(f => f.Programmes.Any(p => p.ProgrammeCourses.Any(pc => pc.IsActive && pc.Course != null)))
            .OrderBy(f => f.DisplayOrder)
            .ThenBy(f => f.Name)
            .Select(f => new DepartmentOptionDto { Id = f.Id, Name = f.Name })
            .ToListAsync(cancellationToken);
    }
}
