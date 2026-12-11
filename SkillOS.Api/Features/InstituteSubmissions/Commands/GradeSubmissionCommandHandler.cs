using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.InstituteSubmissions.Queries;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.InstituteSubmissions.Commands;

public sealed class GradeSubmissionCommandHandler(
    IUserRepository users,
    ILearnerSubmissionRepository submissions,
    ICohortMentorRepository cohortMentors,
    UserContext user,
    IMediator mediator)
    : IRequestHandler<GradeSubmissionCommand, ErrorOr<InstituteSubmissionDetailDto>>
{
    public async Task<ErrorOr<InstituteSubmissionDetailDto>> Handle(GradeSubmissionCommand request, CancellationToken ct)
    {
        var scoped = await InstituteSubmissionAccess.ScopeSubmissionsAsync(users, submissions, cohortMentors, user.UserId, ct);
        if (scoped == null)
            return Error.Forbidden(ErrorCodes.User.Forbidden, "You do not have permission to grade submissions.");

        var authorizedId = await scoped
            .Where(x => x.Id == request.SubmissionId)
            .Select(x => (Guid?)x.Id)
            .FirstOrDefaultAsync(ct);

        if (!authorizedId.HasValue)
            return Error.NotFound(ErrorCodes.Submission.NotFound, "Submission not found.");

        var submission = await submissions.GetTrackedByIdAsync(request.SubmissionId, ct);
        if (submission == null)
            return Error.NotFound(ErrorCodes.Submission.NotFound, "Submission not found.");

        if (request.Score < 0 || request.Score > submission.MaxPoints)
            return Error.Validation(ErrorCodes.Submission.InvalidScore, $"Score must be between 0 and {submission.MaxPoints}.");

        var now = DateTime.UtcNow;
        submission.Score = request.Score;
        submission.FeedbackText = string.IsNullOrWhiteSpace(request.FeedbackText) ? null : request.FeedbackText.Trim();
        submission.Status = LearnerSubmissionStatus.Graded;
        submission.GradedByUserId = user.UserId;
        submission.GradedAt = now;
        submission.UpdatedAt = now;
        submission.UpdatedBy = user.UserId;

        await submissions.SaveChangesAsync(ct);

        return await mediator.Send(new GetInstituteSubmissionDetailQuery(submission.Id), ct);
    }
}
