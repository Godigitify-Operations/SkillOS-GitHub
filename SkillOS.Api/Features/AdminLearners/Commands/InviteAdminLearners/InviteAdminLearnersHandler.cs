using ErrorOr;
using MediatR;
using SkillOS.Api.Features.InstituteStudents.Commands.InviteStudents;
using SkillOS.Api.Features.InstituteStudents.DTOs;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.AdminLearners.Commands.InviteAdminLearners;

public class InviteAdminLearnersHandler : IRequestHandler<InviteAdminLearnersCommand, ErrorOr<List<StudentInvitationDto>>>
{
    private readonly IMediator _mediator;

    public InviteAdminLearnersHandler(IMediator mediator)
    {
        _mediator = mediator;
    }

    public async Task<ErrorOr<List<StudentInvitationDto>>> Handle(
        InviteAdminLearnersCommand request,
        CancellationToken cancellationToken)
    {
        if (request.UniversityId == Guid.Empty)
        {
            return Error.Validation(ErrorCodes.Cohort.UniversityRequired, "A target institution is required to invite students.");
        }

        return await _mediator.Send(new InviteStudentsCommand
        {
            UniversityId = request.UniversityId,
            CohortId = request.CohortId,
            BatchName = request.BatchName,
            ProgrammeId = request.ProgrammeId,
            Students = request.Students
        }, cancellationToken);
    }
}
