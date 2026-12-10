using SkillOS.Api.Features.Programmes.DTOs;
using SkillOS.Domain.Common;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Programmes.Queries.GetProgrammes;

public class GetProgrammesQuery : SearchQuery<ProgrammeTableRowDto>
{
    public Guid? UniversityId { get; set; }
    public int? FieldOfStudyId { get; set; }
    public ProgrammeStatus? Status { get; set; }
    public ProgrammeMode? ProgramMode { get; set; }
    public EducationLevel? EducationLevel { get; set; }
}
