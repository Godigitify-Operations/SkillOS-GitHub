using System.Linq.Expressions;
using System.Reflection;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using Microsoft.Extensions.Logging;
using SkillOS.Domain.Audit;
using SkillOS.Domain.Base;
using SkillOS.Domain.Common;
using SkillOS.Domain.Events;
using SkillOS.Domain.Notification;
using SkillOS.Domain.User;
using SkillOS.Domain.Catalog;
using SkillOS.Domain.Courses;
using SkillOS.Domain.InstituteContests;
using SkillOS.Domain.SkillPassport;
using SkillOS.Domain.Submissions;
using SkillOS.Domain.Universities;
using SkillOS.Persistance.ModelBuilderExtensions;
using UserModule = SkillOS.Domain.User.Module;

namespace SkillOS.Persistance;

public class ApplicationDbContext : DbContext
{
    private readonly IDomainEventEnqueuer _enqueuer;
    private readonly ILogger<ApplicationDbContext>? _logger;
    private readonly UserContext _userContext;
    private readonly List<IDomainEvent> _pendingTransactionEvents = [];

    public ApplicationDbContext(
        DbContextOptions<ApplicationDbContext> options,
        IDomainEventEnqueuer enqueuer,
        UserContext userContext,
        ILogger<ApplicationDbContext>? logger = null)
        : base(options)
    {
        _enqueuer = enqueuer ?? throw new ArgumentNullException(nameof(enqueuer));
        _userContext = userContext ?? throw new ArgumentNullException(nameof(userContext));
        _logger = logger;
    }

    /// <summary>Writes every DateTime as UTC (Unspecified is assumed UTC); timestamptz rejects other kinds.</summary>
    private static readonly ValueConverter<DateTime, DateTime> UtcConverter = new(
        v => v.Kind == DateTimeKind.Utc ? v
           : v.Kind == DateTimeKind.Local ? v.ToUniversalTime()
           : DateTime.SpecifyKind(v, DateTimeKind.Utc),
        v => DateTime.SpecifyKind(v, DateTimeKind.Utc));

    private static readonly ValueConverter<DateTime?, DateTime?> UtcNullableConverter = new(
        v => !v.HasValue ? v
           : v.Value.Kind == DateTimeKind.Utc ? v
           : v.Value.Kind == DateTimeKind.Local ? v.Value.ToUniversalTime()
           : DateTime.SpecifyKind(v.Value, DateTimeKind.Utc),
        v => v.HasValue ? DateTime.SpecifyKind(v.Value, DateTimeKind.Utc) : v);

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.UseSnakeCaseNamingConvention();

        modelBuilder.ApplyConfigurationsFromAssembly(typeof(ApplicationDbContext).Assembly);
        modelBuilder.ApplyAllAuditableConfigurations();

