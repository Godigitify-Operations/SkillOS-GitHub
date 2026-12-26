namespace SkillOS.Services.Errors;

/// <summary>Error codes. Each one is also the key of an entry in Api/Resources/ErrorMessages.resx (+ .hi.resx).</summary>
public static class ErrorCodes
{
    // User-related errors (1000-1999)
    public static class User
    {
        public const string NotFound = "USER_001";
        public const string EmailAlreadyExists = "USER_002";
        public const string InvalidPassword = "USER_003";
        public const string Unauthorized = "USER_004";
        public const string Forbidden = "USER_005";
        public const string UserNameAlreadyExists = "USER_006";
        public const string UserNameRequired = "USER_007";
        public const string PasswordRequired = "USER_008";
        public const string InvalidCredentials = "USER_009";
        public const string AccountInactive = "USER_010";
        public const string InvalidRefreshToken = "USER_011";
        public const string RefreshTokenExpired = "USER_012";
        public const string PhoneAlreadyExists = "USER_013";
        public const string PasswordRotationRequired = "USER_014";
        public const string AccountNotFound = "USER_015";
        public const string PasswordSameAsCurrent = "USER_016";
        public const string ProfileImageRequired = "USER_017";
        public const string ProfileImageEmpty = "USER_018";
        public const string ProfileImageTooLarge = "USER_019";
        public const string ProfileImageInvalidType = "USER_020";
    }

    // Registration / one-time code errors (VERIF_xxx)
    public static class Verification
    {
        public const string CodeNotFound = "VERIF_001";

        public const string CodeExpired = "VERIF_002";
        public const string CodeInvalid = "VERIF_003";

        public const string TooManyAttempts = "VERIF_004";

        /// <summary>No provider is configured for this channel (SMS today).</summary>
        public const string ChannelUnavailable = "VERIF_005";

        /// <summary>
        /// Unknown, unverified, expired, spent or mismatched token — one code for all five, so callers
        /// can't map out the token space.
        /// </summary>
        public const string NotVerified = "VERIF_006";

        public const string ResendTooSoon = "VERIF_007";
        public const string SendLimitReached = "VERIF_008";
        public const string DeliveryFailed = "VERIF_009";
    }

    // Federated / external identity provider errors (EXT_xxx)
    public static class ExternalAuth
    {
        /// <summary>Authentication:Google is not configured.</summary>
        public const string NotConfigured = "EXT_001";

        /// <summary>State not minted here, tampered with or expired — deliberately one code.</summary>
        public const string InvalidState = "EXT_002";

        /// <summary>Google refused the code or its answer was unreadable, e.g. a code already spent.</summary>
        public const string ExchangeFailed = "EXT_003";

        /// <summary>Google doesn't vouch for the address (email_verified is false).</summary>
        public const string EmailNotVerified = "EXT_004";

        /// <summary>Authentication:GitHub is not configured.</summary>
        public const string GitHubNotConfigured = "EXT_005";

        /// <summary>GitHub state not minted here, tampered with or expired.</summary>
        public const string GitHubInvalidState = "EXT_006";

        /// <summary>GitHub refused the code or token exchange failed.</summary>
        public const string GitHubExchangeFailed = "EXT_007";

        /// <summary>GitHub account has no verified email address.</summary>
        public const string GitHubEmailNotVerified = "EXT_008";
    }

    // Role-related errors (2000-2999)
    public static class Role
    {
        public const string NotFound = "ROLE_001";
        public const string NameRequired = "ROLE_002";
        public const string NameAlreadyExists = "ROLE_003";
        public const string NameTooLong = "ROLE_004";
        public const string DescriptionTooLong = "ROLE_005";
        public const string RoleInUse = "ROLE_006";
    }

    // Menu / Module-related errors (2100-2199)
    public static class Menu
    {
        public const string NotFound = "MENU_001";
        public const string ModuleNotFound = "MENU_002";
        public const string PermissionNotSupported = "MENU_003";
    }

    // Permission-related errors (2200-2299)
    public static class Permission
    {
        public const string NotFound = "PERM_001";
        public const string DuplicateMenuPermission = "PERM_002";
        public const string InvalidPermissionType = "PERM_003";
    }

    // Validation errors (3000-3999)
    public static class Validation
    {
        public const string Required = "VAL_001";
        public const string MaxLength = "VAL_002";
        public const string MinLength = "VAL_003";
        public const string InvalidFormat = "VAL_004";
        public const string InvalidRange = "VAL_005";
        public const string InvalidEmail = "VAL_006";
        public const string InvalidPhone = "VAL_007";
        public const string InvalidDate = "VAL_008";
        public const string InvalidGuid = "VAL_009";
        public const string InvalidNumber = "VAL_010";
        public const string InvalidRequest = "VAL_011";
    }

