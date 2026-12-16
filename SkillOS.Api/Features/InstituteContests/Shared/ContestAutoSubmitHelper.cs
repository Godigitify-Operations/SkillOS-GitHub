using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using SkillOS.Domain.Events;
using SkillOS.Domain.InstituteContests;
using SkillOS.Persistance.Interfaces;

namespace SkillOS.Api.Features.InstituteContests.Shared;

internal static class ContestAutoSubmitHelper
{
    public const int MaxDraftsJsonLength = 500_000;

    public static Dictionary<string, string> DeserializeDrafts(string? draftsJson)
    {
        if (string.IsNullOrWhiteSpace(draftsJson))
        {
            return new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        }

        try
        {
            var parsed = JsonSerializer.Deserialize<Dictionary<string, string>>(draftsJson);
            return parsed is not null
                ? new Dictionary<string, string>(parsed, StringComparer.OrdinalIgnoreCase)
                : new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        }
        catch (JsonException)
        {
            return new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        }
    }

    public static string? SerializeDrafts(IReadOnlyDictionary<string, string>? drafts)
    {
        if (drafts is null || drafts.Count == 0)
        {
            return null;
        }

        var json = JsonSerializer.Serialize(drafts);
        return json.Length <= MaxDraftsJsonLength ? json : null;
    }

    public static InstituteContestSubmission BuildPendingSubmission(
        InstituteContest contest,
        InstituteContestProblem problem,
        InstituteContestParticipant participant,
        Guid userId,
        string language,
        string sourceCode,
        DateTime nowUtc)
    {
        var startReferenceUtc = contest.FlexibleStartWindow ? participant.JoinedAtUtc : contest.StartAtUtc;
        var minutesElapsed = Math.Max(0, (int)Math.Floor((nowUtc - startReferenceUtc).TotalMinutes));

        var submission = new InstituteContestSubmission
        {
            Id = Guid.NewGuid(),
            ContestId = contest.Id,
            ProblemId = problem.Id,
            ParticipantId = participant.Id,
            UserId = userId,
            ProblemCodeSnapshot = problem.Code,
            ProblemTitleSnapshot = problem.Title,
            Language = language,
            SourceCode = sourceCode,
            Verdict = "Pending",
            Score = 0,
            RuntimeMs = 0,
            MinutesElapsed = minutesElapsed,
            SubmittedAtUtc = nowUtc,
        };
        submission.AddDomainEvent(new ContestSubmissionQueuedEvent(submission.Id));
        return submission;
    }

    public static async Task<int> SubmitUnsentDraftsAsync(
        InstituteContest contest,
        InstituteContestParticipant participant,
        Guid userId,
        IInstituteContestSubmissionRepository submissions,
        DateTime nowUtc,
        CancellationToken cancellationToken)
    {
        var drafts = DeserializeDrafts(participant.DraftsJson);
        if (drafts.Count == 0)
        {
            return 0;
        }

        var latestSubmissions = await submissions.Get()
            .AsNoTracking()
            .Where(s => s.ContestId == contest.Id && s.ParticipantId == participant.Id && !s.IsDeleted)
            .OrderByDescending(s => s.SubmittedAtUtc)
            .Select(s => new { s.ProblemId, s.Language, s.SourceCode })
            .ToListAsync(cancellationToken);

        var latestByProblem = new Dictionary<Guid, (string Language, string SourceCode)>();
        foreach (var sub in latestSubmissions)
        {
            latestByProblem.TryAdd(sub.ProblemId, (sub.Language, sub.SourceCode));
        }

        var allowedLanguages = contest.Languages is { Count: > 0 }
            ? contest.Languages
            : (IReadOnlyList<string>)["python", "cpp", "java", "javascript"];

        var createdCount = 0;
        foreach (var problem in contest.Problems.Where(p => !p.IsDeleted))
        {
            var prefix = $"{problem.Id}::";
            var orderedLanguages = allowedLanguages.ToList();
            if (drafts.TryGetValue($"__lang__::{problem.Id}", out var preferredLang) &&
                !string.IsNullOrWhiteSpace(preferredLang))
            {
                var matched = orderedLanguages.FirstOrDefault(
                    l => string.Equals(l.Trim(), preferredLang.Trim(), StringComparison.OrdinalIgnoreCase));
                if (matched is not null)
                {
                    orderedLanguages.Remove(matched);
                    orderedLanguages.Insert(0, matched);
                }
            }

            string? chosenLang = null;
            string? chosenSource = null;

            foreach (var lang in orderedLanguages)
            {
                var key = $"{prefix}{lang.Trim().ToLowerInvariant()}";
                if (!drafts.TryGetValue(key, out var code) || string.IsNullOrWhiteSpace(code)) continue;
                if (code.Length > ContestStatusRules.MaxSourceCodeLength) continue;

                var starter = ContestStarterTemplates.ResolveForProblem(
                    [lang],
                    problem.Code,
                    problem.Title,
                    contest.Category,
                    problem.FunctionSignature).Values.FirstOrDefault()?.Trim();
                if (string.IsNullOrEmpty(starter)) continue;
                if (string.Equals(code.Trim(), starter, StringComparison.Ordinal)) continue;

                chosenLang = lang.Trim().ToLowerInvariant();
                chosenSource = code;
                break;
            }

            if (chosenLang is null || chosenSource is null) continue;

            if (latestByProblem.TryGetValue(problem.Id, out var latest) &&
                string.Equals(latest.Language, chosenLang, StringComparison.OrdinalIgnoreCase) &&
                string.Equals(latest.SourceCode, chosenSource, StringComparison.Ordinal))
            {
                continue;
            }

            var submission = BuildPendingSubmission(contest, problem, participant, userId, chosenLang, chosenSource, nowUtc);
            await submissions.AddAsync(submission, cancellationToken);
            createdCount++;
        }

        return createdCount;
    }
}
