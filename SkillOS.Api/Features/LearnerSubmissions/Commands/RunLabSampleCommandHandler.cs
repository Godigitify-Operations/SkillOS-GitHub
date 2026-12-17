using ErrorOr;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using SkillOS.Api.Features.InstituteContests.Shared;
using SkillOS.Api.Features.LearnerCourses;
using SkillOS.Api.Features.LearnerSubmissions.Shared;
using SkillOS.Domain.Enum;
using SkillOS.Persistance.Interfaces;
using SkillOS.Services.Errors;
using SkillOS.Services.JudgeBox;

namespace SkillOS.Api.Features.LearnerSubmissions.Commands;

public sealed class RunLabSampleCommandHandler(
    ICourseLabRepository labs,
    LearnerCourseAccessService access,
    IJudgeBoxClient judgeBox,
    IStringLocalizer localizer,
    ILogger<RunLabSampleCommandHandler> logger)
    : IRequestHandler<RunLabSampleCommand, ErrorOr<RunLabSampleResultDto>>
{
    public async Task<ErrorOr<RunLabSampleResultDto>> Handle(RunLabSampleCommand request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.SourceCode))
            return Error.Validation(ErrorCodes.Submission.PayloadRequired, "Please enter your code before running tests.");

        if (request.SourceCode.Length > LabJudgeHelper.MaxSourceCodeLength)
            return Error.Validation(ErrorCodes.Submission.PayloadRequired, "Source code exceeds the maximum allowed length.");

        if (!judgeBox.IsConfigured)
            return Error.Failure(ErrorCodes.CodeStudio.JudgeUnavailable, localizer[ErrorCodes.CodeStudio.JudgeUnavailable]);

        var lab = await labs.Get()
            .AsNoTracking()
            .Include(x => x.Module)
            .Include(x => x.TestCases.Where(t => t.IsActive && !t.IsDeleted && !t.IsHidden).OrderBy(t => t.OrderIndex))
            .FirstOrDefaultAsync(x =>
                x.Id == request.WorkItemId &&
                x.IsActive &&
                x.Visibility == ContentVisibility.VisibleToStudents &&
                x.Module != null && x.Module.IsActive, ct);

        if (lab == null)
            return Error.NotFound(ErrorCodes.Submission.NotFound, "Lab not found.");

        var courseAccessResult = await access.ResolveCourseAccessByCourseIdAsync(lab.Module!.CourseId, ct);
        if (courseAccessResult.IsError)
            return courseAccessResult.Errors;

        if (lab.AvailableFrom.HasValue && DateTime.UtcNow < lab.AvailableFrom.Value)
            return Error.Validation(ErrorCodes.Submission.WindowClosed, "This lab is not open yet.");

        if ((lab.Category != LabCategory.Practice && lab.Category != LabCategory.Guided) || lab.SubmissionType != LabSubmissionType.Code)
            return Error.Validation(ErrorCodes.Submission.PayloadRequired, "Test case execution is only supported for Practice and Guided coding labs.");

        var sampleCases = lab.TestCases
            .Where(tc => tc.IsActive && !tc.IsDeleted && !tc.IsHidden)
            .OrderBy(tc => tc.OrderIndex)
            .ToList();

        if (sampleCases.Count == 0)
            return Error.Validation(ErrorCodes.Submission.NoSampleTestCases, localizer[ErrorCodes.Submission.NoSampleTestCases]);

        var language = LabJudgeHelper.NormalizeLanguage(request.Language, lab.RuntimeLanguage);
        if (LabJudgeHelper.ValidateLanguage(language, lab, localizer) is { } langError)
            return langError;

        var composedSource = lab.Category == LabCategory.Practice
            ? ContestStarterTemplates.ComposeSource(
                lab.RunnerTemplateOverrides,
                language,
                request.SourceCode,
                lab.FunctionSignature)
            : request.SourceCode;

        JudgeBoxEvaluateResponse response;
        try
        {
            response = await judgeBox.EvaluateAsync(
                new JudgeBoxEvaluateRequest(
                    Language: language,
                    SourceCode: composedSource,
                    TestCases: LabJudgeHelper.ToJudgeBoxTestCases(sampleCases, includeHidden: false),
                    SetupSql: lab.SetupSql),
                JudgeBoxCaller.Practice,
                ct);
        }
        catch (JudgeBoxException ex)
        {
            logger.LogWarning(ex, "JudgeBox sample evaluation failed for lab {LabId}.", lab.Id);
            var code = ex.IsTimeout ? ErrorCodes.CodeStudio.JudgeTimedOut : ErrorCodes.Submission.JudgeFailed;
            return Error.Failure(code, localizer[code]);
        }

        var sampleMap = sampleCases.ToDictionary(tc => tc.Id.ToString(), StringComparer.OrdinalIgnoreCase);
        var caseResults = response.Results.Select((r, idx) =>
        {
            sampleMap.TryGetValue(r.TestCaseId, out var tc);
            return new RunLabSampleCaseResultDto(
                TestCaseId: r.TestCaseId,
                Title: tc?.Title ?? $"Sample Case {idx + 1}",
                Passed: r.Passed,
                Verdict: r.Verdict,
                RuntimeMs: r.RuntimeMs,
                Input: tc?.Input,
                ExpectedOutput: tc?.ExpectedOutput ?? string.Empty,
                ActualOutput: r.ActualOutput ?? string.Empty,
                ErrorOutput: r.ErrorOutput);
        }).ToList();

        return new RunLabSampleResultDto(
            Verdict: response.Verdict,
            PassedCount: response.PassedCount,
            TotalCount: response.TotalCount,
            MaxRuntimeMs: response.MaxRuntimeMs,
            Cases: caseResults);
    }
}
