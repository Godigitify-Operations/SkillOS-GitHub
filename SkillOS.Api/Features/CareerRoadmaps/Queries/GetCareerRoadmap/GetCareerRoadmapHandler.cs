using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.CareerRoadmaps.DTOs;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.CareerRoadmaps.Queries.GetCareerRoadmap;

public class GetCareerRoadmapHandler : IRequestHandler<GetCareerRoadmapQuery, ErrorOr<CareerRoadmapDto>>
{
    private readonly ICareerRoadmapRepository _roadmaps;

    public GetCareerRoadmapHandler(ICareerRoadmapRepository roadmaps)
    {
        _roadmaps = roadmaps;
    }

    public async Task<ErrorOr<CareerRoadmapDto>> Handle(
        GetCareerRoadmapQuery request,
        CancellationToken cancellationToken)
    {
        var baseQuery = _roadmaps.Get()
            .AsNoTracking()
            .Include(r => r.TechRole)
            .Include(r => r.Stages.Where(s => !s.IsDeleted && s.IsActive))
            .Where(r => !r.IsDeleted && r.IsActive);

        Domain.Catalog.CareerRoadmap? roadmap = null;

        var requestedRole = request.Role?.Trim();
        if (!string.IsNullOrEmpty(requestedRole))
        {
            var normalized = requestedRole.ToLower();
            roadmap = await baseQuery
                .FirstOrDefaultAsync(
                    r => r.RoleTitle.ToLower() == normalized
                         || (r.TechRole != null && r.TechRole.Title.ToLower() == normalized),
                    cancellationToken);
        }

        roadmap ??= await baseQuery
            .OrderByDescending(r => r.IsDefault)
            .FirstOrDefaultAsync(cancellationToken);

        if (roadmap == null)
        {
            return Error.NotFound("CareerRoadmap.NotFound", "No career roadmap is configured yet.");
        }

        return new CareerRoadmapDto
        {
            Id = roadmap.Id,
            TechRoleId = roadmap.TechRoleId,
            RoleTitle = roadmap.RoleTitle,
            Title = roadmap.Title,
            Description = roadmap.Description,
            IsDefault = roadmap.IsDefault,
            Stages = roadmap.Stages
                .OrderBy(s => s.Order)
                .Select(s => new CareerRoadmapStageDto
                {
                    Id = s.Id,
                    Order = s.Order,
                    Name = s.Name,
                    Description = s.Description,
                    SkillKeywords = (s.SkillKeywords ?? string.Empty)
                        .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                        .Select(k => k.ToLowerInvariant())
                        .Distinct()
                        .ToList(),
                    SearchQuery = s.SearchQuery,
                    CtaHref = s.CtaHref,
                    CourseDetailId = s.CourseDetailId,
                })
                .ToList(),
        };
    }
}
