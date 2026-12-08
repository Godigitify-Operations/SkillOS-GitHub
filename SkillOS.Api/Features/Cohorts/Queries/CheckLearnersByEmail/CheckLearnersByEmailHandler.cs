using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.Cohorts.DTOs;
using SkillOS.Api.Features.Cohorts.Shared;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.Cohorts.Queries.CheckLearnersByEmail;

public class CheckLearnersByEmailHandler : IRequestHandler<CheckLearnersByEmailQuery, ErrorOr<List<CheckLearnerResultDto>>>
{
    private readonly ILearnerRepository _learnerRepository;
    private readonly ICohortTenantScope _tenantScope;

    public CheckLearnersByEmailHandler(
        ILearnerRepository learnerRepository,
        ICohortTenantScope tenantScope)
    {
        _learnerRepository = learnerRepository;
        _tenantScope = tenantScope;
    }

    public async Task<ErrorOr<List<CheckLearnerResultDto>>> Handle(
        CheckLearnersByEmailQuery request,
        CancellationToken cancellationToken)
    {
        var scopeResult = await _tenantScope.ResolveScopedUniversityIdAsync(PermissionType.View, cancellationToken);
        if (scopeResult.IsError)
        {
            return scopeResult.Errors;
        }
        var scopedUniversityId = scopeResult.Value;

        var normalized = (request.Emails ?? new List<string>())
            .Where(e => !string.IsNullOrWhiteSpace(e))
            .Select(e => e.Trim().ToLowerInvariant())
            .Distinct()
            .ToList();

        if (normalized.Count == 0)
        {
            return new List<CheckLearnerResultDto>();
        }

        var matched = await _learnerRepository.Get()
            .AsNoTracking()
            .Include(l => l.User)
            .Where(l => !l.IsDeleted &&
                l.User != null &&
                l.User.Email != null &&
                (!scopedUniversityId.HasValue || l.UniversityId == scopedUniversityId.Value) &&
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
