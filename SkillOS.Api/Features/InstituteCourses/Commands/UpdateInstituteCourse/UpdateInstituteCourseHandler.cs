using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Domain.Universities;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteCourses.Commands.UpdateInstituteCourse;

public class UpdateInstituteCourseHandler : IRequestHandler<UpdateInstituteCourseCommand, ErrorOr<CreatedInstituteCourseDto>>
{
    private readonly ICourseDetailRepository _courses;
    private readonly IProgrammeCourseRepository _programmeCourses;
    private readonly IProgrammeRepository _programmes;
    private readonly IStringLocalizer _localizer;

    public UpdateInstituteCourseHandler(
        ICourseDetailRepository courses,
        IProgrammeCourseRepository programmeCourses,
        IProgrammeRepository programmes,
        IStringLocalizer localizer)
    {
        _courses = courses;
        _programmeCourses = programmeCourses;
        _programmes = programmes;
        _localizer = localizer;
    }

    public async Task<ErrorOr<CreatedInstituteCourseDto>> Handle(
        UpdateInstituteCourseCommand request,
        CancellationToken cancellationToken)
    {
        var normalizedSlug = request.CourseSlug.Trim().ToLowerInvariant();

        var course = await _courses.FindFirstAsync(
            c => c.Slug.ToLower() == normalizedSlug && !c.IsDeleted,
            cancellationToken);

        if (course is null)
        {
            return Error.NotFound(
                ErrorCodes.Course.NotFound,
                _localizer[ErrorCodes.Course.NotFound, request.CourseSlug]);
        }

        var programme = await _programmes.FindFirstAsync(
            p => p.Id == request.DepartmentId && !p.IsDeleted,
            cancellationToken);

        if (programme is null)
        {
            return Error.NotFound(
                ErrorCodes.Course.DepartmentNotFound,
                _localizer[ErrorCodes.Course.DepartmentNotFound, request.DepartmentId]);
        }

        var normalizedCode = request.CourseCode.Trim().ToUpperInvariant();

        var pc = await _programmeCourses.FindFirstAsync(
            x => x.CourseId == course.Id && !x.IsDeleted,
            cancellationToken);

        var codeExists = await _programmeCourses.ExistsAsync(
            p => p.ProgrammeId == request.DepartmentId &&
                 p.CourseCode.ToUpper() == normalizedCode &&
                 (pc == null || p.Id != pc.Id) &&
                 !p.IsDeleted,
            cancellationToken);

        if (codeExists)
        {
            return Error.Conflict(
                ErrorCodes.Course.CourseCodeAlreadyExists,
                _localizer[ErrorCodes.Course.CourseCodeAlreadyExists, normalizedCode]);
        }

        await using var tx = await _courses.BeginTransactionAsync(cancellationToken);

        if (pc != null)
        {
            pc.CourseCode = normalizedCode;
            pc.ProgrammeId = request.DepartmentId;
            pc.Semester = request.Semester;
            pc.Credits = request.Credits;
            pc.UpdatedAt = DateTime.UtcNow;

            await _programmeCourses.UpdateAsync(pc, cancellationToken);
        }
        else
        {
            var newPc = new ProgrammeCourse
            {
                CourseId = course.Id,
                ProgrammeId = request.DepartmentId,
                CourseCode = normalizedCode,
                Semester = request.Semester,
                Credits = request.Credits,
                CreatedAt = DateTime.UtcNow,
                IsActive = true
            };
            await _programmeCourses.AddAsync(newPc, cancellationToken);
        }

        course.Title = request.Title.Trim();
        if (request.Subtitle != null)
        {
            course.Subtitle = request.Subtitle.Trim();
        }
        course.Category = request.Category;
        course.DifficultyLevel = request.DifficultyLevel;
        if (request.DurationWeeks > 0)
        {
            course.DurationWeeks = request.DurationWeeks;
        }
        if (request.TotalHours > 0)
        {
            course.TotalHours = request.TotalHours;
        }
        course.UpdatedAt = DateTime.UtcNow;

        await _courses.UpdateAsync(course, cancellationToken);
        await tx.CommitAsync(cancellationToken);

        return new CreatedInstituteCourseDto
        {
            CourseId = course.Id,
            Title = course.Title,
            Slug = course.Slug,
            CourseCode = normalizedCode,
            DepartmentId = programme.Id,
            DepartmentName = programme.Name,
            Semester = request.Semester,
            Credits = request.Credits
        };
    }
}
