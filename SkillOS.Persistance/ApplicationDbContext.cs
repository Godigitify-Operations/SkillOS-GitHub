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
using SkillOS.Domain.Universities;
using SkillOS.Persistance.ModelBuilderExtensions;
using UserModule = SkillOS.Domain.User.Module;

namespace SkillOS.Persistance;

public class ApplicationDbContext : DbContext
{
    private readonly IDomainEventEnqueuer _enqueuer;
    private readonly ILogger<ApplicationDbContext>? _logger;
    private readonly UserContext _userContext;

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

    /// <summary>
    /// Persists every DateTime as UTC and reads it back with Kind=Utc. PostgreSQL 'timestamp with time
    /// zone' (timestamptz) rejects any DateTime whose Kind is not Utc. Unspecified is assumed to already
    /// be UTC; Local is converted to UTC.
    /// </summary>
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
        // Configure snake_case naming convention for PostgreSQL
        modelBuilder.UseSnakeCaseNamingConvention();

        modelBuilder.ApplyConfigurationsFromAssembly(typeof(ApplicationDbContext).Assembly);
        modelBuilder.ApplyAllAuditableConfigurations();

        ApplyUtcDateTimeConverters(modelBuilder);
        ApplyGlobalQueryFilters(modelBuilder);
    }

    /// <summary>
    /// Applies the UTC converter to EVERY DateTime / DateTime? property in the model. Runs after all
    /// entity configurations so it covers every mapped date column, including nullable ones (which the
    /// ConfigureConventions Properties&lt;DateTime&gt;() convention does not reach). This is the single
    /// guard against Npgsql's "Cannot write DateTime with Kind=Unspecified to timestamptz" — it operates
    /// at the value-conversion layer, so it covers all write paths (AddRange/BulkAddAsync, Update, etc.).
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

    /// <summary>
    /// Applies global query filters: IsDeleted (soft-delete).
    /// IsActive is NOT filtered here — use SearchQuery.IsActive or explicit .Where() instead.
    /// </summary>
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

    /// <summary>
    /// Named query filter key for soft-delete (IsDeleted). Ignore this one to include deleted records.
    /// This is the single source of truth for soft-delete — application code must not re-implement it.
    /// </summary>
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

        foreach (var entity in domainEntities)
            entity.ClearDomainEvents();

        var result = await base.SaveChangesAsync(cancellationToken).ConfigureAwait(false);

        if (domainEvents.Count > 0)
        {
            try
            {
                _enqueuer.Enqueue(domainEvents);
                _logger?.LogDebug("Enqueued {Count} domain event(s)", domainEvents.Count);
            }
            catch (Exception ex)
            {
                _logger?.LogError(ex, "Failed to enqueue domain events after save");
                throw;
            }
        }

        return result;
    }

    private void GenerateEntityChangeEvents()
    {
        var processedKeys = new HashSet<string>();

        // VerificationCode is excluded alongside ActivityLog, and for a related reason: neither is
        // a business fact worth an audit event. A signup writes one row per code sent and one
        // update per guess, and each event becomes a Hangfire job and an ActivityLog row — so the
        // audit trail would be mostly one-time codes, and it would carry a second copy of every
        // email address and phone number somebody typed into the registration form.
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
                    // Priority 1: a domain method (Enable/Disable/Archive/Delete/Restore) already
                    // raised StatusChanged without a diff — enrich it with the change-tracker changes.
                    var statusEvent = entity.GetDomainEvents().OfType<EntityStatusChangedEvent>().FirstOrDefault();
                    if (statusEvent is not null)
                    {
                        statusEvent.Changes ??= BuildFieldChanges(entry);
                        break;
                    }
                    var changes = BuildFieldChanges(entry);
                    // Priority 2: a status field was changed — emit correct action
                    if (HasAnyStatusFieldModified(entry))
                    {
                        entity.AddDomainEvent(new EntityStatusChangedEvent(
                            typeName, entityId, ResolveStatusAction(entry), entityName) { Changes = changes });
                        break;
                    }
                    // Priority 3: plain data update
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

    // Audit/system columns excluded from the captured Changes diff — they're noise on the timeline.
    private static readonly HashSet<string> _changeExcludedFieldNames =
        new(StringComparer.OrdinalIgnoreCase)
        {
            "CreatedAt", "CreatedBy", "UpdatedAt", "UpdatedBy"
        };

    // Never surface secrets in an activity-log diff. CodeHash/CodeSalt belong here for the same
    // reason as the password pair, and more urgently: a verification code is six digits, so a
    // leaked hash and salt is minutes of offline work rather than a hard problem.
    private static readonly HashSet<string> _sensitiveFieldNames =
        new(StringComparer.OrdinalIgnoreCase)
        {
            "PasswordHash", "PasswordSalt", "RefreshToken", "CodeHash", "CodeSalt"
        };

    /// <summary>
    /// Builds the field-level diff for a Modified entry: every scalar property whose value
    /// actually changed, excluding audit/system and sensitive columns. Values are stored as raw
    /// strings (FK Guids and enums show as-is; friendly-name resolution is a later concern).
    /// </summary>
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

    /// <summary>
    /// Builds the initial field snapshot for an Added entry: every scalar property with a
    /// non-null value, excluding audit/system and sensitive columns. OldValue is null since the
    /// entity is new. Mirrors <see cref="BuildFieldChanges"/> so created logs carry the same payload.
    /// </summary>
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

    // entities.Update() marks ALL properties as Modified even if values didn't change,
    // so we must compare CurrentValue vs OriginalValue to detect a real status change.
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

    public DbSet<CourseDetail> CourseDetails { get; set; } = null!;
    public DbSet<University> Universities { get; set; } = null!;
    public DbSet<FieldOfStudy> FieldsOfStudy { get; set; } = null!;
    public DbSet<UniversityFieldOfStudy> UniversityFieldsOfStudy { get; set; } = null!;
    public DbSet<Programme> Programmes { get; set; } = null!;
    public DbSet<ProgrammeIntake> ProgrammeIntakes { get; set; } = null!;
    public DbSet<ProgrammeCourse> ProgrammeCourses { get; set; } = null!;
    public DbSet<Instructor> Instructors { get; set; } = null!;
    public DbSet<CourseCurriculumModule> CourseCurriculumModules { get; set; } = null!;
    public DbSet<CourseCurriculumLesson> CourseCurriculumLessons { get; set; } = null!;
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
}
