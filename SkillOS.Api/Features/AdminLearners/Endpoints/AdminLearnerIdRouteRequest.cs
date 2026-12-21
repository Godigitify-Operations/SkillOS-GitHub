namespace SkillOS.Api.Features.AdminLearners.Endpoints;

public sealed record AdminLearnerIdRouteRequest
{
    public Guid Id { get; init; }
}
