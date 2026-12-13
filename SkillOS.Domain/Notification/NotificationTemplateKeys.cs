namespace SkillOS.Domain.Notification;

/// <summary>
/// Template keys referenced from code. Shared so the seed and the caller can't drift — a mismatched
/// literal compiles and the email just never arrives.
/// </summary>
public static class NotificationTemplateKeys
{
    public const string AccountVerificationCode = "ACCOUNT_VERIFICATION_CODE";
    public const string StudentInvitation = "STUDENT_INSTITUTION_INVITATION";
    public const string MentorInvitation = "MENTOR_INSTITUTION_INVITATION";
    public const string InstituteAdminInvitation = "INSTITUTE_ADMIN_INVITATION";

    // Learner notification preference categories (see NotificationPreferenceKeys)
    public const string DeadlineReminders = "DEADLINE_REMINDERS";
    public const string GradesFeedback = "GRADES_FEEDBACK";
    public const string CourseAnnouncements = "COURSE_ANNOUNCEMENTS";
    public const string Contests = "CONTESTS";
    public const string WeeklyAiInsights = "WEEKLY_AI_INSIGHTS";
}
