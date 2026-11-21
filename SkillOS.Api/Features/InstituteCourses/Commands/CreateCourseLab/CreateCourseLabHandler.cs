using ErrorOr;
using Mapster;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Domain.Courses;
using SkillOS.Domain.Enum;
using SkillOS.Persistance;
using SkillOS.Services.Errors;
using SkillOS.Api.Features.InstituteCourses.DTOs;
using SkillOS.Api.Features.InstituteCourses.Shared;

namespace SkillOS.Api.Features.InstituteCourses.Commands.CreateCourseLab;

public class CreateCourseLabHandler : IRequestHandler<CreateCourseLabCommand, ErrorOr<CourseLabDetailDto>>
{
    private const string DefaultModuleTitle = "Module 1: General Modules";
    private const string DefaultLessonDuration = "45 mins";

    private readonly ApplicationDbContext _db;
    private readonly IStringLocalizer _localizer;

    public CreateCourseLabHandler(ApplicationDbContext db, IStringLocalizer localizer)
    {
        _db = db;
        _localizer = localizer;
    }

    public async Task<ErrorOr<CourseLabDetailDto>> Handle(CreateCourseLabCommand request, CancellationToken cancellationToken)
    {
        var normalizedSlug = request.CourseSlug.Trim().ToLowerInvariant();

        var course = await _db.CourseDetails
            .Include(c => c.Modules)
                .ThenInclude(m => m.Lessons)
                    .ThenInclude(l => l.Lab)
            .FirstOrDefaultAsync(c => c.Slug.ToLower() == normalizedSlug, cancellationToken);

        if (course is null)
            return Error.NotFound(ErrorCodes.Course.NotFound, _localizer[ErrorCodes.Course.NotFound, request.CourseSlug]);

        // Every check runs before anything is written, so a rejected request leaves no partial
        // module or lesson behind. A supplied id that does not resolve is an error, never a fallback.
        CourseCurriculumModule? module;
        if (request.ModuleId.HasValue)
        {
            module = course.Modules.FirstOrDefault(m => m.Id == request.ModuleId.Value);
            if (module is null)
                return Error.NotFound(ErrorCodes.Course.ModuleNotFound, _localizer[ErrorCodes.Course.ModuleNotFound]);
        }
        else
        {
            module = course.Modules.OrderBy(m => m.OrderIndex).FirstOrDefault();
        }

        CourseCurriculumLesson? lesson = null;
        if (request.LessonId.HasValue)
        {
            lesson = module?.Lessons.FirstOrDefault(l => l.Id == request.LessonId.Value);
            if (lesson is null)
                return Error.NotFound(ErrorCodes.Course.LessonNotFound, _localizer[ErrorCodes.Course.LessonNotFound]);

            if (lesson.Lab is not null)
                return Error.Conflict(ErrorCodes.Course.LessonAlreadyHasLab, _localizer[ErrorCodes.Course.LessonAlreadyHasLab]);
        }

        var labCode = request.LabCode.Trim();
        if (await LabCodeTakenAsync(_db, labCode, exceptLabId: null, cancellationToken))
            return Error.Conflict(ErrorCodes.Course.LabCodeAlreadyExists, _localizer[ErrorCodes.Course.LabCodeAlreadyExists, labCode]);

        var now = DateTime.UtcNow;

        if (module is null)
        {
            module = new CourseCurriculumModule
            {
                CourseId = course.Id,
                Title = DefaultModuleTitle,
                OrderIndex = 1,
                CreatedAt = now,
            };
            _db.CourseCurriculumModules.Add(module);
        }

        if (lesson is null)
        {
            var nextOrder = module.Lessons.Count + 1;
            lesson = new CourseCurriculumLesson
            {
                ModuleId = module.Id,
                Module = module,
                LessonNumber = $"{module.OrderIndex}.{nextOrder}",
                Title = request.Title.Trim(),
                LessonType = LessonType.CodingLab,
                DurationFormatted = DefaultLessonDuration,
                OrderIndex = nextOrder,
                CreatedAt = now,
            };
            _db.CourseCurriculumLessons.Add(lesson);
        }

        var lab = new CourseLab
        {
            Lesson = lesson,
            OrderIndex = lesson.OrderIndex,
            CreatedAt = now,
        };
        CourseLabWriter.Apply(_db, lab, request);
        _db.CourseLabs.Add(lab);

        // One commit for module, lesson, lab and children.
        await _db.SaveChangesAsync(cancellationToken);

        return lab.Adapt<CourseLabDetailDto>();
    }

    internal static Task<bool> LabCodeTakenAsync(ApplicationDbContext db, string labCode, Guid? exceptLabId, CancellationToken ct)
    {
        var lowered = labCode.ToLower();
        return db.CourseLabs.AnyAsync(
            l => l.LabCode.ToLower() == lowered && (exceptLabId == null || l.Id != exceptLabId),
            ct);
    }
}
