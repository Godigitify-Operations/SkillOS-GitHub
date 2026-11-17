using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;

namespace SkillOS.Domain.Courses;

[Table("tbl_lab_test_cases")]
public class LabTestCase : AuditableGuidBase
{
    public Guid LabId { get; set; }
    public CourseLab? Lab { get; set; }

    public string Title { get; set; } = string.Empty;
    public string? Input { get; set; }
    public string ExpectedOutput { get; set; } = string.Empty;

    public bool IsHidden { get; set; } = false;
    public int PointsWeight { get; set; } = 10;
    public int OrderIndex { get; set; }

    public override string? GetEntityName() => Title;
}
