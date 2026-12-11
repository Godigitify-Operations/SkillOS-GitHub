using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Courses.DTOs;

namespace SkillOS.Api.Features.Courses.Queries.GetAdminCourseDetail;

public record GetAdminCourseDetailQuery(string Slug) : IRequest<ErrorOr<AdminCourseDetailDto>>;
