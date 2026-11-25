using System.Text;
using FastEndpoints;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Http.HttpResults;
using SkillOS.Api.Attributes;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.InstituteStudents.Endpoints;

[SkillOSAccess(MenuTypes.InstituteStudents, PermissionType.View)]
public class GetInvitationTemplateEndpoint : EndpointWithoutRequest<FileContentHttpResult>
{
    public override void Configure()
    {
        Get("invitation-template");
        Group<InstituteStudentsGroup>();
        Summary(s =>
        {
            s.Summary = "Download CSV template for bulk student invitations";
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
            fileDownloadName: "SkillOS_Student_Invite_Template.csv"));
    }
}
