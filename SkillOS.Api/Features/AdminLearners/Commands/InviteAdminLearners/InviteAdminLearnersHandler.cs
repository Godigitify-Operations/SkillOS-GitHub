using ErrorOr;
using MediatR;
using Microsoft.Extensions.Localization;
using SkillOS.Api.Features.InstituteStudents.Commands.InviteStudents;
using SkillOS.Api.Features.InstituteStudents.DTOs;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.AdminLearners.Commands.InviteAdminLearners;

public class InviteAdminLearnersHandler : IRequestHandler<InviteAdminLearnersCommand, ErrorOr<List<StudentInvitationDto>>>
{
    private readonly IMediator _mediator;
    private readonly IStringLocalizer _localizer;

    public InviteAdminLearnersHandler(
        IMediator mediator,
        IStringLocalizer localizer)
    {
        _mediator = mediator;
        _localizer = localizer;
    }

    public async Task<ErrorOr<List<StudentInvitationDto>>> Handle(
        InviteAdminLearnersCommand request,
        CancellationToken cancellationToken)
    {
        if (!request.UniversityId.HasValue || request.UniversityId.Value == Guid.Empty)
        {
            return Error.Validation(ErrorCodes.Cohort.UniversityRequired, _localizer[ErrorCodes.Cohort.UniversityRequired]);
        }

        return await _mediator.Send(new InviteStudentsCommand
        {
            UniversityId = request.UniversityId,
            CohortId = request.CohortId,
            BatchName = request.BatchName,
            ProgrammeId = request.ProgrammeId,
            Semester = request.Semester,
            Students = request.Students
        }, cancellationToken);
    }
}
