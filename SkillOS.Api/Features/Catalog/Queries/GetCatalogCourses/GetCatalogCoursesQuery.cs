using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Catalog.DTOs;

namespace SkillOS.Api.Features.Catalog.Queries.GetCatalogCourses;

public record GetCatalogCoursesQuery(string? Stage) : IRequest<ErrorOr<CoursesCatalogResponse>>;
