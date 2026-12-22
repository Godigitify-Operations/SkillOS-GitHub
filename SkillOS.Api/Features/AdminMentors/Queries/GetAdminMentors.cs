using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.AdminMentors.DTOs;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.AdminMentors.Queries;

public sealed record GetAdminMentorsQuery : IRequest<ErrorOr<AdminMentorsResponseDto>>
{
    public string? Search { get; init; }
    public string? Status { get; init; }
    public string? Mentor { get; init; }
    public string? Title { get; init; }
    public string? Course { get; init; }
    public int Page { get; init; } = 1;
    public int PageSize { get; init; } = 20;
}

public sealed class GetAdminMentorsHandler(
    IInstructorRepository instructors,
    ICourseDetailRepository courses,
    IMentorInvitationRepository mentorInvitations)
    : IRequestHandler<GetAdminMentorsQuery, ErrorOr<AdminMentorsResponseDto>>
{
    private static readonly Guid DefaultSkillOsInstructorId = Guid.Parse("9e1a6c20-4b7d-4e3a-9f12-200000000002");
    public async Task<ErrorOr<AdminMentorsResponseDto>> Handle(
        GetAdminMentorsQuery request,
        CancellationToken cancellationToken)
    {
        var now = DateTime.UtcNow;

        var standaloneCourses = await courses.Get()
            .AsNoTracking()
            .Where(c => !c.IsDeleted && !c.ProgrammeCourses.Any(pc => !pc.IsDeleted))
            .OrderBy(c => c.Title)
            .Select(c => new
            {
                c.Id,
                c.Title,
                c.Slug,
                c.CourseCode,
                c.InstructorId,
                HasActiveAssignedInstructor =
                    c.InstructorId != DefaultSkillOsInstructorId &&
                    c.Instructor != null &&
                    !c.Instructor.IsDeleted &&
                    c.Instructor.IsActive,
            })
            .ToListAsync(cancellationToken);

        var coursesByInstructorId = standaloneCourses
            .GroupBy(c => c.InstructorId)
            .ToDictionary(
                g => g.Key,
                g => g.Select(c => new AdminMentorCourseDto(c.Id, c.Title, c.Slug, c.CourseCode)).ToList());

        var mentorInstructors = await instructors.Get()
            .AsNoTracking()
            .Include(i => i.User)
                .ThenInclude(u => u!.UserRoles)
            .Where(i => !i.IsDeleted &&
                        ((i.User != null &&
                          !i.User.IsDeleted &&
                          i.User.UserRoles.Any(ur => !ur.IsDeleted && ur.IsActive && ur.RoleId == SystemRoles.SkillOSMentor)) ||
                         i.Courses.Any(c => !c.IsDeleted && !c.ProgrammeCourses.Any(pc => !pc.IsDeleted))))
            .ToListAsync(cancellationToken);

        var rows = new List<AdminMentorRowDto>();
        var activeEmails = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        foreach (var inst in mentorInstructors)
        {
            var email = inst.User?.Email ?? string.Empty;
            if (!string.IsNullOrWhiteSpace(email))
            {
                activeEmails.Add(email);
            }

            var assigned = coursesByInstructorId.GetValueOrDefault(inst.Id, []);
            rows.Add(new AdminMentorRowDto
            {
                Id = inst.Id,
                RowKind = "mentor",
                InstructorId = inst.Id,
                UserId = inst.UserId,
                FullName = inst.Name,
                Email = email,
                Title = string.IsNullOrWhiteSpace(inst.Title) ? "SkillOS Mentor" : inst.Title,
                Status = inst.User != null && inst.User.IsActive ? "Active" : "Inactive",
                AssignedCourses = assigned,
                CreatedAt = inst.CreatedAt,
                AcceptedAt = inst.User?.CreatedAt,
            });
        }

        var skillOsInvites = await mentorInvitations.Get()
            .AsNoTracking()
            .IgnoreQueryFilters()
            .Where(mi => !mi.CohortId.HasValue &&
                         !mi.UniversityId.HasValue &&
                         ((!mi.IsDeleted && mi.Status != InvitationStatus.Accepted) ||
                          (mi.IsDeleted && mi.Status == InvitationStatus.Revoked)))
            .OrderByDescending(mi => mi.CreatedAt)
            .ToListAsync(cancellationToken);

        foreach (var inv in skillOsInvites)
        {
            if (activeEmails.Contains(inv.Email))
            {
                continue;
            }

            var status = inv.Status == InvitationStatus.Revoked
                ? "Revoked"
                : (inv.Status == InvitationStatus.Pending && inv.ExpiresAt <= now) || inv.Status == InvitationStatus.Expired
                    ? "Expired"
                    : "Pending";

            var assigned = inv.CourseId.HasValue
                ? standaloneCourses
                    .Where(c => c.Id == inv.CourseId.Value)
                    .Select(c => new AdminMentorCourseDto(c.Id, c.Title, c.Slug, c.CourseCode))
                    .ToList()
                : new List<AdminMentorCourseDto>();

            rows.Add(new AdminMentorRowDto
            {
                Id = inv.Id,
                RowKind = "invite",
                InstructorId = inv.InstructorId,
                UserId = inv.UserId,
                FullName = string.IsNullOrWhiteSpace(inv.FullName) ? inv.Email : inv.FullName,
                Email = inv.Email,
                Title = "SkillOS Mentor",
                Status = status,
                AssignedCourses = assigned,
                CreatedAt = inv.CreatedAt,
                ExpiresAt = inv.ExpiresAt,
            });
        }

        var pendingInvitedCourseIds = skillOsInvites
            .Where(mi => !mi.IsDeleted && mi.Status == InvitationStatus.Pending && mi.ExpiresAt > now && mi.CourseId.HasValue)
            .Select(mi => mi.CourseId!.Value)
            .ToHashSet();

        var availableCourses = standaloneCourses
            .Where(c => !c.HasActiveAssignedInstructor && !pendingInvitedCourseIds.Contains(c.Id))
            .Select(c => new AdminMentorCourseDto(c.Id, c.Title, c.Slug, c.CourseCode))
            .ToList();

        var summary = new AdminMentorsSummaryDto(
            TotalMentors: rows.Count,
            ActiveMentors: rows.Count(r => r.Status == "Active"),
            PendingInvites: rows.Count(r => r.Status == "Pending"),
            AssignedCourses: standaloneCourses.Count);

        IEnumerable<AdminMentorRowDto> filtered = rows;
        if (!string.IsNullOrWhiteSpace(request.Status) &&
            !string.Equals(request.Status, "all", StringComparison.OrdinalIgnoreCase))
        {
            var s = request.Status.Trim();
            filtered = filtered.Where(r => string.Equals(r.Status, s, StringComparison.OrdinalIgnoreCase));
        }

        if (!string.IsNullOrWhiteSpace(request.Mentor))
        {
            var mentorTerm = request.Mentor.Trim();
            filtered = filtered.Where(r =>
                r.FullName.Contains(mentorTerm, StringComparison.OrdinalIgnoreCase) ||
                r.Email.Contains(mentorTerm, StringComparison.OrdinalIgnoreCase));
        }

        if (!string.IsNullOrWhiteSpace(request.Title))
        {
            var titleTerm = request.Title.Trim();
            filtered = filtered.Where(r =>
                r.Title.Contains(titleTerm, StringComparison.OrdinalIgnoreCase));
        }

        if (!string.IsNullOrWhiteSpace(request.Course))
        {
            var courseTerm = request.Course.Trim();
            filtered = filtered.Where(r =>
                r.AssignedCourses.Any(c =>
                    c.Title.Contains(courseTerm, StringComparison.OrdinalIgnoreCase) ||
                    (c.CourseCode != null && c.CourseCode.Contains(courseTerm, StringComparison.OrdinalIgnoreCase))) ||
                (r.AssignedCourses.Count == 0 && "Unassigned".Contains(courseTerm, StringComparison.OrdinalIgnoreCase)));
        }

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var term = request.Search.Trim();
            filtered = filtered.Where(r =>
                r.FullName.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                r.Email.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                r.Title.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                r.AssignedCourses.Any(c =>
                    c.Title.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                    (c.CourseCode != null && c.CourseCode.Contains(term, StringComparison.OrdinalIgnoreCase))));
        }

        var ordered = filtered.OrderByDescending(r => r.CreatedAt).ToList();
        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);
        var paged = ordered.Skip((page - 1) * pageSize).Take(pageSize).ToList();

        return new AdminMentorsResponseDto
        {
            Summary = summary,
            Items = paged,
            TotalCount = ordered.Count,
            AvailableCourses = availableCourses,
        };
    }
}
