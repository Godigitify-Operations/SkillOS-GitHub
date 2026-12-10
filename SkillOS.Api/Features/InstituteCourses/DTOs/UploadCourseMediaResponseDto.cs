namespace SkillOS.Api.Features.InstituteCourses.DTOs;

public class UploadCourseMediaResponseDto
{
    public string BlobKey { get; set; } = string.Empty;
    public string Url { get; set; } = string.Empty;
    public string FileName { get; set; } = string.Empty;
    public long FileSizeBytes { get; set; }
    public string ContentType { get; set; } = string.Empty;
}

public class RequestCourseMediaUploadUrlRequestDto
{
    public string FileName { get; set; } = string.Empty;
    public long FileSizeBytes { get; set; }
}

public class RequestCourseMediaUploadUrlResponseDto
{
    public string UploadUrl { get; set; } = string.Empty;
    public string BlobKey { get; set; } = string.Empty;
    public string ContentType { get; set; } = string.Empty;
    public DateTimeOffset ExpiresAt { get; set; }
}

public class ConfirmCourseMediaUploadRequestDto
{
    public string BlobKey { get; set; } = string.Empty;
    public string FileName { get; set; } = string.Empty;
}
