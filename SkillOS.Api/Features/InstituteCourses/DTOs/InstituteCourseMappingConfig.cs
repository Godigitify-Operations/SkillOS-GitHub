using Mapster;
using SkillOS.Api.Features.InstituteCourses.Commands;
using SkillOS.Domain.Courses;

namespace SkillOS.Api.Features.InstituteCourses.DTOs;

public class InstituteCourseMappingConfig : IRegister
{
    public void Register(TypeAdapterConfig config)
    {
        // ── Read: entity → DTO ──
        config.NewConfig<CourseLab, CourseLabDetailDto>()
            .Map(dest => dest.LabId, src => src.Id)
            .Map(dest => dest.StarterFiles, src => src.StarterFiles.OrderBy(f => f.OrderIndex))
            .Map(dest => dest.Attachments, src => src.Attachments.OrderBy(a => a.OrderIndex))
            .Map(dest => dest.TestCases, src => src.TestCases.OrderBy(t => t.OrderIndex));

        // ── Write: validated payload → tracked entity ──
        // Child collections are excluded: CourseLabWriter replaces them only when the payload
        // supplies them (null = unchanged), which a by-name collection map cannot express.
        config.NewConfig<CourseLabPayload, CourseLab>()
            .Map(dest => dest.LabCode, src => src.LabCode.Trim())
            .Map(dest => dest.Title, src => src.Title.Trim())
            .Map(dest => dest.ShortDescription,
                src => string.IsNullOrWhiteSpace(src.ShortDescription) ? null : src.ShortDescription.Trim())
            .Map(dest => dest.LabContent, src => src.LabContent ?? string.Empty)
            .Ignore(dest => dest.StarterFiles, dest => dest.Attachments, dest => dest.TestCases);

        // Ids and order come from the server, never from the request.
        config.NewConfig<LabStarterFileDto, LabStarterFile>()
            .Map(dest => dest.FileName, src => src.FileName.Trim())
            .Map(dest => dest.Content, src => src.Content ?? string.Empty)
            .Ignore(dest => dest.Id, dest => dest.OrderIndex);

        config.NewConfig<LabAttachmentDto, LabAttachment>()
            .Map(dest => dest.Title, src => src.Title.Trim())
            .Map(dest => dest.Url, src => src.Url.Trim())
            .Ignore(dest => dest.Id, dest => dest.OrderIndex);

        config.NewConfig<LabTestCaseDto, LabTestCase>()
            .Map(dest => dest.Title, src => src.Title.Trim())
            .Ignore(dest => dest.Id, dest => dest.OrderIndex);
    }
}
