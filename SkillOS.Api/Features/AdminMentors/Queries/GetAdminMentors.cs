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
                    c.InstructorId != SystemInstructors.DefaultSkillOsInstructorId &&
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

        var pendingInvitedCourseIds = await mentorInvitations.Get()
            .AsNoTracking()
            .Where(mi => !mi.CohortId.HasValue &&
                         !mi.UniversityId.HasValue &&
                         !mi.IsDeleted &&
                         mi.Status == InvitationStatus.Pending &&
                         mi.ExpiresAt > now &&
                         mi.CourseId.HasValue)
            .Select(mi => mi.CourseId!.Value)
            .Distinct()
            .ToListAsync(cancellationToken);

        var pendingCourseIdSet = pendingInvitedCourseIds.ToHashSet();

        var availableCourses = standaloneCourses
            .Where(c => !c.HasActiveAssignedInstructor && !pendingCourseIdSet.Contains(c.Id))
            .Select(c => new AdminMentorCourseDto(c.Id, c.Title, c.Slug, c.CourseCode))
            .ToList();

        var baseMentorsQuery = instructors.Get()
            .AsNoTracking()
            .Where(i => !i.IsDeleted &&
                        ((i.User != null &&
                          !i.User.IsDeleted &&
                          i.User.UserRoles.Any(ur => !ur.IsDeleted && ur.IsActive && ur.RoleId == SystemRoles.SkillOSMentor)) ||
                         i.Courses.Any(c => !c.IsDeleted && !c.ProgrammeCourses.Any(pc => !pc.IsDeleted))));

        var baseInvitesQuery = mentorInvitations.Get()
            .AsNoTracking()
            .IgnoreQueryFilters()
            .Where(mi => !mi.CohortId.HasValue &&
                         !mi.UniversityId.HasValue &&
                         ((!mi.IsDeleted && mi.Status != InvitationStatus.Accepted) ||
                          (mi.IsDeleted && mi.Status == InvitationStatus.Revoked)) &&
                         !instructors.Get().Any(i =>
                             !i.IsDeleted &&
                             i.User != null &&
                             !i.User.IsDeleted &&
                             i.User.Email != null &&
                             i.User.Email.ToLower() == mi.Email.ToLower() &&
                             (i.User.UserRoles.Any(ur => !ur.IsDeleted && ur.IsActive && ur.RoleId == SystemRoles.SkillOSMentor) ||
                              i.Courses.Any(c => !c.IsDeleted && !c.ProgrammeCourses.Any(pc => !pc.IsDeleted)))));

        var totalMentorsCount =
            await baseMentorsQuery.CountAsync(cancellationToken) +
            await baseInvitesQuery.CountAsync(cancellationToken);

        var activeMentorsCount = await baseMentorsQuery
            .CountAsync(i => i.User != null && i.User.IsActive, cancellationToken);

        var pendingInvitesCount = await baseInvitesQuery
            .CountAsync(
                mi => !mi.IsDeleted && mi.Status == InvitationStatus.Pending && mi.ExpiresAt > now,
                cancellationToken);

        var summary = new AdminMentorsSummaryDto(
            TotalMentors: totalMentorsCount,
            ActiveMentors: activeMentorsCount,
            PendingInvites: pendingInvitesCount,
            AssignedCourses: standaloneCourses.Count);

        var filteredMentors = baseMentorsQuery;
        var filteredInvites = baseInvitesQuery;

        if (!string.IsNullOrWhiteSpace(request.Course))
        {
            var courseTerm = request.Course.Trim();
            var coursePattern = $"%{courseTerm}%";
            var matchesUnassigned = "Unassigned".Contains(courseTerm, StringComparison.OrdinalIgnoreCase);

            filteredMentors = filteredMentors.Where(i =>
                courses.Get().Any(c =>
                    c.InstructorId == i.Id &&
                    !c.IsDeleted &&
                    !c.ProgrammeCourses.Any(pc => !pc.IsDeleted) &&
                    (EF.Functions.ILike(c.Title, coursePattern) ||
                     (c.CourseCode != null && EF.Functions.ILike(c.CourseCode, coursePattern)))) ||
                (matchesUnassigned && !courses.Get().Any(c =>
                    c.InstructorId == i.Id &&
                    !c.IsDeleted &&
                    !c.ProgrammeCourses.Any(pc => !pc.IsDeleted))));

            filteredInvites = filteredInvites.Where(mi =>
                (mi.CourseId.HasValue && courses.Get().Any(c =>
                    c.Id == mi.CourseId.Value &&
                    !c.IsDeleted &&
                    !c.ProgrammeCourses.Any(pc => !pc.IsDeleted) &&
                    (EF.Functions.ILike(c.Title, coursePattern) ||
                     (c.CourseCode != null && EF.Functions.ILike(c.CourseCode, coursePattern))))) ||
                (matchesUnassigned && !mi.CourseId.HasValue));
        }

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var termPattern = $"%{request.Search.Trim()}%";

            filteredMentors = filteredMentors.Where(i =>
                EF.Functions.ILike(i.Name, termPattern) ||
                (i.User != null && i.User.Email != null && EF.Functions.ILike(i.User.Email, termPattern)) ||
                EF.Functions.ILike(
                    i.Title != null && i.Title.Trim() != "" ? i.Title : "SkillOS Mentor",
                    termPattern) ||
                courses.Get().Any(c =>
                    c.InstructorId == i.Id &&
                    !c.IsDeleted &&
                    !c.ProgrammeCourses.Any(pc => !pc.IsDeleted) &&
                    (EF.Functions.ILike(c.Title, termPattern) ||
                     (c.CourseCode != null && EF.Functions.ILike(c.CourseCode, termPattern)))));

            filteredInvites = filteredInvites.Where(mi =>
                (mi.FullName != null && EF.Functions.ILike(mi.FullName, termPattern)) ||
                EF.Functions.ILike(mi.Email, termPattern) ||
                EF.Functions.ILike("SkillOS Mentor", termPattern) ||
                (mi.CourseId.HasValue && courses.Get().Any(c =>
                    c.Id == mi.CourseId.Value &&
                    !c.IsDeleted &&
                    !c.ProgrammeCourses.Any(pc => !pc.IsDeleted) &&
                    (EF.Functions.ILike(c.Title, termPattern) ||
                     (c.CourseCode != null && EF.Functions.ILike(c.CourseCode, termPattern))))));
        }

        var combined = filteredMentors
            .Select(i => new MentorCombinedRow
            {
                Id = i.Id,
                RowKind = "mentor",
                InstructorId = i.Id,
                UserId = i.UserId,
                FullName = i.Name,
                Email = i.User != null ? i.User.Email ?? string.Empty : string.Empty,
                Title = i.Title != null && i.Title.Trim() != "" ? i.Title : "SkillOS Mentor",
                Status = i.User != null && i.User.IsActive ? "Active" : "Inactive",
                CreatedAt = i.CreatedAt,
                AcceptedAt = i.User != null ? i.User.CreatedAt : null,
                ExpiresAt = null,
                InviteCourseId = null,
            })
            .Concat(filteredInvites.Select(mi => new MentorCombinedRow
            {
                Id = mi.Id,
                RowKind = "invite",
                InstructorId = mi.InstructorId,
                UserId = mi.UserId,
                FullName = mi.FullName != null && mi.FullName.Trim() != "" ? mi.FullName : mi.Email,
                Email = mi.Email,
                Title = "SkillOS Mentor",
                Status = mi.Status == InvitationStatus.Revoked
                    ? "Revoked"
                    : (mi.Status == InvitationStatus.Pending && mi.ExpiresAt <= now) || mi.Status == InvitationStatus.Expired
                        ? "Expired"
                        : "Pending",
                CreatedAt = mi.CreatedAt,
                AcceptedAt = null,
                ExpiresAt = mi.ExpiresAt,
                InviteCourseId = mi.CourseId,
            }));

        if (!string.IsNullOrWhiteSpace(request.Status) &&
            !string.Equals(request.Status, "all", StringComparison.OrdinalIgnoreCase))
        {
            var statusLower = request.Status.Trim().ToLower();
            combined = combined.Where(r => r.Status.ToLower() == statusLower);
        }

        if (!string.IsNullOrWhiteSpace(request.Mentor))
        {
            var mentorPattern = $"%{request.Mentor.Trim()}%";
            combined = combined.Where(r =>
                EF.Functions.ILike(r.FullName, mentorPattern) ||
                EF.Functions.ILike(r.Email, mentorPattern));
        }

        if (!string.IsNullOrWhiteSpace(request.Title))
        {
            var titlePattern = $"%{request.Title.Trim()}%";
            combined = combined.Where(r => EF.Functions.ILike(r.Title, titlePattern));
        }

        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);

        var totalCount = await combined.CountAsync(cancellationToken);

        var pagedRows = await combined
            .OrderByDescending(r => r.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        var coursesById = standaloneCourses.ToDictionary(
            c => c.Id,
            c => new AdminMentorCourseDto(c.Id, c.Title, c.Slug, c.CourseCode));

        var items = pagedRows.Select(r =>
        {
            var assigned = r.RowKind == "mentor"
                ? coursesByInstructorId.GetValueOrDefault(r.Id, [])
                : r.InviteCourseId.HasValue && coursesById.TryGetValue(r.InviteCourseId.Value, out var courseDto)
                    ? new List<AdminMentorCourseDto> { courseDto }
                    : new List<AdminMentorCourseDto>();

            return new AdminMentorRowDto
            {
                Id = r.Id,
                RowKind = r.RowKind,
                InstructorId = r.InstructorId,
                UserId = r.UserId,
                FullName = r.FullName,
                Email = r.Email,
                Title = r.Title,
                Status = r.Status,
                AssignedCourses = assigned,
                CreatedAt = r.CreatedAt,
                AcceptedAt = r.AcceptedAt,
                ExpiresAt = r.ExpiresAt,
            };
        }).ToList();

        return new AdminMentorsResponseDto
        {
            Summary = summary,
            Items = items,
            TotalCount = totalCount,
            AvailableCourses = availableCourses,
        };
    }

    private sealed class MentorCombinedRow
    {
        public Guid Id { get; init; }
        public string RowKind { get; init; } = string.Empty;
        public Guid? InstructorId { get; init; }
        public Guid? UserId { get; init; }
        public string FullName { get; init; } = string.Empty;
        public string Email { get; init; } = string.Empty;
        public string Title { get; init; } = string.Empty;
        public string Status { get; init; } = string.Empty;
        public DateTime CreatedAt { get; init; }
        public DateTime? AcceptedAt { get; init; }
        public DateTime? ExpiresAt { get; init; }
        public Guid? InviteCourseId { get; init; }
    }
}
