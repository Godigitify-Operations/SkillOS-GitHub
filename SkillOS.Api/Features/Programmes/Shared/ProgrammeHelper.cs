using System.Text.RegularExpressions;
using ErrorOr;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Programmes.DTOs;
using SkillOS.Domain.Universities;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Programmes.Shared;

public static partial class ProgrammeHelper
{
    public static async Task<ErrorOr<string?>> ResolveFieldOfStudyNameAsync(
        IFieldOfStudyRepository fieldsOfStudy,
        int? fieldOfStudyId,
        IStringLocalizer localizer,
        CancellationToken ct)
    {
        if (!fieldOfStudyId.HasValue)
        {
            return (string?)null;
        }

        var fieldOfStudyName = await fieldsOfStudy.Get()
            .AsNoTracking()
            .Where(f => f.Id == fieldOfStudyId.Value && !f.IsDeleted && f.IsActive)
            .Select(f => f.Name)
            .FirstOrDefaultAsync(ct);

        if (fieldOfStudyName is null)
        {
            return Error.Validation(
                ErrorCodes.Programme.InvalidFieldOfStudy,
                localizer[ErrorCodes.Programme.InvalidFieldOfStudy]);
        }

        return fieldOfStudyName;
    }

    public static async Task<ErrorOr<string?>> EnsureUniqueCodeAsync(
        IProgrammeRepository programmes,
        Guid universityId,
        string? rawCode,
        int? excludeId,
        IStringLocalizer localizer,
        CancellationToken ct)
    {
        var normalizedCode = string.IsNullOrWhiteSpace(rawCode) ? null : rawCode.Trim();
        if (normalizedCode is null)
        {
            return (string?)null;
        }

        var duplicateCode = await programmes.Get().AnyAsync(
            p => !p.IsDeleted
                 && p.UniversityId == universityId
                 && p.Code != null
                 && p.Code.ToLower() == normalizedCode.ToLower()
                 && (!excludeId.HasValue || p.Id != excludeId.Value),
            ct);

        if (duplicateCode)
        {
            return Error.Conflict(
                ErrorCodes.Programme.DuplicateCode,
                localizer[ErrorCodes.Programme.DuplicateCode]);
        }

        return normalizedCode;
    }
    public static async Task<string> GenerateUniqueSlugAsync(
        IProgrammeRepository programmes,
        Guid universityId,
        string name,
        int? excludeId,
        CancellationToken ct)
    {
        var baseSlug = Slugify(name);
        if (string.IsNullOrEmpty(baseSlug))
        {
            baseSlug = "programme";
        }

        if (baseSlug.Length > 230)
        {
            baseSlug = baseSlug[..230].TrimEnd('-');
        }

        var candidate = baseSlug;
        var suffix = 2;
        while (await programmes.Get().AnyAsync(
            p => !p.IsDeleted
                 && p.UniversityId == universityId
                 && p.Slug == candidate
                 && (!excludeId.HasValue || p.Id != excludeId.Value),
            ct))
        {
            candidate = $"{baseSlug}-{suffix}";
            suffix++;
        }

        return candidate;
    }

    public static string Slugify(string input)
    {
        var lower = input.Trim().ToLowerInvariant();
        var replaced = NonAlphanumericRegex().Replace(lower, "-");
        return MultiDashRegex().Replace(replaced, "-").Trim('-');
    }

    public static ProgrammeTableRowDto ToRowDto(
        Programme p,
        string universityName,
        string? fieldOfStudyName,
        int coursesCount = 0,
        int intakesCount = 0) => new()
    {
        Id = p.Id,
        UniversityId = p.UniversityId,
        UniversityName = universityName,
        Name = p.Name,
        Code = p.Code,
        Slug = p.Slug,
        EducationLevel = p.EducationLevel,
        FieldOfStudyId = p.FieldOfStudyId,
        FieldOfStudyName = fieldOfStudyName,
        DurationYears = p.DurationYears,
        ProgramMode = p.ProgramMode,
        TuitionFee = p.TuitionFee,
        EligibilityCriteria = p.EligibilityCriteria,
        DegreeAwarded = p.DegreeAwarded,
        Status = p.Status,
        CoursesCount = coursesCount,
        IntakesCount = intakesCount,
        CreatedAt = p.CreatedAt,
    };

    [GeneratedRegex("[^a-z0-9]+")]
    private static partial Regex NonAlphanumericRegex();

    [GeneratedRegex("-{2,}")]
    private static partial Regex MultiDashRegex();
}
