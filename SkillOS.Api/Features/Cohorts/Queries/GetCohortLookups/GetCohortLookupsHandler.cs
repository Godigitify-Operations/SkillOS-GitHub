using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Api.Features.Cohorts.Shared;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.Cohorts.Queries.GetCohortLookups;

public class GetCohortLookupsHandler : IRequestHandler<GetCohortLookupsQuery, ErrorOr<CohortLookupsDto>>
{
    private readonly IUniversityRepository _universityRepository;
    private readonly IProgrammeRepository _programmeRepository;
    private readonly ICourseRepository _courseRepository;
    private readonly IInstructorRepository _instructorRepository;
    private readonly ICohortTenantScope _tenantScope;

    public GetCohortLookupsHandler(
        IUniversityRepository universityRepository,
        IProgrammeRepository programmeRepository,
        ICourseRepository courseRepository,
        IInstructorRepository instructorRepository,
        ICohortTenantScope tenantScope)
    {
        _universityRepository = universityRepository;
        _programmeRepository = programmeRepository;
        _courseRepository = courseRepository;
        _instructorRepository = instructorRepository;
        _tenantScope = tenantScope;
    }

    public async Task<ErrorOr<CohortLookupsDto>> Handle(
        GetCohortLookupsQuery request,
        CancellationToken cancellationToken)
    {
        var scopeResult = await _tenantScope.ResolveUniversityIdAsync(cancellationToken);
        if (scopeResult.IsError)
        {
            return scopeResult.Errors;
        }
        var scopedUniversityId = scopeResult.Value;

        var universities = await _universityRepository.Get()
            .AsNoTracking()
            .Where(u => !u.IsDeleted && u.Id == scopedUniversityId)
            .OrderBy(u => u.Name)
            .ToListAsync(cancellationToken);

        var programmes = await _programmeRepository.Get()
            .AsNoTracking()
            .Where(p => !p.IsDeleted && p.Status == ProgrammeStatus.Active && p.UniversityId == scopedUniversityId)
            .OrderBy(p => p.Name)
            .ToListAsync(cancellationToken);

        var programmesByUniv = programmes
            .GroupBy(p => p.UniversityId)
            .ToDictionary(
                g => g.Key,
                g => g.Select(p => new CohortProgrammeLookupDto
                {
                    Id = p.Id,
                    Name = p.Name,
                    Code = p.Code,
                    DurationYears = p.DurationYears,
                    MaxSemesters = p.DurationYears.HasValue
                        ? Math.Clamp((int)Math.Ceiling(p.DurationYears.Value * 2m), 1, CohortMapper.MaxSemester)
                        : CohortMapper.MaxSemester,
                }).ToList());

        var courses = await _courseRepository.Get()
            .AsNoTracking()
            .Where(c => !c.IsDeleted)
            .OrderBy(c => c.Name)
            .Select(c => new CohortCourseLookupDto
            {
                Id = c.Id,
                Title = c.Name,
                Slug = c.Code,
            })
            .ToListAsync(cancellationToken);

        var instructors = await _instructorRepository.Get()
            .AsNoTracking()
            .Where(i => !i.IsDeleted)
            .OrderBy(i => i.Name)
            .Select(i => new CohortInstructorLookupDto
            {
                Id = i.Id,
                Name = i.Name,
                Title = i.Title,
            })
            .ToListAsync(cancellationToken);

        return new CohortLookupsDto
        {
            Universities = universities.Select(u => new CohortUniversityLookupDto
            {
                Id = u.Id,
                Name = u.Name,
                Programmes = programmesByUniv.GetValueOrDefault(u.Id, new List<CohortProgrammeLookupDto>()),
            }).ToList(),
            Courses = courses,
            Instructors = instructors,
        };
    }
}
