using Mapster;
using SkillOS.Domain.Courses;

namespace SkillOS.Api.Features.InstituteCourses.DTOs;

public class InstituteCourseMappingConfig : IRegister
{
    public void Register(TypeAdapterConfig config)
    {
        config.NewConfig<CourseLab, CourseLabDetailDto>()
            .Map(dest => dest.LabId, src => src.Id)
            .Map(dest => dest.StarterFiles, src => src.StarterFiles.OrderBy(f => f.OrderIndex))
            .Map(dest => dest.Attachments, src => src.Attachments.OrderBy(a => a.OrderIndex))
            .Map(dest => dest.TestCases, src => src.TestCases.OrderBy(t => t.OrderIndex));

        // Ids and order come from the server, never the request.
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

        config.NewConfig<CourseAssignment, CourseAssignmentDetailDto>()
            .Map(dest => dest.AssignmentId, src => src.Id)
            .Map(dest => dest.ModuleId, src => src.ModuleId)
            .Map(dest => dest.ModuleTitle, src => src.Module != null ? src.Module.Title : null)
            .Map(dest => dest.LectureId, src => src.LectureId)
            .Map(dest => dest.LectureTitle, src => src.Lecture != null ? src.Lecture.Title : null);
    }
}
