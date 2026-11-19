using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Domain.Common;

namespace SkillOS.Api.Features.InstituteCourses.Queries;

public class GetInstituteCoursesTableQuery : SearchQuery<InstituteCourseTableRowDto>
{
    public int? Semester { get; set; }
    public int? FieldOfStudyId { get; set; }
    public Guid? UniversityId { get; set; }
}

