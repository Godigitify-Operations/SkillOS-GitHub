using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;

namespace SkillOS.Domain.Courses;

[Table("tbl_lab_starter_files")]
public class LabStarterFile : AuditableGuidBase
{
    public Guid LabId { get; set; }
    public CourseLab? Lab { get; set; }

    public string FileName { get; set; } = string.Empty;
    public string? Content { get; set; }
    public bool IsReadOnly { get; set; } = false;
    public int OrderIndex { get; set; }

    public override string? GetEntityName() => FileName;
}

