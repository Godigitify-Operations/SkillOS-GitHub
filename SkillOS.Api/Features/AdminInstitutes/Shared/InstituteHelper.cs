using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.Programmes.Shared;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.AdminInstitutes.Shared;

/// <summary>Field limits and normalisation shared by the create and edit institute commands.</summary>
public static class InstituteHelper
{
    public const int NameMax = 250;
    public const int ShortNameMax = 100;
    public const int CodeMax = 50;
    public const int PlaceMax = 150;
    public const int CountryMax = 100;
    public const int AliasesMax = 500;
    public const int LogoUrlMax = 1000;

    /// <summary>Codes are stored upper-case so "kce-pb07" and "KCE-PB07" are one code.</summary>
    public static string NormalizeCode(string code) => code.Trim().ToUpperInvariant();

    public static string? Optional(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    /// <summary>"KCE, Kaveri Engineering ,," → "KCE, Kaveri Engineering".</summary>
    public static string? NormalizeAliases(string? aliases)
    {
        if (string.IsNullOrWhiteSpace(aliases)) return null;
        var parts = aliases.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Distinct(StringComparer.OrdinalIgnoreCase);
        var joined = string.Join(", ", parts);
        return joined.Length == 0 ? null : joined;
    }

    public static Task<bool> CodeTakenAsync(IUniversityRepository universities, string code, Guid? excludeId, CancellationToken ct)
    {
        var normalized = NormalizeCode(code);
        return universities.Get().AnyAsync(
            u => !u.IsDeleted && u.Code == normalized && (!excludeId.HasValue || u.Id != excludeId.Value), ct);
    }

    public static async Task<string> UniqueSlugAsync(IUniversityRepository universities, string name, CancellationToken ct)
    {
        var baseSlug = ProgrammeHelper.Slugify(name);
        if (string.IsNullOrEmpty(baseSlug)) baseSlug = "institute";
        if (baseSlug.Length > 230) baseSlug = baseSlug[..230].TrimEnd('-');

        var candidate = baseSlug;
        var suffix = 2;
        while (await universities.Get().AnyAsync(u => !u.IsDeleted && u.Slug == candidate, ct))
        {
            candidate = $"{baseSlug}-{suffix}";
            suffix++;
        }

        return candidate;
    }
}
