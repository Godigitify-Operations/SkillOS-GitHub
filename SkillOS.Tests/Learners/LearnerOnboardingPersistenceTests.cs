using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging.Abstractions;
using SkillOS.Api.Features.Learners.Commands;
using SkillOS.Api.Features.Learners.Queries;
using SkillOS.Domain.Common;
using SkillOS.Domain.User;
using SkillOS.Persistance.DesignTime;
using Xunit;
using Xunit.Abstractions;

namespace SkillOS.Tests.Learners;

public class TestStringLocalizer : IStringLocalizer
{
    public LocalizedString this[string name] => new(name, name);
    public LocalizedString this[string name, params object[] arguments] => new(name, string.Format(name, arguments));
    public IEnumerable<LocalizedString> GetAllStrings(bool includeParentCultures) => [];
}

public class LearnerOnboardingPersistenceTests
{
    private readonly ITestOutputHelper _output;

    public LearnerOnboardingPersistenceTests(ITestOutputHelper output)
    {
        _output = output;
    }

    [Fact]
    public async Task SaveAndRetrieveLearnerOnboarding_PersistsToPostgresAndAllowsClearingInstitution()
    {
        var factory = new ApplicationDbContextFactory();
        await using var db = factory.CreateDbContext([]);

        var testUserId = Guid.CreateVersion7();
        var email = $"testlearner_{Guid.NewGuid():N}@skillos.test";

        // Insert prerequisite User row to satisfy FK constraint
        var testUser = new User
        {
            Id = testUserId,
            UserName = email,
            Email = email,
            PasswordHash = "hash",
            PasswordSalt = "salt",
            IsActive = true,
        };
        await db.Users.AddAsync(testUser);
        await db.UserRoles.AddAsync(new UserRole { UserId = testUserId, RoleId = SystemRoles.Learner });
        await db.SaveChangesAsync();

        var userContext = new UserContext
        {
            Id = testUserId,
            UserId = testUserId,
            UserName = email,
        };

        var localizer = new TestStringLocalizer();

        var saveHandler = new SaveLearnerOnboardingHandler(
            db,
            userContext,
            localizer,
            NullLogger<SaveLearnerOnboardingHandler>.Instance);

        var getHandler = new GetLearnerOnboardingHandler(
            db,
            userContext,
            localizer);

        try
        {
            // 1. Partial step save (Step 1 background) without completion
            var partialStep1Cmd = new SaveLearnerOnboardingCommand
            {
                Stage = "Undergraduate",
                Course = "B.Tech Computer Science and Engineering (CSE)",
                Institution = "IIT Bombay",
                IsComplete = false,
            };

            var step1Result = await saveHandler.Handle(partialStep1Cmd, default);
            Assert.False(step1Result.IsError);
            Assert.False(step1Result.Value.IsComplete);
            Assert.Null(step1Result.Value.CompletedAt);

            var dbPartial = await db.Learners.AsNoTracking().FirstOrDefaultAsync(l => l.UserId == testUserId);
            Assert.NotNull(dbPartial);
            Assert.Null(dbPartial.OnboardingCompletedAt); // CompletedAt must be null during partial steps
            Assert.NotNull(dbPartial.CourseId);
            Assert.NotNull(dbPartial.InstitutionId);

            _output.WriteLine("[STEP 1 SAVED] Partial step saved; OnboardingCompletedAt is correctly null.");

            // 2. Clear the optional institution (pass empty string)
            var clearInstCmd = new SaveLearnerOnboardingCommand
            {
                Institution = "",
                IsComplete = false,
            };
            var clearResult = await saveHandler.Handle(clearInstCmd, default);
            Assert.False(clearResult.IsError);

            var updatedLearner = await db.Learners.AsNoTracking().FirstOrDefaultAsync(l => l.UserId == testUserId);
            Assert.NotNull(updatedLearner);
            Assert.Null(updatedLearner.InstitutionId);
            Assert.Null(updatedLearner.CustomInstitution);

            _output.WriteLine("[CLEARED] Institution successfully removed from PostgreSQL row.");

            // 3. Final completion save (Take Test finished)
            var finishCmd = new SaveLearnerOnboardingCommand
            {
                TargetRole = "Software Development Engineer (SDE 1 / SDE 2)",
                Language = "English (Professional)",
                AssessmentStatus = "completed",
                IsComplete = true,
            };

            var finishResult = await saveHandler.Handle(finishCmd, default);
            Assert.False(finishResult.IsError);
            Assert.True(finishResult.Value.IsComplete);
            Assert.NotNull(finishResult.Value.CompletedAt);

            var dbCompleted = await db.Learners.AsNoTracking().FirstOrDefaultAsync(l => l.UserId == testUserId);
            Assert.NotNull(dbCompleted);
            Assert.NotNull(dbCompleted.OnboardingCompletedAt);
            Assert.Equal("completed", dbCompleted.AssessmentStatus);

            _output.WriteLine($"[COMPLETED] OnboardingCompletedAt stamped: {dbCompleted.OnboardingCompletedAt}");

            // 4. Query back via Get handler
            var getResult = await getHandler.Handle(new GetLearnerOnboardingQuery(), default);
            Assert.False(getResult.IsError);
            Assert.Equal("Undergraduate", getResult.Value.Stage);
            Assert.True(getResult.Value.IsComplete);
            Assert.NotNull(getResult.Value.CompletedAt);
        }
        finally
        {
            // Cleanup test learner and user
            var learnerToDelete = await db.Learners.FirstOrDefaultAsync(l => l.UserId == testUserId);
            if (learnerToDelete != null)
            {
                db.Learners.Remove(learnerToDelete);
            }

            var userToDelete = await db.Users.FirstOrDefaultAsync(u => u.Id == testUserId);
            if (userToDelete != null)
            {
                db.Users.Remove(userToDelete);
            }

            await db.SaveChangesAsync();
        }
    }

