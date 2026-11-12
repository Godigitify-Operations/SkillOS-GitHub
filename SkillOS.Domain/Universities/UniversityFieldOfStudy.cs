using System.ComponentModel.DataAnnotations.Schema;
using SkillOS.Domain.Base;

namespace SkillOS.Domain.Universities;

[Table("tbl_university_fields_of_study")]
public class UniversityFieldOfStudy : AuditableIntBase
{
    public Guid UniversityId { get; set; }
    public University? University { get; set; }

    public int FieldOfStudyId { get; set; }
    public FieldOfStudy? FieldOfStudy { get; set; }
}
