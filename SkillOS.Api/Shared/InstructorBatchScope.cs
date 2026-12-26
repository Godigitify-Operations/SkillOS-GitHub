using Microsoft.EntityFrameworkCore;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Shared;

public sealed record InstructorBatchScopeResult(
    bool IsBatchScoped,
    Guid? InstructorId,
    List<Guid> AssignedCohortIds,
    List<int> AssignedProgrammeIds,
    List<Guid> AssignedLearnerIds,
    List<Guid> AssignedLearnerUserIds)
{
    public bool HasCohort(Guid cohortId) =>
        !IsBatchScoped || AssignedCohortIds.Contains(cohortId);
}

public interface IInstructorBatchScope
{
    Task<InstructorBatchScopeResult> ResolveAsync(Guid? universityId, CancellationToken ct);
}

public sealed class InstructorBatchScope : IInstructorBatchScope
{
    private static readonly InstructorBatchScopeResult Unrestricted =
        new(false, null, [], [], [], []);

    private readonly UserContext _userContext;
    private readonly IUserRoleRepository _userRoles;
    private readonly IInstructorRepository _instructors;
    private readonly ICohortRepository _cohorts;
    private readonly ICohortMentorRepository _cohortMentors;
    private readonly ICohortMemberRepository _cohortMembers;
    private readonly ILearnerRepository _learners;

    public InstructorBatchScope(
        UserContext userContext,
        IUserRoleRepository userRoles,
        IInstructorRepository instructors,
        ICohortRepository cohorts,
        ICohortMentorRepository cohortMentors,
        ICohortMemberRepository cohortMembers,
        ILearnerRepository learners)
    {
        _userContext = userContext;
        _userRoles = userRoles;
        _instructors = instructors;
        _cohorts = cohorts;
        _cohortMentors = cohortMentors;
        _cohortMembers = cohortMembers;
        _learners = learners;
    }

    public async Task<InstructorBatchScopeResult> ResolveAsync(Guid? universityId, CancellationToken ct)
    {
        if (_userContext.UserId == Guid.Empty)
        {
            return Unrestricted;
        }

        var activeRoles = await _userRoles.Get()
            .AsNoTracking()
            .Where(ur => ur.UserId == _userContext.UserId && !ur.IsDeleted && ur.IsActive)
            .Select(ur => ur.RoleId)
            .ToListAsync(ct);

        if (activeRoles.Contains(SystemRoles.Administrator) ||
            activeRoles.Contains(SystemRoles.InstituteAdmin) ||
            !activeRoles.Contains(SystemRoles.Instructor))
        {
            return Unrestricted;
        }

        var instructorId = await _instructors.Get()
            .AsNoTracking()
            .Where(i => !i.IsDeleted && i.UserId == _userContext.UserId)
            .Select(i => (Guid?)i.Id)
            .FirstOrDefaultAsync(ct);

        if (!instructorId.HasValue || instructorId.Value == Guid.Empty)
        {
            return new InstructorBatchScopeResult(true, null, [], [], [], []);
        }

        var assignedCohorts = await _cohorts.Get()
            .AsNoTracking()
            .Where(c => !c.IsDeleted &&
                        (!universityId.HasValue || c.UniversityId == universityId.Value) &&
                        (c.LeadInstructorId == instructorId.Value ||
                         _cohortMentors.Get().Any(cm =>
                             !cm.IsDeleted &&
                             cm.CohortId == c.Id &&
                             cm.InstructorId == instructorId.Value)))
            .Select(c => new { c.Id, c.ProgrammeId })
            .ToListAsync(ct);

        var cohortIds = assignedCohorts.Select(c => c.Id).Distinct().ToList();
        var programmeIds = assignedCohorts
            .Where(c => c.ProgrammeId.HasValue)
            .Select(c => c.ProgrammeId!.Value)
            .Distinct()
            .ToList();

        if (cohortIds.Count == 0)
        {
            return new InstructorBatchScopeResult(true, instructorId.Value, cohortIds, programmeIds, [], []);
        }

        var memberLearnerIds = await _cohortMembers.Get()
            .AsNoTracking()
            .Where(cm => !cm.IsDeleted && cm.Status == CohortMemberStatus.Active && cohortIds.Contains(cm.CohortId))
            .Select(cm => cm.LearnerId)
            .ToListAsync(ct);

        var directLearners = await _learners.Get()
            .AsNoTracking()
            .Where(l => !l.IsDeleted &&
                        ((l.CohortId.HasValue && cohortIds.Contains(l.CohortId.Value)) ||
                         memberLearnerIds.Contains(l.Id)))
            .Select(l => new { l.Id, l.UserId })
            .ToListAsync(ct);

        var learnerIds = directLearners.Select(l => l.Id).Distinct().ToList();
        var learnerUserIds = directLearners.Select(l => l.UserId).Distinct().ToList();

        return new InstructorBatchScopeResult(
            IsBatchScoped: true,
            InstructorId: instructorId.Value,
            AssignedCohortIds: cohortIds,
            AssignedProgrammeIds: programmeIds,
            AssignedLearnerIds: learnerIds,
            AssignedLearnerUserIds: learnerUserIds);
    }
}
