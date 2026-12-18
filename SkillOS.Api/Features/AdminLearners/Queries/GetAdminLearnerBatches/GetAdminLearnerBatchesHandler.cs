using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.AdminLearners.DTOs;
using SkillOS.Api.Features.InstituteStudents.DTOs;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.AdminLearners.Queries.GetAdminLearnerBatches;

public class GetAdminLearnerBatchesHandler : IRequestHandler<GetAdminLearnerBatchesQuery, ErrorOr<GetAdminLearnerBatchesResponseDto>>
{
    private readonly IUniversityRepository _universityRepository;
    private readonly ICohortRepository _cohortRepository;
    private readonly ILearnerRepository _learnerRepository;
    private readonly IStudentInvitationRepository _studentInvitationRepository;
    private readonly IStringLocalizer _localizer;

    public GetAdminLearnerBatchesHandler(
        IUniversityRepository universityRepository,
        ICohortRepository cohortRepository,
        ILearnerRepository learnerRepository,
        IStudentInvitationRepository studentInvitationRepository,
        IStringLocalizer localizer)
    {
        _universityRepository = universityRepository;
        _cohortRepository = cohortRepository;
        _learnerRepository = learnerRepository;
        _studentInvitationRepository = studentInvitationRepository;
        _localizer = localizer;
    }

    public async Task<ErrorOr<GetAdminLearnerBatchesResponseDto>> Handle(
        GetAdminLearnerBatchesQuery request,
        CancellationToken cancellationToken)
    {
        var universities = await _universityRepository.Get()
            .Where(u => !u.IsDeleted)
            .OrderBy(u => u.Name)
            .Select(u => new AdminUniversityOptionDto
            {
                Id = u.Id,
                Name = u.Name,
                LogoUrl = u.LogoUrl
            })
            .ToListAsync(cancellationToken);

        var selected = request.UniversityId.HasValue
            ? universities.FirstOrDefault(u => u.Id == request.UniversityId.Value)
            : null;

        if (request.UniversityId.HasValue && selected == null)
        {
            return Error.NotFound(ErrorCodes.Institute.NotFound, _localizer[ErrorCodes.Institute.NotFound]);
        }

        var selectedUniversityId = selected?.Id;

        var configuredCohorts = await _cohortRepository.Get()
            .AsNoTracking()
            .Where(c => !c.IsDeleted && c.IsActive &&
                c.Status != CohortStatus.Cancelled &&
                c.Status != CohortStatus.Completed &&
                (!selectedUniversityId.HasValue || c.UniversityId == selectedUniversityId.Value))
            .OrderBy(c => c.Name)
            .ToListAsync(cancellationToken);

        var enrolledLearnerCounts = await _learnerRepository.Get()
            .Where(l => (!selectedUniversityId.HasValue || l.UniversityId == selectedUniversityId.Value) && l.CohortId != null && !l.IsDeleted)
            .GroupBy(l => l.CohortId!.Value)
            .Select(g => new { CohortId = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        var pendingInvitationCounts = await _studentInvitationRepository.Get()
            .Where(si => si.UniversityId == selectedUniversityId && !si.IsDeleted && si.Status == InvitationStatus.Pending)
            .GroupBy(si => new { si.CohortId, si.BatchName })
            .Select(g => new { g.Key.CohortId, g.Key.BatchName, Count = g.Count() })
            .ToListAsync(cancellationToken);

        static string Normalize(string? value) =>
            (value ?? string.Empty).Trim().Replace("_", " ").Replace("-", " ");

        var batches = new List<BatchOptionDto>();
        foreach (var c in configuredCohorts)
        {
            var enrolled = enrolledLearnerCounts.Where(x => x.CohortId == c.Id).Sum(x => x.Count);
            var pending = pendingInvitationCounts
                .Where(x => x.CohortId == c.Id || string.Equals(Normalize(x.BatchName), Normalize(c.Name), StringComparison.OrdinalIgnoreCase))
                .Sum(x => x.Count);

            batches.Add(new BatchOptionDto
            {
                Id = c.Id,
                Name = c.Name,
                Code = c.Code,
                StartYear = c.StartYear ?? (c.StartDate != default ? c.StartDate.Year : null),
                EndYear = c.EndYear ?? (c.EndDate != default ? c.EndDate.Year : null),
                ProgrammeId = c.ProgrammeId,
                CurrentSemester = c.CurrentSemester,
                Semesters = c.Semesters?.OrderBy(s => s).ToList() ?? new List<int>(),
                StudentCount = enrolled + pending
            });
        }

        return new GetAdminLearnerBatchesResponseDto
        {
            UniversityId = selected?.Id,
            UniversityName = selected?.Name ?? "Global (No Institution)",
            UniversityLogoUrl = selected?.LogoUrl,
            Universities = universities,
            Batches = batches
        };
    }
}
