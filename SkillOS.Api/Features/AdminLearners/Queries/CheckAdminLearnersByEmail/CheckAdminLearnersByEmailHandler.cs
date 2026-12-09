using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.AdminLearners.Queries.CheckAdminLearnersByEmail;

public class CheckAdminLearnersByEmailHandler
    : IRequestHandler<CheckAdminLearnersByEmailQuery, ErrorOr<List<CheckLearnerResultDto>>>
{
    private readonly ILearnerRepository _learnerRepository;

    public CheckAdminLearnersByEmailHandler(ILearnerRepository learnerRepository)
    {
        _learnerRepository = learnerRepository;
    }

    public async Task<ErrorOr<List<CheckLearnerResultDto>>> Handle(
        CheckAdminLearnersByEmailQuery request,
        CancellationToken cancellationToken)
    {
        var normalized = (request.Emails ?? new List<string>())
            .Where(e => !string.IsNullOrWhiteSpace(e))
            .Select(e => e.Trim().ToLowerInvariant())
            .Distinct()
            .ToList();

        if (normalized.Count == 0)
        {
            return new List<CheckLearnerResultDto>();
        }

        // Same rule InviteStudentsHandler uses for "Already Enrolled": a learner in the
        // university the students are being invited into.
        var matched = await _learnerRepository.Get()
            .AsNoTracking()
            .Where(l => !l.IsDeleted &&
                l.User != null &&
                l.User.Email != null &&
                l.UniversityId == request.UniversityId &&
                normalized.Contains(l.User.Email.ToLower()))
            .Select(l => new
            {
                Email = l.User!.Email!.ToLower(),
                l.Id,
                l.FullName,
            })
            .ToListAsync(cancellationToken);

        var byEmail = matched
            .GroupBy(x => x.Email)
            .ToDictionary(g => g.Key, g => g.First());

        return normalized.Select(email =>
        {
            var hit = byEmail.GetValueOrDefault(email);
            return new CheckLearnerResultDto
            {
                Email = email,
                Found = hit != null,
                LearnerId = hit?.Id,
                FullName = hit?.FullName,
            };
        }).ToList();
    }
}
