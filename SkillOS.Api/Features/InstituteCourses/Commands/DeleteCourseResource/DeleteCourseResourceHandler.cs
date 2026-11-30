using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteCourses.Commands.DeleteCourseResource;

public class DeleteCourseResourceHandler : IRequestHandler<DeleteCourseResourceCommand, ErrorOr<Success>>
{
    private readonly ICourseResourceRepository _resources;
    private readonly IStringLocalizer _localizer;

    public DeleteCourseResourceHandler(
        ICourseResourceRepository resources,
        IStringLocalizer localizer)
    {
        _resources = resources;
        _localizer = localizer;
    }

    public async Task<ErrorOr<Success>> Handle(DeleteCourseResourceCommand request, CancellationToken cancellationToken)
    {
        var normalizedSlug = request.CourseSlug.Trim().ToLowerInvariant();

        var belongsToCourse = await _resources.Get()
            .AsNoTracking()
            .AnyAsync(r => r.Id == request.ResourceId &&
                           !r.IsDeleted &&
                           r.Lecture != null &&
                           r.Lecture.Module != null &&
                           r.Lecture.Module.Course != null &&
                           r.Lecture.Module.Course.Slug.ToLower() == normalizedSlug,
                      cancellationToken);

        if (!belongsToCourse)
            return Error.NotFound(ErrorCodes.Course.ResourceNotFound, _localizer[ErrorCodes.Course.ResourceNotFound]);

        var resource = await _resources.Get()
            .FirstOrDefaultAsync(r => r.Id == request.ResourceId && !r.IsDeleted, cancellationToken);

        if (resource is null)
            return Error.NotFound(ErrorCodes.Course.ResourceNotFound, _localizer[ErrorCodes.Course.ResourceNotFound]);

        resource.Delete();
        resource.UpdatedAt = DateTime.UtcNow;

        await _resources.UpdateAsync(resource, cancellationToken);

        return Result.Success;
    }
}
