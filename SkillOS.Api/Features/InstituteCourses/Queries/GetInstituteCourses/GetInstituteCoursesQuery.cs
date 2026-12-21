using SkillOS.Domain.Common;
using SkillOS.Api.Features.InstituteCourses.DTOs;

namespace SkillOS.Api.Features.InstituteCourses.Queries.GetInstituteCourses;

public class GetInstituteCoursesQuery : SearchQuery<InstituteCourseTableRowDto>
{
    public int? Semester { get; set; }
    public int? FieldOfStudyId { get; set; }
    public int? ProgrammeId { get; set; }
    public Guid? UniversityId { get; set; }
    public string? CourseType { get; set; }
}

