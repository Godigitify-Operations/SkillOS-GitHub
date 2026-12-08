using System.Text;
using FastEndpoints;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.AdminLearners.Endpoints;

[SkillOSAccess(MenuTypes.ManageLearners, PermissionType.View)]
public class GetAdminLearnerInvitationTemplateEndpoint : EndpointWithoutRequest<FileContentHttpResult>
{
    public override void Configure()
    {
        Get("invitation-template");
        Group<AdminLearnersGroup>();
        Summary(s =>
        {
            s.Summary = "Download CSV template for bulk learner invitations";
            s.Description = "Returns a pre-formatted CSV file with headers FullName, Email, RollNumber.";
        });
    }

    public override Task<FileContentHttpResult> ExecuteAsync(CancellationToken ct)
    {
        const string csvContent = "FullName,Email,RollNumber\nJane Doe,jane.doe@university.edu,CS-2024-001\nJohn Smith,john.smith@university.edu,CS-2024-002\n";
        var bytes = Encoding.UTF8.GetBytes(csvContent);

        return Task.FromResult(TypedResults.File(
            bytes,
            contentType: "text/csv",
            fileDownloadName: "SkillOS_Learner_Invite_Template.csv"));
    }
}
