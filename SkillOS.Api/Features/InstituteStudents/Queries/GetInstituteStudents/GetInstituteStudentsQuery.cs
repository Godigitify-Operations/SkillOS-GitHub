using System;
using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteStudents.DTOs;
using SkillOS.Domain.Common;

namespace SkillOS.Api.Features.InstituteStudents.Queries.GetInstituteStudents;

public class GetInstituteStudentsQuery : IRequest<ErrorOr<PagedResult<InstituteStudentTableRowDto>>>
{
    public Guid? UniversityId { get; set; }
    public Guid? CohortId { get; set; }
    public string? BatchName { get; set; }
    public string? Search { get; set; }
    public string? Student { get; set; }
    public string? RollNumber { get; set; }
    public string? Status { get; set; }
    public DateTime? DateFrom { get; set; }
    public DateTime? DateTo { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}