        ApplyUtcDateTimeConverters(modelBuilder);
        ApplyGlobalQueryFilters(modelBuilder);
    }

    /// <summary>
    /// Applies the UTC converter to every DateTime and DateTime? property, after all configurations —
    /// ConfigureConventions doesn't reach nullable ones.
    /// </summary>
    private static void ApplyUtcDateTimeConverters(ModelBuilder modelBuilder)
    {
        foreach (var entityType in modelBuilder.Model.GetEntityTypes())
        {
            foreach (var property in entityType.GetProperties())
            {
                if (property.ClrType == typeof(DateTime))
                    property.SetValueConverter(UtcConverter);
                else if (property.ClrType == typeof(DateTime?))
                    property.SetValueConverter(UtcNullableConverter);
            }
        }
    }

    /// <summary>Soft-delete is the only global filter. IsActive is filtered per query, not here.</summary>
    private void ApplyGlobalQueryFilters(ModelBuilder modelBuilder)
    {
        foreach (var entityType in modelBuilder.Model.GetEntityTypes())
        {
            var clrType = entityType.ClrType;
            if (typeof(AuditableBase).IsAssignableFrom(clrType) ||
                typeof(BaseEntity).IsAssignableFrom(clrType))
            {
                var method = typeof(ApplicationDbContext)
                    .GetMethod(nameof(ApplyGlobalFilterForEntity), BindingFlags.NonPublic | BindingFlags.Instance)!
                    .MakeGenericMethod(clrType);
                method.Invoke(this, new object[] { modelBuilder });
            }
        }
    }

    public const string SoftDeleteQueryFilter = "SoftDeleteFilter";

    private void ApplyGlobalFilterForEntity<T>(ModelBuilder modelBuilder) where T : class
    {
        var entity = modelBuilder.Entity<T>();

        if (typeof(AuditableBase).IsAssignableFrom(typeof(T)))
        {
            var param = Expression.Parameter(typeof(T), "e");
            var isDeleted = Expression.Property(param, nameof(AuditableBase.IsDeleted));

            entity.HasQueryFilter(SoftDeleteQueryFilter, Expression.Lambda<Func<T, bool>>(Expression.Not(isDeleted), param));
        }
    }

    public override async Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        GenerateEntityChangeEvents();
        var domainEntities = ChangeTracker.Entries<DomainEntity>()
            .Select(e => e.Entity)
            .ToList();

        var domainEvents = domainEntities
            .SelectMany(e => e.GetDomainEvents())
            .ToList();

        var result = await base.SaveChangesAsync(cancellationToken).ConfigureAwait(false);

        if (domainEvents.Count > 0)
        {
            if (Database.CurrentTransaction is not null)
            {
                _pendingTransactionEvents.AddRange(domainEvents);
            }
            else
            {
                await EnqueueDomainEventsAsync(domainEvents, cancellationToken).ConfigureAwait(false);
            }
        }

        foreach (var entity in domainEntities)
            entity.ClearDomainEvents();

        return result;
    }

    internal async Task FlushPendingDomainEventsAsync(CancellationToken cancellationToken)
    {
        if (_pendingTransactionEvents.Count == 0)
            return;

        var eventsToFlush = _pendingTransactionEvents.ToList();
        _pendingTransactionEvents.Clear();
        await EnqueueDomainEventsAsync(eventsToFlush, cancellationToken).ConfigureAwait(false);
    }

    internal void ClearPendingDomainEvents() => _pendingTransactionEvents.Clear();

    private async Task EnqueueDomainEventsAsync(IReadOnlyList<IDomainEvent> domainEvents, CancellationToken cancellationToken)
    {
        try
        {
            await _enqueuer.EnqueueAsync(domainEvents, cancellationToken).ConfigureAwait(false);
            _logger?.LogDebug("Enqueued {Count} domain event(s)", domainEvents.Count);
        }
        catch (Exception ex)
        {
            _logger?.LogError(ex, "Failed to enqueue domain events after save");
            throw;
        }
    }

    private void GenerateEntityChangeEvents()
    {
        var processedKeys = new HashSet<string>();

        // Not audited: one row per code sent and one update per guess would flood the trail with
        // one-time codes and copies of every address typed into registration.
        foreach (var entry in ChangeTracker.Entries<DomainEntity>()
                                           .Where(e => e.Entity is not ActivityLog
                                                       and not VerificationCode))
        {
            var entity   = entry.Entity;
            var entityId = GetEntityId(entity);
            var key      = $"{entity.GetType().Name}:{entityId}";

            if (!processedKeys.Add(key)) continue;

            var typeName   = entity.GetType().Name;
            var entityName = entity.GetEntityName();

            switch (entry.State)
            {
                case EntityState.Added:
                    if (HasEvent<EntityStatusChangedEvent>(entity))
                        break;
                    if (!HasEvent<EntityCreatedEvent>(entity))
                        entity.AddDomainEvent(new EntityCreatedEvent(typeName, entityId, entityName)
                            { Changes = BuildCreatedFieldChanges(entry) });
                    break;

                case EntityState.Modified:
                    // A domain method raised StatusChanged without a diff: add the tracked changes.
                    var statusEvent = entity.GetDomainEvents().OfType<EntityStatusChangedEvent>().FirstOrDefault();
                    if (statusEvent is not null)
                    {
                        statusEvent.Changes ??= BuildFieldChanges(entry);
                        break;
                    }
                    var changes = BuildFieldChanges(entry);
                    if (HasAnyStatusFieldModified(entry))
                    {
                        entity.AddDomainEvent(new EntityStatusChangedEvent(
                            typeName, entityId, ResolveStatusAction(entry), entityName) { Changes = changes });
                        break;
                    }
                    if (changes is { Count: > 0 })
                        entity.AddDomainEvent(new EntityUpdatedEvent(typeName, entityId, entityName) { Changes = changes });
                    break;

                case EntityState.Deleted:
                    if (!HasEvent<EntityStatusChangedEvent>(entity))
                        entity.AddDomainEvent(new EntityStatusChangedEvent(
                            typeName, entityId, EntityStatusAction.Deleted, entityName));
                    break;
            }
        }
    }

    private static readonly HashSet<string> _statusFieldNames =
        new(StringComparer.OrdinalIgnoreCase) { "Status", "IsActive", "IsDeleted" };

    private static readonly HashSet<string> _changeExcludedFieldNames =
        new(StringComparer.OrdinalIgnoreCase)
        {
            "CreatedAt", "CreatedBy", "UpdatedAt", "UpdatedBy"
        };

    // Never put secrets in an activity-log diff. A six-digit code's hash and salt fall to offline
    // brute force in minutes.
    private static readonly HashSet<string> _sensitiveFieldNames =
        new(StringComparer.OrdinalIgnoreCase)
        {
            "PasswordHash", "PasswordSalt", "RefreshToken", "RefreshTokenExpiresAt", "TokensRevokedBefore", "CodeHash", "CodeSalt"
        };

    private static List<FieldChange>? BuildFieldChanges(Microsoft.EntityFrameworkCore.ChangeTracking.EntityEntry entry)
    {
        var changes = entry.Properties
            .Where(p => p.IsModified
                        && !_changeExcludedFieldNames.Contains(p.Metadata.Name)
                        && !_sensitiveFieldNames.Contains(p.Metadata.Name)
                        && !Equals(p.CurrentValue, p.OriginalValue))
            .Select(p => new FieldChange
            {
                Field    = p.Metadata.Name,
                OldValue = p.OriginalValue?.ToString(),
                NewValue = p.CurrentValue?.ToString(),
            })
            .ToList();

        return changes.Count > 0 ? changes : null;
    }

    private static List<FieldChange>? BuildCreatedFieldChanges(Microsoft.EntityFrameworkCore.ChangeTracking.EntityEntry entry)
    {
        var changes = entry.Properties
            .Where(p => !_changeExcludedFieldNames.Contains(p.Metadata.Name)
                        && !_sensitiveFieldNames.Contains(p.Metadata.Name)
                        && p.CurrentValue is not null)
            .Select(p => new FieldChange
            {
                Field    = p.Metadata.Name,
                OldValue = null,
                NewValue = p.CurrentValue?.ToString(),
            })
            .ToList();

        return changes.Count > 0 ? changes : null;
    }

    private static bool HasEvent<TEvent>(DomainEntity entity) where TEvent : class, IDomainEvent
        => entity.GetDomainEvents().OfType<TEvent>().Any();

    // Update() marks every property Modified, so compare current and original values.
    private static bool HasAnyStatusFieldModified(Microsoft.EntityFrameworkCore.ChangeTracking.EntityEntry entry)
        => entry.Properties.Any(p =>
            _statusFieldNames.Contains(p.Metadata.Name) &&
            p.IsModified &&
            !Equals(p.CurrentValue, p.OriginalValue));

    private static EntityStatusAction ResolveStatusAction(Microsoft.EntityFrameworkCore.ChangeTracking.EntityEntry entry)
    {
        var isDeleted = entry.Properties.FirstOrDefault(p => p.Metadata.Name == "IsDeleted");
        if (isDeleted is { IsModified: true } &&
            !Equals(isDeleted.CurrentValue, isDeleted.OriginalValue) &&
            isDeleted.CurrentValue is true)
            return EntityStatusAction.Deleted;

        var isActive = entry.Properties.FirstOrDefault(p => p.Metadata.Name == "IsActive");
        if (isActive is { IsModified: true } && !Equals(isActive.CurrentValue, isActive.OriginalValue))
            return isActive.CurrentValue is true ? EntityStatusAction.Enabled : EntityStatusAction.Disabled;

        return EntityStatusAction.Archived;
    }

    private static string GetEntityId(DomainEntity entity)
    {
        var type = entity.GetType();
        var idProp = type.GetProperty("Id", BindingFlags.Public | BindingFlags.Instance);
        if (idProp != null)
            return (idProp.GetValue(entity) ?? string.Empty).ToString() ?? string.Empty;
        return Guid.Empty.ToString();
    }

    public DbSet<LearnerLectureProgress> LearnerLectureProgress { get; set; } = null!;
    public DbSet<LearnerCourseEnrollment> LearnerCourseEnrollments { get; set; } = null!;
    public DbSet<CourseAnnouncement> CourseAnnouncements { get; set; } = null!;
    public DbSet<LearnerSubmission> LearnerSubmissions { get; set; } = null!;
    public DbSet<LearnerSubmissionAttempt> LearnerSubmissionAttempts { get; set; } = null!;
    public DbSet<LearnerSubmissionReview> LearnerSubmissionReviews { get; set; } = null!;

    public DbSet<User> Users { get; set; } = null!;
    public DbSet<Learner> Learners { get; set; } = null!;
    public DbSet<VerificationCode> VerificationCodes { get; set; } = null!;
    public DbSet<Role> Roles { get; set; } = null!;
    public DbSet<UserRole> UserRoles { get; set; } = null!;
    public DbSet<UserModule> Modules { get; set; } = null!;
    public DbSet<Menu> Menus { get; set; } = null!;
    public DbSet<UserPermission> UserPermissions { get; set; } = null!;
    public DbSet<RolePermission> RolePermissions { get; set; } = null!;
    public DbSet<ActivityLog> ActivityLogs { get; set; } = null!;

    public DbSet<NotificationTemplate> NotificationTemplates { get; set; } = null!;
    public DbSet<NotificationLog> NotificationLogs { get; set; } = null!;
    public DbSet<UserNotificationPreference> UserNotificationPreferences { get; set; } = null!;

    public DbSet<Institution> Institutions { get; set; } = null!;
    public DbSet<Course> Courses { get; set; } = null!;
    public DbSet<TechRole> TechRoles { get; set; } = null!;
    public DbSet<CareerRoadmap> CareerRoadmaps { get; set; } = null!;
    public DbSet<CareerRoadmapStage> CareerRoadmapStages { get; set; } = null!;
    public DbSet<SkillCatalogItem> SkillCatalogItems { get; set; } = null!;
    public DbSet<BadgeDefinition> BadgeDefinitions { get; set; } = null!;

    public DbSet<CourseDetail> CourseDetails { get; set; } = null!;
    public DbSet<University> Universities { get; set; } = null!;
    public DbSet<FieldOfStudy> FieldsOfStudy { get; set; } = null!;
    public DbSet<UniversityFieldOfStudy> UniversityFieldsOfStudy { get; set; } = null!;
    public DbSet<Programme> Programmes { get; set; } = null!;
    public DbSet<ProgrammeIntake> ProgrammeIntakes { get; set; } = null!;
    public DbSet<ProgrammeCourse> ProgrammeCourses { get; set; } = null!;
    public DbSet<Instructor> Instructors { get; set; } = null!;
    public DbSet<CourseCurriculumModule> CourseCurriculumModules { get; set; } = null!;
    public DbSet<CourseCurriculumLecture> CourseCurriculumLectures { get; set; } = null!;
    public DbSet<CourseProject> CourseProjects { get; set; } = null!;
    public DbSet<CourseHighlight> CourseHighlights { get; set; } = null!;
    public DbSet<CourseCareerOutcome> CourseCareerOutcomes { get; set; } = null!;
    public DbSet<CourseReview> CourseReviews { get; set; } = null!;
    public DbSet<CourseLab> CourseLabs { get; set; } = null!;
    public DbSet<LabStarterFile> LabStarterFiles { get; set; } = null!;
    public DbSet<LabAttachment> LabAttachments { get; set; } = null!;
    public DbSet<LabTestCase> LabTestCases { get; set; } = null!;
    public DbSet<CourseAssignment> CourseAssignments { get; set; } = null!;
    public DbSet<CourseResource> CourseResources { get; set; } = null!;
    public DbSet<StudentInvitation> StudentInvitations { get; set; } = null!;
    public DbSet<MentorInvitation> MentorInvitations { get; set; } = null!;
    public DbSet<InstituteAdminInvitation> InstituteAdminInvitations { get; set; } = null!;
    public DbSet<Cohort> Cohorts { get; set; } = null!;
    public DbSet<CohortMember> CohortMembers { get; set; } = null!;
    public DbSet<CohortMentor> CohortMentors { get; set; } = null!;

    public DbSet<SkillPassport> SkillPassports { get; set; } = null!;
    public DbSet<LearnerBadge> LearnerBadges { get; set; } = null!;
    public DbSet<SkillPassportProficiency> SkillPassportProficiencies { get; set; } = null!;
    public DbSet<SkillPassportSkill> SkillPassportSkills { get; set; } = null!;
    public DbSet<SkillPassportPerformancePoint> SkillPassportPerformancePoints { get; set; } = null!;
    public DbSet<SkillPassportAchievement> SkillPassportAchievements { get; set; } = null!;

    public DbSet<InstituteContest> InstituteContests { get; set; } = null!;
    public DbSet<InstituteContestProblem> InstituteContestProblems { get; set; } = null!;
    public DbSet<InstituteContestProblemTestCase> InstituteContestProblemTestCases { get; set; } = null!;
    public DbSet<InstituteContestCohort> InstituteContestCohorts { get; set; } = null!;
    public DbSet<InstituteContestParticipant> InstituteContestParticipants { get; set; } = null!;
    public DbSet<InstituteContestSubmission> InstituteContestSubmissions { get; set; } = null!;
    public DbSet<InstituteContestIntegrityAlert> InstituteContestIntegrityAlerts { get; set; } = null!;
    public DbSet<InstituteContestAnnouncement> InstituteContestAnnouncements { get; set; } = null!;
}
