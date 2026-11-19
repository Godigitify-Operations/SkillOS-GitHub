namespace SkillOS.Services.Errors;

/// <summary>
/// Centralized error codes for the SkillOS system.
/// Every code must have a matching entry in SkillOS.Api/Resources/ErrorMessages.resx (and its
/// localized variants) — the code itself is the resource key that IStringLocalizer resolves.
/// </summary>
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
    }

    // Registration / one-time code errors (VERIF_xxx)
    public static class Verification
    {
        /// <summary>No code has been sent to this address, or the last one was already spent.</summary>
        public const string CodeNotFound = "VERIF_001";

        public const string CodeExpired = "VERIF_002";
        public const string CodeInvalid = "VERIF_003";

        /// <summary>Too many wrong guesses against one code. The code is dead; ask for a new one.</summary>
        public const string TooManyAttempts = "VERIF_004";

        /// <summary>Nothing is configured to reach this channel — SMS today. Retrying will not help.</summary>
        public const string ChannelUnavailable = "VERIF_005";

        /// <summary>
        /// Registration was handed a token that does not prove the address it was submitted with:
        /// unknown, unverified, expired, already spent, or issued for a different destination.
        /// One code for all five on purpose — telling them apart maps out the token space.
        /// </summary>
        public const string NotVerified = "VERIF_006";

        public const string ResendTooSoon = "VERIF_007";
        public const string SendLimitReached = "VERIF_008";
        public const string DeliveryFailed = "VERIF_009";
    }

    // Federated / external identity provider errors (EXT_xxx)
    public static class ExternalAuth
    {
        /// <summary>
        /// No provider credentials are configured — a fresh checkout's normal state. Retrying will
        /// not help; somebody has to set <c>Authentication:Google</c>.
        /// </summary>
        public const string NotConfigured = "EXT_001";

        /// <summary>
        /// The <c>state</c> on the callback was not minted here, was tampered with, or has expired.
        /// One code for all three on purpose — the user's answer is the same, and telling them apart
        /// tells somebody probing it which guess was closer.
        /// </summary>
        public const string InvalidState = "EXT_002";

        /// <summary>
        /// Google refused the authorization code, or its answer could not be read. Covers the
        /// ordinary case of a code that was already spent — the browser's Back button on the
        /// callback page.
        /// </summary>
        public const string ExchangeFailed = "EXT_003";

        /// <summary>
        /// The provider does not vouch for the address itself, so it proves nothing the six-digit
        /// code would not still have to establish.
        /// </summary>
        public const string EmailNotVerified = "EXT_004";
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
        /// A unique index rejected a write. Raised by <c>GlobalExceptionHandlingMiddleware</c> for the
        /// race a handler's own pre-check cannot close (two requests both find the value free); the
        /// pre-check's specific code (e.g. USER_002) is still what a non-racing duplicate returns.
        /// </summary>
        public const string DuplicateRecord = "SYS_004";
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

        /// <summary>The caller asked about a notification belonging to somebody else.</summary>
        public const string NotYours = "NOTIF_002";

        public const string TemplateNotFound = "NOTIF_003";

        /// <summary>The requested channels produced nothing sendable — see NotificationResult.</summary>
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
    }
}
