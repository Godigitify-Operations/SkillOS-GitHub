using System;
using System.Collections.Generic;

namespace SkillOS.Api.Features.Onboarding.DTOs;

public class SaveLearnerOnboardingRequest
{
    public string? Stage { get; set; }
    public string? CustomStage { get; set; }
    public string? Course { get; set; }
    public string? Institution { get; set; }
    public string? TargetRole { get; set; }
    public List<string>? TargetRoles { get; set; }
    public string? Language { get; set; }
    public List<string>? Skills { get; set; }
    public string? AssessmentStatus { get; set; }
    public bool? IsComplete { get; set; }
}

public class LearnerOnboardingResponse
{
    public string? Stage { get; set; }
    public string? CustomStage { get; set; }
    public string? Course { get; set; }
    public string? Institution { get; set; }
    public Guid? UniversityId { get; set; }
    public string? UniversityName { get; set; }
    public Guid? CohortId { get; set; }
    public string? TargetRole { get; set; }
    public List<string> TargetRoles { get; set; } = new();
    public string? Language { get; set; }
    public List<string> Skills { get; set; } = new();
    public string? AssessmentStatus { get; set; }
    public DateTime? CompletedAt { get; set; }
    public bool IsComplete { get; set; }
}
