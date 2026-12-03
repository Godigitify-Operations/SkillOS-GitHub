using ErrorOr;
using MediatR;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.SkillPassports.DTOs;
using SkillOS.Api.Features.SkillPassports.Shared;
using SkillOS.Domain.Catalog;
using SkillOS.Domain.Common;
using SkillOS.Domain.SkillPassport;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Configuration;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.SkillPassports.Commands.SyncPassportSkills;

public sealed class SyncPassportSkillsHandler
    : IRequestHandler<SyncPassportSkillsCommand, ErrorOr<SkillPassportResponse>>
{
    private readonly ISkillPassportRepository _passportRepository;
    private readonly ISkillPassportSkillRepository _skillRepository;
    private readonly ISkillCatalogRepository _catalogRepository;
    private readonly IUserRepository _userRepository;
    private readonly ILearnerRepository _learnerRepository;
    private readonly UserContext _userContext;
    private readonly IStringLocalizer _localizer;
    private readonly AppConfiguration _appConfig;

    public SyncPassportSkillsHandler(
        ISkillPassportRepository passportRepository,
        ISkillPassportSkillRepository skillRepository,
        ISkillCatalogRepository catalogRepository,
        IUserRepository userRepository,
        ILearnerRepository learnerRepository,
        UserContext userContext,
        IStringLocalizer localizer,
        AppConfiguration appConfig)
    {
        _passportRepository = passportRepository;
        _skillRepository = skillRepository;
        _catalogRepository = catalogRepository;
        _userRepository = userRepository;
        _learnerRepository = learnerRepository;
        _userContext = userContext;
        _localizer = localizer;
        _appConfig = appConfig;
    }

    public async Task<ErrorOr<SkillPassportResponse>> Handle(
        SyncPassportSkillsCommand request,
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

        var rawDesiredNames = request.Skills
            .Where(s => !string.IsNullOrWhiteSpace(s))
            .Select(s => s.Trim())
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        // Load tracked skills directly without including SkillPassport so StageBulkSoftDelete
        // only updates SkillPassportSkill rows and does not mark SkillPassport Modified.
        var existingActive = await _skillRepository.GetActiveByPassportIdAsync(
            passport.Id,
            trackChanges: true,
            cancellationToken);

        var matchedCatalog = await _catalogRepository.GetLookupItemsByNamesOrAliasesAsync(
            rawDesiredNames,
            cancellationToken);
        var maps = SkillCatalogSubmissionHelper.BuildLookupMaps(matchedCatalog);

        // Resolve desired skills against Approved, Pending, Blocked/Inactive, or merged Canonical aliases
        var newPendingCatalogItems = new List<SkillCatalogItem>();
        var resolvedDesired = new List<SkillCatalogSubmissionHelper.ResolvedCatalogSkill>();
        var desiredSet = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        foreach (var rawName in rawDesiredNames)
        {
            var resolved = SkillCatalogSubmissionHelper.ResolveOrCreatePending(
                rawName,
                explicitCategory: null,
                submittedByUserId: userId,
                maps);

            if (!desiredSet.Add(resolved.Name))
            {
                continue;
            }

            if (resolved.IsNewPending && resolved.CatalogItem != null)
            {
                newPendingCatalogItems.Add(resolved.CatalogItem);
            }

            resolvedDesired.Add(resolved);
        }

        if (newPendingCatalogItems.Count > 0)
        {
            var existingPendingCount = await _catalogRepository.CountPendingBySubmittedUserAsync(userId, cancellationToken);
            if (existingPendingCount + newPendingCatalogItems.Count > SkillCatalogSubmissionHelper.MaxPendingSubmissionsPerUser)
            {
                return Error.Validation(ErrorCodes.Validation.InvalidRange, _localizer[ErrorCodes.Validation.InvalidRange]);
            }
        }

        var toRemove = existingActive
            .Where(s => !s.IsVerified && !desiredSet.Contains(s.SkillName))
            .ToList();

        var existingNamesSet = new HashSet<string>(
            existingActive.Select(s => s.SkillName),
            StringComparer.OrdinalIgnoreCase);

        var nextOrder = (existingActive.Select(s => (int?)s.DisplayOrder).Max() ?? 0) + 1;
        var toAdd = new List<SkillPassportSkill>();

        foreach (var resolved in resolvedDesired)
        {
            if (existingNamesSet.Contains(resolved.Name))
            {
                continue;
            }

            toAdd.Add(SkillPassportSkill.Create(
                passport.Id,
                resolved.Category,
                resolved.Name,
                iconKey: resolved.IconKey,
                isVerified: false,
                source: "manual",
                displayOrder: nextOrder++));
        }

        var resultingSkillCount = existingActive.Count - toRemove.Count + toAdd.Count;
        if (resultingSkillCount > SkillCatalogSubmissionHelper.MaxSkillsPerPassport)
        {
            return Error.Validation(ErrorCodes.Validation.InvalidRange, _localizer[ErrorCodes.Validation.InvalidRange]);
        }

        await using var transaction = await _skillRepository.BeginTransactionAsync(cancellationToken);

        if (newPendingCatalogItems.Count > 0)
        {
            await _catalogRepository.EnsurePendingItemsIdempotentAsync(newPendingCatalogItems, cancellationToken);
        }

        if (toRemove.Count > 0)
        {
            _skillRepository.StageBulkSoftDelete(toRemove);
        }

        if (toAdd.Count > 0)
        {
            _skillRepository.StageBulkAdd(toAdd);
        }

        var learnerRecord = await _learnerRepository.FindFirstAsync(l => l.Id == passport.LearnerId, cancellationToken);
        if (learnerRecord != null)
        {
            var verifiedNames = existingActive
                .Where(s => s.IsVerified)
                .Select(s => s.SkillName);

            learnerRecord.Skills = verifiedNames
                .Concat(desiredSet)
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();

            _learnerRepository.StageUpdate(learnerRecord);
        }

        await _skillRepository.SaveChangesAsync(cancellationToken);

        var affectedNames = toAdd.Select(s => s.SkillName)
            .Concat(toRemove.Select(s => s.SkillName))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        if (affectedNames.Count > 0)
        {
            var refreshItems = await _catalogRepository.GetLookupItemsByNamesOrAliasesAsync(
                affectedNames,
                cancellationToken);

            await SkillCatalogSubmissionHelper.RefreshUsageAndAutoPromoteAsync(
                affectedNames,
                refreshItems,
                _catalogRepository,
                _skillRepository,
                cancellationToken);
        }

        await _skillRepository.CommitTransactionAsync(transaction, cancellationToken);

        var updated = await _passportRepository.GetFullByUserIdAsync(userId, trackChanges: false, cancellationToken);
        return SkillPassportMapper.ToResponse(updated!, SkillPassportMapper.ResolveShareBaseUrl(_appConfig));
    }
}
