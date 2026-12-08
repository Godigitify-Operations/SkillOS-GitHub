using ErrorOr;
using MediatR;
using SkillOS.Api.Features.AdminLearners.DTOs;

namespace SkillOS.Api.Features.AdminLearners.Queries.GetAdminLearnerBatches;

public class GetAdminLearnerBatchesQuery : IRequest<ErrorOr<GetAdminLearnerBatchesResponseDto>>
{
    public Guid? UniversityId { get; set; }
}
