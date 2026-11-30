using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteCourses.DTOs;

namespace SkillOS.Api.Features.InstituteCourses.Queries.GetCourseMetadata;

public class GetCourseMetadataQuery : IRequest<ErrorOr<CourseMetadataDto>>
{
}
