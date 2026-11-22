using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteCourses.DTOs;

namespace SkillOS.Api.Features.InstituteCourses.Queries.GetInstituteDepartments;

/// <summary>The department filter's options: fields of study that have at least one active course.</summary>
public class GetInstituteDepartmentsQuery : IRequest<ErrorOr<List<DepartmentOptionDto>>>
{
}
