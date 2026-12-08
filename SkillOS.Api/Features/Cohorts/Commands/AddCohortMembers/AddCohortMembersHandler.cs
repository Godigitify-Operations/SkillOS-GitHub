using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Universities;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.Cohorts.Commands.AddCohortMembers;

public class AddCohortMembersHandler : IRequestHandler<AddCohortMembersCommand, ErrorOr<List<CohortMemberDto>>>
{
    private readonly ICohortRepository _cohortRepository;
    private readonly ICohortMemberRepository _memberRepository;
    private readonly ILearnerRepository _learnerRepository;
    private readonly IStringLocalizer _localizer;

    public AddCohortMembersHandler(
        ICohortRepository cohortRepository,
        ICohortMemberRepository memberRepository,
        ILearnerRepository learnerRepository,
        IStringLocalizer localizer)
    {
        _cohortRepository = cohortRepository;
        _memberRepository = memberRepository;
        _learnerRepository = learnerRepository;
        _localizer = localizer;
    }

    public async Task<ErrorOr<List<CohortMemberDto>>> Handle(
        AddCohortMembersCommand request,
        CancellationToken cancellationToken)
    {
        var cohort = await _cohortRepository.Get()
            .FirstOrDefaultAsync(c => c.Id == request.CohortId && !c.IsDeleted, cancellationToken);

        if (cohort == null)
        {
            return Error.NotFound(ErrorCodes.Cohort.NotFound, _localizer[ErrorCodes.Cohort.NotFound]);
        }

        if (cohort.Status == CohortStatus.Cancelled)
        {
            return Error.Validation(ErrorCodes.Cohort.Cancelled, _localizer[ErrorCodes.Cohort.Cancelled]);
        }

        var normalizedEmails = (request.Emails ?? new List<string>())
            .Where(e => !string.IsNullOrWhiteSpace(e))
            .Select(e => e.Trim().ToLowerInvariant())
            .Distinct()
            .ToList();

        if (normalizedEmails.Count == 0)
        {
            return Error.Validation(ErrorCodes.Cohort.EmailsRequired, _localizer[ErrorCodes.Cohort.EmailsRequired]);
        }

        var learners = await _learnerRepository.Get()
            .AsTracking()
            .Include(l => l.User)
            .Where(l => !l.IsDeleted && l.User != null && l.User.Email != null && normalizedEmails.Contains(l.User.Email.ToLower()))
            .ToListAsync(cancellationToken);

        if (learners.Count == 0)
        {
            return Error.NotFound(ErrorCodes.Cohort.LearnersNotFound, _localizer[ErrorCodes.Cohort.LearnersNotFound]);
        }

        var activeLearnerIds = await _memberRepository.Get()
            .Where(m => m.CohortId == cohort.Id && !m.IsDeleted && m.Status == CohortMemberStatus.Active)
            .Select(m => m.LearnerId)
            .ToListAsync(cancellationToken);

        var activeSet = activeLearnerIds.ToHashSet();
        var toAdd = learners.Where(l => !activeSet.Contains(l.Id)).ToList();

        if (cohort.MaxSeats.HasValue && activeLearnerIds.Count + toAdd.Count > cohort.MaxSeats.Value)
        {
            return Error.Validation(ErrorCodes.Cohort.Full, _localizer[ErrorCodes.Cohort.Full]);
        }

        var now = DateTime.UtcNow;
        var addedMembers = new List<CohortMember>();

        foreach (var learner in toAdd)
        {
            var member = new CohortMember
            {
                Id = Guid.CreateVersion7(),
                CohortId = cohort.Id,
                LearnerId = learner.Id,
                Status = CohortMemberStatus.Active,
                JoinedAt = now,
                EnrollmentSource = request.EnrollmentSource,
                IsActive = true,
            };
            addedMembers.Add(member);

            if (cohort.CohortType == CohortType.University && learner.CohortId == null)
            {
                learner.CohortId = cohort.Id;
                learner.UniversityId ??= cohort.UniversityId;
            }
        }

        if (addedMembers.Count > 0)
        {
            await _memberRepository.BulkAddAsync(addedMembers, cancellationToken);
        }

        var learnerById = learners.ToDictionary(l => l.Id);
        return addedMembers.Select(m =>
        {
            var l = learnerById[m.LearnerId];
            return new CohortMemberDto
            {
                Id = m.Id,
                CohortId = m.CohortId,
                LearnerId = m.LearnerId,
                FullName = l.FullName,
                Email = l.User?.Email ?? string.Empty,
                Status = m.Status,
                JoinedAt = m.JoinedAt,
                EnrollmentSource = m.EnrollmentSource,
            };
        }).ToList();
    }
}
