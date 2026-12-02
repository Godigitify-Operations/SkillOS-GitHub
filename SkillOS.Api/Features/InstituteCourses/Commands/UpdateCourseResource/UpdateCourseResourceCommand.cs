using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteCourses.Commands.UpdateCourseResource;

public class UpdateCourseResourceCommand : IRequest<ErrorOr<CourseResourceDetailDto>>
{
    public Guid ResourceId { get; set; }
    public string CourseSlug { get; set; } = string.Empty;
    public Guid ModuleId { get; set; }
    public Guid? LectureId { get; set; }
    public string Title { get; set; } = string.Empty;
    public AttachmentType ResourceType { get; set; } = AttachmentType.File;
    public string ResourceUrl { get; set; } = string.Empty;
    public long? FileSizeBytes { get; set; }
    public int OrderIndex { get; set; } = 1;
}
