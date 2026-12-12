using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteStudents.DTOs;

namespace SkillOS.Api.Features.AdminLearners.Commands.InviteAdminLearners;

public class InviteAdminLearnersCommand : IRequest<ErrorOr<List<StudentInvitationDto>>>
{
    public Guid? UniversityId { get; set; }
    public Guid? CohortId { get; set; }
    public string? BatchName { get; set; }
    public int? ProgrammeId { get; set; }
    public int? Semester { get; set; }
    public List<StudentInviteItemDto> Students { get; set; } = new();
}
