using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.Enum;

namespace SkillOS.Domain.Courses;

[Table("tbl_lab_attachments")]
public class LabAttachment : AuditableGuidBase
{
    public Guid LabId { get; set; }
    public CourseLab? Lab { get; set; }

    public string Title { get; set; } = string.Empty;
    public AttachmentType Type { get; set; }
    public string Url { get; set; } = string.Empty;
    public long? FileSizeBytes { get; set; }
    public int OrderIndex { get; set; }

    public override string? GetEntityName() => Title;
}