    [Fact]
    public async Task SkipAssessment_WithIsCompleteTrue_StampsOnboardingCompletedAtAndSkippedStatus()
    {
        var factory = new ApplicationDbContextFactory();
        await using var db = factory.CreateDbContext([]);

        var testUserId = Guid.CreateVersion7();
        var email = $"testskip_{Guid.NewGuid():N}@skillos.test";

        var testUser = new User
        {
            Id = testUserId,
            UserName = email,
            Email = email,
            PasswordHash = "hash",
            PasswordSalt = "salt",
            IsActive = true,
        };
        await db.Users.AddAsync(testUser);
        await db.UserRoles.AddAsync(new UserRole { UserId = testUserId, RoleId = SystemRoles.Learner });
        await db.SaveChangesAsync();

        var userContext = new UserContext
        {
            Id = testUserId,
            UserId = testUserId,
            UserName = email,
        };

        var localizer = new TestStringLocalizer();
        var saveHandler = new SaveLearnerOnboardingHandler(
            db,
            userContext,
            localizer,
            NullLogger<SaveLearnerOnboardingHandler>.Instance);

        try
        {
            var skipCmd = new SaveLearnerOnboardingCommand
            {
                Stage = "Diploma",
                Course = "Diploma in Computer Science & Engineering (DCSE)",
                TargetRole = "Frontend Developer (React / Next.js)",
                Language = "English (Professional)",
                AssessmentStatus = "skipped",
                IsComplete = true,
            };

            var result = await saveHandler.Handle(skipCmd, default);
            Assert.False(result.IsError);
            Assert.True(result.Value.IsComplete);
            Assert.NotNull(result.Value.CompletedAt);

            var dbLearner = await db.Learners.AsNoTracking().FirstOrDefaultAsync(l => l.UserId == testUserId);
            Assert.NotNull(dbLearner);
            Assert.Equal("skipped", dbLearner.AssessmentStatus);
            Assert.NotNull(dbLearner.OnboardingCompletedAt);

            _output.WriteLine($"[SKIPPED PATH VERIFIED] AssessmentStatus: {dbLearner.AssessmentStatus}, CompletedAt: {dbLearner.OnboardingCompletedAt}");
        }
        finally
        {
            var learnerToDelete = await db.Learners.FirstOrDefaultAsync(l => l.UserId == testUserId);
            if (learnerToDelete != null) db.Learners.Remove(learnerToDelete);
            var userToDelete = await db.Users.FirstOrDefaultAsync(u => u.Id == testUserId);
            if (userToDelete != null) db.Users.Remove(userToDelete);
            await db.SaveChangesAsync();
        }
    }

