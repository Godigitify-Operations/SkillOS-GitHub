using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SkillOS.Api.Features.InstituteStudents.Commands.InviteStudents;
using SkillOS.Api.Features.InstituteStudents.DTOs;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;

namespace SkillOS.Api.Features.AdminLearners.Commands.ManageAdminLearner;

public sealed record ResendAdminLearnerInviteCommand(Guid Id) : IRequest<ErrorOr<Success>>;
public sealed record RevokeAdminLearnerInviteCommand(Guid Id) : IRequest<ErrorOr<Success>>;
public sealed record RemoveAdminLearnerCommand(Guid Id) : IRequest<ErrorOr<Success>>;
public sealed record UpdateAdminLearnerRollNumberCommand(Guid Id, string? RollNumber) : IRequest<ErrorOr<Success>>;

public sealed class ResendAdminLearnerInviteHandler(
    IStudentInvitationRepository invitations,
    IMediator mediator)
    : IRequestHandler<ResendAdminLearnerInviteCommand, ErrorOr<Success>>
{
    public async Task<ErrorOr<Success>> Handle(
        ResendAdminLearnerInviteCommand request,
        CancellationToken cancellationToken)
    {
        var invite = await invitations.Get()
            .AsNoTracking()
            .FirstOrDefaultAsync(si => si.Id == request.Id && !si.IsDeleted, cancellationToken);

        if (invite is null)
        {
            return Error.NotFound(ErrorCodes.User.NotFound, "Student invitation not found.");
        }

        var result = await mediator.Send(new InviteStudentsCommand
        {
            UniversityId = invite.UniversityId,
            CohortId = invite.CohortId,
            Semester = invite.Semester,
            Students =
            [
                new StudentInviteItemDto
                {
                    Email = invite.Email,
                    FullName = invite.FullName,
                    RollNumber = invite.RollNumber,
                },
            ],
        }, cancellationToken);

        return result.IsError ? result.Errors : Result.Success;
    }
}

public sealed class RevokeAdminLearnerInviteHandler(IStudentInvitationRepository invitations)
    : IRequestHandler<RevokeAdminLearnerInviteCommand, ErrorOr<Success>>
{
    public async Task<ErrorOr<Success>> Handle(
        RevokeAdminLearnerInviteCommand request,
        CancellationToken cancellationToken)
    {
        var invite = await invitations.Get()
            .AsTracking()
            .FirstOrDefaultAsync(si => si.Id == request.Id && !si.IsDeleted, cancellationToken);

        if (invite is null)
        {
            return Error.NotFound(ErrorCodes.User.NotFound, "Student invitation not found.");
        }

        invite.Status = InvitationStatus.Revoked;
        invite.UpdatedAt = DateTime.UtcNow;
        await invitations.SaveChangesAsync(cancellationToken);
        return Result.Success;
    }
}

public sealed class RemoveAdminLearnerHandler(
    ILearnerRepository learners,
    IStudentInvitationRepository invitations)
    : IRequestHandler<RemoveAdminLearnerCommand, ErrorOr<Success>>
{
    public async Task<ErrorOr<Success>> Handle(
        RemoveAdminLearnerCommand request,
        CancellationToken cancellationToken)
    {
        var learner = await learners.Get()
            .AsTracking()
            .FirstOrDefaultAsync(l => l.Id == request.Id && !l.IsDeleted, cancellationToken);

        if (learner is not null)
        {
            learner.IsDeleted = true;
            learner.IsActive = false;
            learner.UpdatedAt = DateTime.UtcNow;
            await learners.SaveChangesAsync(cancellationToken);
            return Result.Success;
        }

        var invite = await invitations.Get()
            .AsTracking()
            .FirstOrDefaultAsync(si => si.Id == request.Id && !si.IsDeleted, cancellationToken);

        if (invite is not null)
        {
            invite.IsDeleted = true;
            invite.UpdatedAt = DateTime.UtcNow;
            await invitations.SaveChangesAsync(cancellationToken);
            return Result.Success;
        }

        return Error.NotFound(ErrorCodes.User.NotFound, "Student record not found.");
    }
}

public sealed class UpdateAdminLearnerRollNumberHandler(
    ILearnerRepository learners,
    IStudentInvitationRepository invitations)
    : IRequestHandler<UpdateAdminLearnerRollNumberCommand, ErrorOr<Success>>
{
    public async Task<ErrorOr<Success>> Handle(
        UpdateAdminLearnerRollNumberCommand request,
        CancellationToken cancellationToken)
    {
        var trimmedRoll = string.IsNullOrWhiteSpace(request.RollNumber)
            ? null
            : request.RollNumber.Trim();

        if (trimmedRoll is not null && trimmedRoll.Length > 100)
        {
            return Error.Validation(ErrorCodes.Validation.InvalidRange, "Roll number must be 100 characters or fewer.");
        }

        var invite = await invitations.Get()
            .AsTracking()
            .FirstOrDefaultAsync(si => si.Id == request.Id && !si.IsDeleted, cancellationToken);

        if (invite is null)
        {
            var learner = await learners.Get()
                .AsNoTracking()
                .Include(l => l.User)
                .FirstOrDefaultAsync(l => l.Id == request.Id && !l.IsDeleted, cancellationToken);

            if (learner is null)
            {
                return Error.NotFound(ErrorCodes.User.NotFound, "Student record not found.");
            }

            var email = learner.User?.Email?.ToLowerInvariant();
            if (!string.IsNullOrWhiteSpace(email))
            {
                invite = await invitations.Get()
                    .AsTracking()
                    .Where(si => !si.IsDeleted && si.Email.ToLower() == email)
                    .OrderByDescending(si => si.AcceptedAt ?? si.CreatedAt)
                    .FirstOrDefaultAsync(cancellationToken);
            }

            if (invite is null)
            {
                return Error.Validation(
                    ErrorCodes.Validation.InvalidRequest,
                    "Roll number can only be assigned to institute-invited students.");
            }
        }

        invite.RollNumber = trimmedRoll;
        invite.UpdatedAt = DateTime.UtcNow;
        await invitations.SaveChangesAsync(cancellationToken);
        return Result.Success;
    }
}
