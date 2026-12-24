using ErrorOr;
using MediatR;
using SkillOS.Api.Features.CareerRoadmaps.DTOs;

namespace SkillOS.Api.Features.CareerRoadmaps.Queries.GetCareerRoadmap;

public record GetCareerRoadmapQuery(string? Role) : IRequest<ErrorOr<CareerRoadmapDto>>;
