using System.Text.Json;
using Ganss.Xss;
using SkillOS.Domain.Courses;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Submissions;

namespace SkillOS.Api.Features.LearnerSubmissions;

internal static class SubmissionMapper
{
    public const int DefaultMaxFileSizeMb = 100;
    public const long MaxUploadBytes = DefaultMaxFileSizeMb * 1024L * 1024L;

    private static readonly string[] CoursePalette = ["#364DD2", "#047857", "#C2410C", "#7C3AED", "#0E7490", "#B45309"];

    private static readonly HashSet<string> BlockedUploadExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".exe", ".bat", ".cmd", ".com", ".msi", ".scr", ".vbs", ".vbe", ".ps1", ".dll", ".sys"
    };

    private static readonly Dictionary<string, string> KnownUploadContentTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        [".pdf"] = "application/pdf",
        [".zip"] = "application/zip",
        [".tar"] = "application/x-tar",
        [".gz"] = "application/gzip",
        [".7z"] = "application/x-7z-compressed",
        [".rar"] = "application/vnd.rar",
        [".doc"] = "application/msword",
        [".docx"] = "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        [".ppt"] = "application/vnd.ms-powerpoint",
        [".pptx"] = "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        [".xls"] = "application/vnd.ms-excel",
        [".xlsx"] = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        [".csv"] = "text/csv",
        [".json"] = "application/json",
        [".xml"] = "application/xml",
        [".yaml"] = "text/yaml",
        [".yml"] = "text/yaml",
        [".md"] = "text/markdown",
        [".sql"] = "text/plain",
        [".txt"] = "text/plain",
        [".html"] = "text/html",
        [".css"] = "text/css",
        [".py"] = "text/x-python",
        [".ipynb"] = "application/x-ipynb+json",
        [".js"] = "text/javascript",
        [".jsx"] = "text/javascript",
        [".ts"] = "text/typescript",
        [".tsx"] = "text/typescript",
        [".cs"] = "text/plain",
        [".java"] = "text/x-java-source",
        [".cpp"] = "text/x-c++src",
        [".c"] = "text/x-csrc",
        [".go"] = "text/plain",
        [".rs"] = "text/plain",
        [".png"] = "image/png",
        [".jpg"] = "image/jpeg",
        [".jpeg"] = "image/jpeg",
        [".gif"] = "image/gif",
        [".webp"] = "image/webp",
        [".svg"] = "image/svg+xml",
        [".heic"] = "image/heic",
        [".mp4"] = "video/mp4",
        [".webm"] = "video/webm",
        [".mov"] = "video/quicktime",
        [".mkv"] = "video/x-matroska",
        [".avi"] = "video/x-msvideo",
        [".mp3"] = "audio/mpeg",
        [".wav"] = "audio/wav",
        [".m4a"] = "audio/mp4",
        [".ogg"] = "audio/ogg"
    };

    public static bool TryGetAllowedContentType(string fileName, out string contentType)
    {
        var ext = Path.GetExtension(fileName).ToLowerInvariant();
        if (BlockedUploadExtensions.Contains(ext))
        {
            contentType = string.Empty;
            return false;
        }

        contentType = KnownUploadContentTypes.TryGetValue(ext, out var known)
            ? known
            : "application/octet-stream";
        return true;
    }

    public static string BuildSubmissionBlobKey(Guid universityId, Guid learnerId, Guid workItemId, string fileName)
    {
        var ext = Path.GetExtension(fileName).ToLowerInvariant();
        var cleanName = Path.GetFileNameWithoutExtension(fileName).Replace(" ", "_").Replace("-", "_");
        if (cleanName.Length > 40) cleanName = cleanName[..40];
        return $"submissions/{universityId:N}/{learnerId:N}/{workItemId:N}/{Guid.NewGuid():N}_{cleanName}{ext}";
    }

    public static string PickCourseColor(int index) => CoursePalette[index % CoursePalette.Length];

    public static string ComputeStatus(LearnerSubmission? submission, DateTime? dueAt, DateTime nowUtc)
    {
        if (submission != null)
        {
            if (submission.Status == LearnerSubmissionStatus.Graded)
                return "graded";
            if (submission.Status == LearnerSubmissionStatus.Submitted)
                return "awaiting";
        }

        if (dueAt.HasValue && dueAt.Value < nowUtc)
            return "overdue";

        return "todo";
    }

    public static string FormatModuleLabel(IReadOnlyList<CourseCurriculumModule> orderedModules, Guid moduleId)
    {
        for (var i = 0; i < orderedModules.Count; i++)
        {
            if (orderedModules[i].Id == moduleId)
                return $"Module {i + 1} · {orderedModules[i].Title}";
        }
        return "Module";
    }

    public static SubmissionItemDto MapLabItem(
        CourseLab lab,
        Guid courseId,
        string moduleLabel,
        LearnerSubmission? submission,
        LearnerSubmissionAttempt? latestAttempt,
        int testsTotal,
        HtmlSanitizer sanitizer,
        DateTime nowUtc)
    {
        var isLocked = lab.AvailableFrom.HasValue && nowUtc < lab.AvailableFrom.Value;
        var status = ComputeStatus(submission, lab.AvailableUntil, nowUtc);
        var attemptsUsed = submission?.LatestAttemptNumber ?? 0;

        SubmissionAttentionDto? attention = null;
        if (!isLocked && status == "todo" && lab.AvailableUntil.HasValue && lab.AvailableUntil.Value <= nowUtc.AddDays(3))
        {
            var note = latestAttempt != null && testsTotal > 0
                ? $"{latestAttempt.TestsPassed ?? 0} of {testsTotal} tests passing."
                : $"{lab.TotalPoints} points{(lab.TimeLimitMinutes.HasValue ? $", {lab.TimeLimitMinutes}-minute limit once you start." : ".")}";
            attention = new SubmissionAttentionDto { Tone = "amber", Note = note };
        }

        return new SubmissionItemDto
        {
            Id = lab.Id.ToString(),
            Code = lab.LabCode,
            Title = lab.Title,
            CourseId = courseId.ToString(),
            Module = moduleLabel,
            Kind = "lab",
            Status = status,
            Points = lab.TotalPoints,
            Brief = isLocked ? string.Empty : sanitizer.Sanitize(lab.LabContent),
            DueAt = lab.AvailableUntil,
            OpensAt = lab.AvailableFrom,
            SubmittedAt = submission?.LastSubmittedAt,
            Score = submission?.Status == LearnerSubmissionStatus.Graded ? submission.Score : null,
            AttemptsUsed = attemptsUsed,
            MaxAttempts = lab.MaxAttempts,
            TestsPassed = latestAttempt?.TestsPassed,
            TestsTotal = latestAttempt?.TestsTotal ?? (testsTotal > 0 ? testsTotal : null),
            Attention = attention,
        };
    }

    public static SubmissionItemDto MapAssignmentItem(
        CourseAssignment assignment,
        Guid courseId,
        string moduleLabel,
        LearnerSubmission? submission,
        HtmlSanitizer sanitizer,
        DateTime nowUtc)
    {
        var status = ComputeStatus(submission, assignment.DueDate, nowUtc);

        SubmissionAttentionDto? attention = null;
        if (status == "overdue")
        {
            attention = new SubmissionAttentionDto
            {
                Tone = "red",
                Note = "Past due date. Submit as soon as possible."
            };
        }
        else if (status == "todo" && assignment.DueDate.HasValue && assignment.DueDate.Value <= nowUtc.AddDays(3))
        {
            attention = new SubmissionAttentionDto
            {
                Tone = "amber",
                Note = $"Due soon · {assignment.TotalPoints} points."
            };
        }

        return new SubmissionItemDto
        {
            Id = assignment.Id.ToString(),
            Code = assignment.AssignmentCode,
            Title = assignment.Title,
            CourseId = courseId.ToString(),
            Module = moduleLabel,
            Kind = "assignment",
            Status = status,
            Points = assignment.TotalPoints,
            Brief = sanitizer.Sanitize(assignment.Description ?? string.Empty),
            DueAt = assignment.DueDate,
            SubmittedAt = submission?.LastSubmittedAt,
            Score = submission?.Status == LearnerSubmissionStatus.Graded ? submission.Score : null,
            SubmissionFormat = "PDF or link",
            Attention = attention,
        };
    }

    public static List<SubmissionTestResultDto> DeserializeTestResults(string? json)
    {
        if (string.IsNullOrWhiteSpace(json)) return [];
        try
        {
            return JsonSerializer.Deserialize<List<SubmissionTestResultDto>>(json) ?? [];
        }
        catch
        {
            return [];
        }
    }

    public static string SerializeTestResults(List<SubmissionTestResultDto> rows)
        => JsonSerializer.Serialize(rows);

    public static string Initials(string name)
    {
        var parts = name.Split(' ', StringSplitOptions.RemoveEmptyEntries);
        if (parts.Length == 0) return "IN";
        if (parts.Length == 1) return parts[0][..Math.Min(2, parts[0].Length)].ToUpperInvariant();
        return $"{char.ToUpperInvariant(parts[0][0])}{char.ToUpperInvariant(parts[^1][0])}";
    }
}
