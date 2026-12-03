using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using Npgsql;
using SkillOS.Api.Features.SkillPassports.DTOs;
using SkillOS.Api.Features.SkillPassports.Shared;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Domain.SkillPassport;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.SkillPassports.Commands.AddPassportSkill;

public sealed class AddPassportSkillHandler : IRequestHandler<AddPassportSkillCommand, ErrorOr<SkillPassportSkillItemDto>>
{
    private readonly ISkillPassportRepository _passportRepository;
    private readonly ISkillPassportSkillRepository _skillRepository;
    private readonly ISkillCatalogRepository _catalogRepository;
    private readonly IUserRepository _userRepository;
    private readonly ILearnerRepository _learnerRepository;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;

    public AddPassportSkillHandler(
        ISkillPassportRepository passportRepository,
        ISkillPassportSkillRepository skillRepository,
        ISkillCatalogRepository catalogRepository,
        IUserRepository userRepository,
        ILearnerRepository learnerRepository,
        UserContext userContext,
        IStringLocalizer localizer)
    {
        _passportRepository = passportRepository;
        _skillRepository = skillRepository;
        _catalogRepository = catalogRepository;
        _userRepository = userRepository;
        _learnerRepository = learnerRepository;
        _userContext = userContext;
        _localizer = localizer;
    }

    public async Task<ErrorOr<SkillPassportSkillItemDto>> Handle(
        AddPassportSkillCommand request,
        CancellationToken cancellationToken)
    {
        var userId = _userContext.UserId;
        if (userId == Guid.Empty)
        {
            return Error.Unauthorized(ErrorCodes.User.Unauthorized, _localizer[ErrorCodes.User.Unauthorized]);
        }

        var passport = await _passportRepository.GetByUserIdAsync(userId, cancellationToken)
            ?? await SkillPassportInitializer.GetOrCreateForUserAsync(
                _passportRepository,
                _catalogRepository,
                _userRepository,
                _learnerRepository,
                userId,
                createLearnerIfMissing: false,
                cancellationToken);

        if (passport == null)
        {
            return Error.NotFound(ErrorCodes.SkillPassport.NotFound, _localizer[ErrorCodes.SkillPassport.NotFound]);
        }

        var activeSkills = await _skillRepository.GetActiveByPassportIdAsync(
            passport.Id,
            trackChanges: false,
            cancellationToken);

        if (activeSkills.Count >= SkillCatalogSubmissionHelper.MaxSkillsPerPassport)
        {
            return Error.Validation(ErrorCodes.Validation.InvalidRange, _localizer[ErrorCodes.Validation.InvalidRange]);
        }

        var matchedCatalog = await _catalogRepository.GetLookupItemsByNamesOrAliasesAsync(
            [request.SkillName],
            cancellationToken);
        var maps = SkillCatalogSubmissionHelper.BuildLookupMaps(matchedCatalog);
        var resolved = SkillCatalogSubmissionHelper.ResolveOrCreatePending(
            request.SkillName,
            request.Category,
            userId,
            maps);

        var exists = activeSkills.Any(s =>
            s.SkillName.Equals(resolved.Name, StringComparison.OrdinalIgnoreCase));

        if (exists)
        {
            return Error.Conflict(ErrorCodes.SkillPassport.SkillAlreadyExists, _localizer[ErrorCodes.SkillPassport.SkillAlreadyExists]);
        }

        if (resolved.IsNewPending)
        {
            var pendingCount = await _catalogRepository.CountPendingBySubmittedUserAsync(userId, cancellationToken);
            if (pendingCount >= SkillCatalogSubmissionHelper.MaxPendingSubmissionsPerUser)
            {
                return Error.Validation(ErrorCodes.Validation.InvalidRange, _localizer[ErrorCodes.Validation.InvalidRange]);
            }
        }

        var nextOrder = (activeSkills
            .Where(s => s.Category == resolved.Category)
            .Select(s => (int?)s.DisplayOrder)
            .Max() ?? 0) + 1;

        var entity = SkillPassportSkill.Create(
            passport.Id,
            resolved.Category,
            resolved.Name,
            iconKey: resolved.IconKey,
            isVerified: false,
            source: "manual",
            displayOrder: nextOrder);

        await using var transaction = await _skillRepository.BeginTransactionAsync(cancellationToken);

        if (resolved.IsNewPending && resolved.CatalogItem != null)
        {
            await _catalogRepository.EnsurePendingItemsIdempotentAsync([resolved.CatalogItem], cancellationToken);
        }

        _skillRepository.StageAdd(entity);

        // Keep Learner.Skills in sync with passport additions
        var learnerRecord = await _learnerRepository.FindFirstAsync(l => l.Id == passport.LearnerId, cancellationToken);
        if (learnerRecord != null)
        {
            var learnerSkills = learnerRecord.Skills?.ToList() ?? new List<string>();
            if (!learnerSkills.Contains(resolved.Name, StringComparer.OrdinalIgnoreCase))
            {
                learnerSkills.Add(resolved.Name);
                learnerRecord.Skills = learnerSkills;
                _learnerRepository.StageUpdate(learnerRecord);
            }
        }

        try
        {
            await _skillRepository.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            return Error.Conflict(ErrorCodes.SkillPassport.SkillAlreadyExists, _localizer[ErrorCodes.SkillPassport.SkillAlreadyExists]);
        }

        var refreshItems = resolved.IsNewPending
            ? await _catalogRepository.GetLookupItemsByNamesOrAliasesAsync([resolved.Name], cancellationToken)
            : maps.AllItems;

        await SkillCatalogSubmissionHelper.RefreshUsageAndAutoPromoteAsync(
            [resolved.Name],
            refreshItems,
            _catalogRepository,
            _skillRepository,
            cancellationToken);

        await _skillRepository.CommitTransactionAsync(transaction, cancellationToken);

        return new SkillPassportSkillItemDto
        {
            Id = entity.Id,
            Category = entity.Category.ToDisplayName(),
            Name = entity.SkillName,
            IconKey = entity.IconKey,
            IsVerified = entity.IsVerified,
            Source = entity.Source,
        };
    }
}
