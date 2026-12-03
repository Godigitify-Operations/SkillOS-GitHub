using ErrorOr;
using MediatR;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.SkillPassports.Shared;
using SkillOS.Domain.Common;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.SkillPassports.Commands.RemovePassportSkill;

public sealed class RemovePassportSkillHandler : IRequestHandler<RemovePassportSkillCommand, ErrorOr<Deleted>>
{
    private readonly ISkillPassportSkillRepository _skillRepository;
    private readonly ISkillCatalogRepository _catalogRepository;
    private readonly ILearnerRepository _learnerRepository;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;

    public RemovePassportSkillHandler(
        ISkillPassportSkillRepository skillRepository,
        ISkillCatalogRepository catalogRepository,
        ILearnerRepository learnerRepository,
        UserContext userContext,
        IStringLocalizer localizer)
    {
        _skillRepository = skillRepository;
        _catalogRepository = catalogRepository;
        _learnerRepository = learnerRepository;
        _userContext = userContext;
        _localizer = localizer;
    }

    public async Task<ErrorOr<Deleted>> Handle(
        RemovePassportSkillCommand request,
        CancellationToken cancellationToken)
    {
        var userId = _userContext.UserId;
        if (userId == Guid.Empty)
        {
            return Error.Unauthorized(ErrorCodes.User.Unauthorized, _localizer[ErrorCodes.User.Unauthorized]);
        }

        var skill = await _skillRepository.GetByIdForUserAsync(request.SkillId, userId, cancellationToken);
        if (skill == null)
        {
            return Error.NotFound(ErrorCodes.SkillPassport.SkillNotFound, _localizer[ErrorCodes.SkillPassport.SkillNotFound]);
        }

        if (skill.IsVerified)
        {
            return Error.Validation(ErrorCodes.SkillPassport.VerifiedSkillProtected, _localizer[ErrorCodes.SkillPassport.VerifiedSkillProtected]);
        }

        var removedSkillName = skill.SkillName;
        var passportId = skill.SkillPassportId;

        var catalogItems = await _catalogRepository.GetLookupItemsByNamesOrAliasesAsync(
            [removedSkillName],
            cancellationToken);

        var activeSkills = await _skillRepository.GetActiveByPassportIdAsync(
            passportId,
            trackChanges: false,
            cancellationToken);

        var otherActiveExists = activeSkills.Any(s =>
            s.Id != skill.Id &&
            s.SkillName.Equals(removedSkillName, StringComparison.OrdinalIgnoreCase));

        await using var transaction = await _skillRepository.BeginTransactionAsync(cancellationToken);

        _skillRepository.StageSoftDelete(skill);

        if (!otherActiveExists)
        {
            var learnerRecord = await _learnerRepository.FindFirstAsync(l => l.UserId == userId, cancellationToken);
            if (learnerRecord?.Skills is { Count: > 0 })
            {
                var updatedSkills = learnerRecord.Skills
                    .Where(s => !s.Equals(removedSkillName, StringComparison.OrdinalIgnoreCase))
                    .ToList();

                if (updatedSkills.Count != learnerRecord.Skills.Count)
                {
                    learnerRecord.Skills = updatedSkills;
                    _learnerRepository.StageUpdate(learnerRecord);
                }
            }
        }

        await _skillRepository.SaveChangesAsync(cancellationToken);

        await SkillCatalogSubmissionHelper.RefreshUsageAndAutoPromoteAsync(
            [removedSkillName],
            catalogItems,
            _catalogRepository,
            _skillRepository,
            cancellationToken);

        await _skillRepository.CommitTransactionAsync(transaction, cancellationToken);
        return Result.Deleted;
    }
}