    [Fact]
    public async Task SaveAndRetrieveLearnerOnboarding_SavesSkillsAndCustomStageCorrectly()
    {
        var factory = new ApplicationDbContextFactory();
        await using var db = factory.CreateDbContext([]);

        var testUserId = Guid.CreateVersion7();
        var email = $"testskills_{Guid.NewGuid():N}@skillos.test";

        var testUser = new User
        {
            Id = testUserId,
            UserName = email,
            Email = email,
            PasswordHash = "hash",
            PasswordSalt = "salt",
            IsActive = true,
        };
        await db.Users.AddAsync(testUser);
        await db.UserRoles.AddAsync(new UserRole { UserId = testUserId, RoleId = SystemRoles.Learner });
        await db.SaveChangesAsync();

        var userContext = new UserContext
        {
            Id = testUserId,
            UserId = testUserId,
            UserName = email,
        };

        var localizer = new TestStringLocalizer();
        var saveHandler = new SaveLearnerOnboardingHandler(
            db,
            userContext,
            localizer,
            NullLogger<SaveLearnerOnboardingHandler>.Instance);

        var getHandler = new GetLearnerOnboardingHandler(
            db,
            userContext,
            localizer);

        try
        {
            // 1. Step 1: Save with custom stage ("Other" + CustomStage)
            var step1Cmd = new SaveLearnerOnboardingCommand
            {
                Stage = "Other",
                CustomStage = "PhD Research Fellow",
                Course = "Advanced Machine Learning",
                Institution = "Stanford University",
                IsComplete = false,
            };

            var step1Result = await saveHandler.Handle(step1Cmd, default);
            Assert.False(step1Result.IsError);
            Assert.Equal("Other", step1Result.Value.Stage);
            Assert.Equal("PhD Research Fellow", step1Result.Value.CustomStage);

            // 2. Step 2: Save skills and target role
            var skillsList = new List<string> { "Python", "React", "TypeScript", "SQL" };
            var step2Cmd = new SaveLearnerOnboardingCommand
            {
                TargetRole = "Full-Stack Software Engineer (Java / MERN / Python)",
                Language = "English (Professional)",
                Skills = skillsList,
                IsComplete = false,
            };

            var step2Result = await saveHandler.Handle(step2Cmd, default);
            Assert.False(step2Result.IsError);
            Assert.NotNull(step2Result.Value.Skills);
            Assert.Equal(4, step2Result.Value.Skills.Count);
            Assert.Contains("Python", step2Result.Value.Skills);
            Assert.Contains("React", step2Result.Value.Skills);

            // 3. Query back via GetLearnerOnboardingHandler
            var getResult = await getHandler.Handle(new GetLearnerOnboardingQuery(), default);
            Assert.False(getResult.IsError);
            Assert.Equal("Other", getResult.Value.Stage);
            Assert.Equal("PhD Research Fellow", getResult.Value.CustomStage);
            Assert.NotNull(getResult.Value.Skills);
            Assert.Equal(4, getResult.Value.Skills.Count);
            Assert.Contains("TypeScript", getResult.Value.Skills);
            Assert.Contains("SQL", getResult.Value.Skills);

            // 4. Test direct custom stage value handling (graceful fallback)
            var directCustomStageCmd = new SaveLearnerOnboardingCommand
            {
                Stage = "Self Taught Developer",
                IsComplete = false,
            };
            var directResult = await saveHandler.Handle(directCustomStageCmd, default);
            Assert.False(directResult.IsError);
            Assert.Equal("Other", directResult.Value.Stage);
            Assert.Equal("Self Taught Developer", directResult.Value.CustomStage);

            var dbLearner = await db.Learners.AsNoTracking().FirstOrDefaultAsync(l => l.UserId == testUserId);
            Assert.NotNull(dbLearner);
            Assert.Equal("Other", dbLearner.EducationStage);
            Assert.Equal("Self Taught Developer", dbLearner.CustomEducationStage);
            Assert.NotNull(dbLearner.Skills);
        }
        finally
        {
            var learnerToDelete = await db.Learners.FirstOrDefaultAsync(l => l.UserId == testUserId);
            if (learnerToDelete != null) db.Learners.Remove(learnerToDelete);
            var userToDelete = await db.Users.FirstOrDefaultAsync(u => u.Id == testUserId);
            if (userToDelete != null) db.Users.Remove(userToDelete);
            await db.SaveChangesAsync();
        }
    }
}