    // System errors (9000-9999)
    public static class System
    {
        public const string DatabaseError = "SYS_001";
        public const string InternalError = "SYS_002";
        public const string ServiceUnavailable = "SYS_003";

        /// <summary>
        /// A unique index rejected a write — the race a handler's pre-check can't close. Raised by
        /// GlobalExceptionHandlingMiddleware.
        /// </summary>
        public const string DuplicateRecord = "SYS_004";
        public const string PayloadTooLarge = "SYS_005";
    }

    // Activity-log errors
    public static class ActivityLog
    {
        public const string NotFound = "LOG_001";
    }

    // Notification errors
    public static class Notification
    {
        public const string NotFound = "NOTIF_001";

        public const string NotYours = "NOTIF_002";

        public const string TemplateNotFound = "NOTIF_003";

        public const string NoChannelAvailable = "NOTIF_004";
    }

    // Course errors
    public static class Course
    {
        public const string NotFound = "COURSE_001";
        public const string LabCodeAlreadyExists = "COURSE_002";
        public const string ModuleNotFound = "COURSE_003";
        public const string LessonNotFound = "COURSE_004";
        public const string LabNotFound = "COURSE_005";
        public const string LessonAlreadyHasLab = "COURSE_006";
        public const string AssignmentNotFound = "COURSE_007";
        public const string AssignmentCodeAlreadyExists = "COURSE_008";
        public const string ResourceNotFound = "COURSE_009";
        public const string FileRequired = "COURSE_010";
        public const string FileEmpty = "COURSE_011";
        public const string FileTooLarge = "COURSE_012";
        public const string InvalidFileType = "COURSE_013";
        public const string CourseCodeAlreadyExists = "COURSE_014";
        public const string DepartmentNotFound = "COURSE_015";
        public const string InstructorNotFound = "COURSE_016";
        public const string UniversityOnly = "COURSE_017";
        public const string ProjectLabCodeNotSupported = "COURSE_018";
        public const string PracticeLabLanguageRequired = "COURSE_019";
        public const string UnsupportedLabLanguage = "COURSE_020";
        public const string HasActiveEnrollments = "COURSE_021";
        public const string PracticeLabTestCaseRequired = "COURSE_022";
        public const string InvalidRunnerTemplateOverride = "COURSE_023";
        public const string InvalidFunctionSignature = "COURSE_024";
        public const string InvalidFunctionLabConfiguration = "COURSE_025";
        public const string MentorAlreadyAssigned = "COURSE_026";
        public const string InviteForbidden = "COURSE_027";
        public const string InviteBatchForbidden = "COURSE_028";
    }

    // Institute and Student Invitation errors
    public static class Institute
    {
        public const string NotFound = "INSTITUTE_001";
        public const string AccountAlreadyExists = "INSTITUTE_002";
        public const string StudentsRequired = "INSTITUTE_003";
        public const string BatchTooLarge = "INSTITUTE_004";
        public const string CodeAlreadyExists = "INSTITUTE_005";
        public const string AccountBelongsToAnotherInstitute = "INSTITUTE_006";
        public const string AlreadyInstituteAdmin = "INSTITUTE_007";
        public const string LogoInvalidType = "INSTITUTE_008";
        public const string LogoTooLarge = "INSTITUTE_009";
        public const string InvitationNotPending = "INSTITUTE_010";
        public const string AccountNotEligibleForInstituteAdmin = "INSTITUTE_011";
        public const string InviteNotFound = "INVITE_001";
        public const string InviteAlreadyAccepted = "INVITE_002";
        public const string InviteRevoked = "INVITE_003";
        public const string InviteExpired = "INVITE_004";
        public const string InviteTokenRequired = "INVITE_005";
        public const string InvitePasswordTooShort = "INVITE_006";
        public const string InvitePasswordUppercase = "INVITE_007";
        public const string InvitePasswordNumber = "INVITE_008";
        public const string InvitePasswordSymbol = "INVITE_009";
    }

    // Storage errors (STORAGE_xxx)
    public static class Storage
    {
        public const string NotConfigured = "STORAGE_001";
    }

    // Skill Passport errors (PASSPORT_xxx)
    public static class SkillPassport
    {
        public const string NotFound = "PASSPORT_001";
        public const string HandleAlreadyExists = "PASSPORT_002";
        public const string SkillAlreadyExists = "PASSPORT_003";
        public const string SkillNotFound = "PASSPORT_005";
        public const string VerifiedSkillProtected = "PASSPORT_006";
    }

