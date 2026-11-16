using SkillOS.Api.Features.Courses.DTOs;
using SkillOS.Api.Shared.Validation;

namespace SkillOS.Api.Features.Courses.Queries;

public class GetCoursesValidator : SearchQueryValidatorBase<GetCoursesQuery, CourseSummaryDto>
{
}

