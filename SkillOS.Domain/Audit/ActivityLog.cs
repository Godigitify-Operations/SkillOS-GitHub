using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Events;

namespace SkillOS.Domain.Audit;

[Table("tbl_activity_logs")]
public class ActivityLog : AuditableGuidBase
{
    public ModuleType Module { get; set; }

    [Required]
    [MaxLength(100)]
    public string EntityType { get; set; } = string.Empty;

    public Guid EntityId { get; set; }

    [MaxLength(300)]
    public string? EntityName { get; set; }

    public EntityStatusAction Action { get; set; }

    public List<FieldChange>? Changes { get; set; }

    [MaxLength(50)]
    public string? IpAddress { get; set; }

    [MaxLength(1000)]
    public string? Notes { get; set; }
}
