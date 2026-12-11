namespace SkillOS.Domain.Enum;

public enum SubmissionWorkItemType : byte
{
    Lab = 1,
    Assignment = 2
}

public enum LearnerSubmissionStatus : byte
{
    Submitted = 1,
    Graded = 2,
    Returned = 3
}

public enum SubmissionAttemptKind : byte
{
    Code = 1,
    File = 2,
    Link = 3,
    FileAndLink = 4
}
