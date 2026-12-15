using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteCourses.DTOs;

namespace SkillOS.Api.Features.InstituteCourses.Queries.GetInstituteDepartments;

/// <summary>The department filter's options: active programmes, optionally scoped to a university.</summary>
public class GetInstituteDepartmentsQuery : IRequest<ErrorOr<List<DepartmentOptionDto>>>
{
    public Guid? UniversityId { get; set; }
}