    // Institute Contest errors (CONTEST_xxx)
    public static class Contest
    {
        public const string NotFound = "CONTEST_001";
        public const string InvalidCategory = "CONTEST_002";
        public const string InvalidScope = "CONTEST_003";
        public const string InvalidCreateStatus = "CONTEST_004";
        public const string InvalidScoringModel = "CONTEST_005";
        public const string InvalidScoringStyle = "CONTEST_006";
        public const string EndBeforeStart = "CONTEST_007";
        public const string InvalidDurationExtension = "CONTEST_008";
        public const string InvalidStatus = "CONTEST_009";
        public const string InvalidVerdict = "CONTEST_010";
        public const string SourceTooLarge = "CONTEST_011";
        public const string SubmissionNotFound = "CONTEST_012";
        public const string IntegrityAlertNotFound = "CONTEST_013";
        public const string AmbiguousSlug = "CONTEST_014";
        public const string NotAcceptingLiveActivity = "CONTEST_015";
        public const string NotStarted = "CONTEST_016";
        public const string SubmissionWindowEnded = "CONTEST_017";
        public const string DurationExpired = "CONTEST_018";
        public const string PublicInviteRequired = "CONTEST_019";
        public const string InstituteRestricted = "CONTEST_020";
        public const string CohortNotEligible = "CONTEST_021";
        public const string PersonalDurationExpired = "CONTEST_022";
        public const string SlugAlreadyExists = "CONTEST_023";
        public const string InvalidCohorts = "CONTEST_024";
        public const string InvalidCourse = "CONTEST_025";
        public const string AmbiguousCourse = "CONTEST_026";
        public const string DuplicateProblemCode = "CONTEST_027";
        public const string ProblemNotFound = "CONTEST_028";
        public const string LanguageNotEnabled = "CONTEST_029";
        public const string ParticipantNotFound = "CONTEST_030";
        public const string CannotExtendEnded = "CONTEST_031";
        public const string InvalidStatusTransition = "CONTEST_032";
        public const string AnnouncementRequired = "CONTEST_033";
        public const string AnnouncementTooLong = "CONTEST_034";
        public const string IntegritySignalRequired = "CONTEST_035";
        public const string SourceRequired = "CONTEST_036";
        public const string ProblemsRequiredForLive = "CONTEST_037";
        public const string AccountNotAssociatedWithInstitute = "CONTEST_038";
        public const string IntegrityEventLimitReached = "CONTEST_039";
        public const string TestCasesRequiredForLive = "CONTEST_040";
        public const string CodeAlreadyExists = "CONTEST_041";
        public const string InvalidChunkIndex = "CONTEST_042";
        public const string ProctoringChunkRequired = "CONTEST_043";
        public const string InvalidProctoringMediaContentType = "CONTEST_044";
        public const string ContestCancelledIntegrityLimit = "CONTEST_045";
        public const string ContestCancelledTabLimit = "CONTEST_046";
    }

    // Code Studio errors (CODESTUDIO_xxx)
    public static class CodeStudio
    {
        public const string UnsupportedLanguage = "CODESTUDIO_001";
        public const string TooManyTestCases = "CODESTUDIO_002";
        public const string JudgeUnavailable = "CODESTUDIO_003";
        public const string JudgeRateLimited = "CODESTUDIO_004";
        public const string JudgeTimedOut = "CODESTUDIO_005";
        public const string JudgeBadRequest = "CODESTUDIO_006";
        public const string JudgeExecutionFailed = "CODESTUDIO_007";
    }

