using ErrorOr;
using MediatR;
using SkillOS.Api.Features.Programmes.DTOs;
using SkillOS.Domain.Enum;

namespace SkillOS.Api.Features.Programmes.Commands.UpdateProgramme;

public class UpdateProgrammeCommand : IRequest<ErrorOr<ProgrammeTableRowDto>>
{
    public int Id { get; set; }
    public Guid? UniversityId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Code { get; set; }
    public EducationLevel EducationLevel { get; set; } = EducationLevel.UnderGraduate;
    public int? FieldOfStudyId { get; set; }
    public decimal? DurationYears { get; set; }
    public ProgrammeMode ProgramMode { get; set; } = ProgrammeMode.FullTime;
    public decimal? TuitionFee { get; set; }
    public string? EligibilityCriteria { get; set; }
    public string? DegreeAwarded { get; set; }
    public ProgrammeStatus Status { get; set; } = ProgrammeStatus.Active;
}
