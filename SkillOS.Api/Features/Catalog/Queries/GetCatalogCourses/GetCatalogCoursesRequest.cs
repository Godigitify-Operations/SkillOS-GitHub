using FastEndpoints;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Shared;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Features.Catalog.Queries.GetCatalogCourses;

public class GetCatalogCoursesRequest
{
    public string? Stage { get; set; }
}