    public static class Cohort
    {
        public const string NotFound = "COHORT_001";
        public const string CodeInUse = "COHORT_002";
        public const string SlugInUse = "COHORT_003";
        public const string ProgrammeUniversityMismatch = "COHORT_004";
        public const string UniversityRequired = "COHORT_005";
        public const string ProgrammeRequired = "COHORT_006";
        public const string CourseRequired = "COHORT_007";
        public const string SlugRequired = "COHORT_008";
        public const string EnrollmentWindowRequired = "COHORT_009";
        public const string EnrollmentWindowInvalid = "COHORT_010";
        public const string EnrollmentClosesAfterStart = "COHORT_011";
        public const string Cancelled = "COHORT_012";
        public const string EmailsRequired = "COHORT_013";
        public const string LearnersNotFound = "COHORT_014";
        public const string Full = "COHORT_015";
        public const string MemberNotFound = "COHORT_016";
        public const string MemberNotActive = "COHORT_017";
        public const string SameCohort = "COHORT_018";
        public const string TargetNotFound = "COHORT_019";
        public const string TargetCancelled = "COHORT_020";
        public const string AlreadyInTarget = "COHORT_021";
        public const string TargetFull = "COHORT_022";
        public const string InvalidStatusTransition = "COHORT_023";
        public const string CannotDeleteWithMembers = "COHORT_024";
        public const string CannotDeleteActiveOrCompleted = "COHORT_025";
        public const string ClosedForMentors = "COHORT_026";
        public const string MentorEmailsRequired = "COHORT_027";
        public const string MentorNotFound = "COHORT_028";
        public const string CannotModifyClosedMentor = "COHORT_029";
        public const string MentorWrongInstitution = "COHORT_030";
        public const string CannotInviteLearnerAsMentor = "COHORT_031";
        public const string MentorRoleRequired = "COHORT_032";
        public const string MentorAlreadyAssigned = "COHORT_033";
        public const string MentorAddedToBatch = "COHORT_034";
        public const string SemesterNotConfigured = "COHORT_035";
        public const string ProgrammeMismatch = "COHORT_036";
    }

    public static class Programme
    {
        public const string NotFound = "PROGRAMME_001";
        public const string UniversityRequired = "PROGRAMME_002";
        public const string UniversityNotFound = "PROGRAMME_003";
        public const string InvalidFieldOfStudy = "PROGRAMME_004";
        public const string DuplicateCode = "PROGRAMME_005";
        public const string HasCohorts = "PROGRAMME_006";
        public const string HasCourses = "PROGRAMME_007";
        public const string HasIntakes = "PROGRAMME_008";
    }

    public static class Tenant
    {
        public const string AccountNotAssociatedWithInstitute = "TENANT_001";
    }

    public static class Submission
    {
        public const string NotFound = "SUB_001";
        public const string WindowClosed = "SUB_002";
        public const string MaxAttemptsReached = "SUB_003";
        public const string InvalidFileType = "SUB_004";
        public const string FileTooLarge = "SUB_005";
        public const string IntegrityDeclarationRequired = "SUB_006";
        public const string PayloadRequired = "SUB_007";
        public const string BlobNotFound = "SUB_008";
        public const string StorageUnavailable = "SUB_009";
        public const string InvalidScore = "SUB_010";
        public const string LanguageNotAllowed = "SUB_011";
        public const string NoSampleTestCases = "SUB_012";
        public const string JudgeFailed = "SUB_013";
        public const string Changed = "SUB_014";
        public const string AttemptSuperseded = "SUB_015";
        public const string InvalidFeedback = "SUB_016";
        public const string CountedAttemptInvariant = "SUB_017";
        public const string ScoreOutOfRange = "SUB_018";
        public const string ScoreNotWhole = "SUB_019";
        public const string PartialNotAllowed = "SUB_020";
        public const string ContestFeedbackNotSupported = "SUB_021";
    }

    public static class LearnerCourse
    {
        public const string Unauthorized = "LCRS_001";
        public const string LearnerRequired = "LCRS_002";
        public const string EnrollmentIncomplete = "LCRS_003";
        public const string NotFound = "LCRS_004";
        public const string SemesterLocked = "LCRS_005";
        public const string MediaMissing = "LCRS_006";
        public const string InvalidLink = "LCRS_007";
        public const string StorageUnavailable = "LCRS_008";
        public const string PrivateMediaRequired = "LCRS_009";
        public const string InvalidPosition = "LCRS_010";
        public const string AnnouncementForbidden = "LCRS_011";
        public const string PublishForbidden = "LCRS_012";
        public const string BatchRequired = "LCRS_013";
    }

    public static class AdminLearner
    {
        public const string InviteNotFound = "ADMLRN_001";
        public const string InviteAlreadyAccepted = "ADMLRN_002";
        public const string InviteAlreadyRevoked = "ADMLRN_003";
        public const string LearnerNotFound = "ADMLRN_004";
        public const string RollNumberTooLong = "ADMLRN_005";
        public const string RollNumberRequiresInvite = "ADMLRN_006";
    }

    public static class AdminMentor
    {
        public const string InviteNotFound = "ADMMNT_001";
        public const string MentorNotFound = "ADMMNT_002";
        public const string DefaultInstructorProtected = "ADMMNT_003";
    }

    public static class CareerRoadmap
    {
        public const string NotFound = "ROADMAP_001";
    }
}
