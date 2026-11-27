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

        var resource = await _resources.Get()
            .Include(r => r.Lecture)
                .ThenInclude(l => l!.Module)
                    .ThenInclude(m => m!.Course)
            .FirstOrDefaultAsync(r => r.Id == request.ResourceId && !r.IsDeleted, cancellationToken);

        if (resource is null || resource.Lecture?.Module?.Course?.Slug.ToLower() != normalizedSlug)
            return Error.NotFound(ErrorCodes.Course.ResourceNotFound, _localizer[ErrorCodes.Course.ResourceNotFound]);

        resource.Delete();
        resource.UpdatedAt = DateTime.UtcNow;

        await _resources.UpdateAsync(resource, cancellationToken);

        return Result.Success;
    }
}
