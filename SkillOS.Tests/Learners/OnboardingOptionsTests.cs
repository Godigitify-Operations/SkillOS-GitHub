using System;
using System.Threading.Tasks;
using SkillOS.Api.Features.Catalog.Queries;
using SkillOS.Api.Features.Learners.Queries;
using SkillOS.Domain.Catalog;
using SkillOS.Domain.Common;
using SkillOS.Persistance.DesignTime;
using SkillOS.Persistance.Implementations;
using Xunit;

namespace SkillOS.Tests.Learners;

[Trait("Category", "Integration")]
public class OnboardingOptionsTests
{
    [Fact]
    [Trait("Category", "Integration")]
    public async Task GetOnboardingOptions_ReturnsStagesLanguagesAndFallbacks()
    {
        var factory = new ApplicationDbContextFactory();
        await using var db = factory.CreateDbContext([]);
        var userContext = new UserContext();
        var courses = new CourseRepository(db, userContext);
        var roles = new TechRoleRepository(db, userContext);
        var institutions = new InstitutionRepository(db, userContext);

        var handler = new GetOnboardingOptionsHandler(courses, roles, institutions);
        var result = await handler.Handle(new GetOnboardingOptionsQuery(), default);

        Assert.False(result.IsError);
        var data = result.Value;

        Assert.NotNull(data);
        Assert.Contains("Undergraduate", data.EducationStages);
        Assert.Contains("School", data.EducationStages);
        Assert.Contains("Other", data.EducationStages);

        Assert.Contains("English (Professional)", data.LearningLanguages);
        Assert.Contains("Other", data.LearningLanguages);

        Assert.NotEmpty(data.CoursesByStage);
        Assert.NotEmpty(data.TargetRoles);
        Assert.Contains("Other", data.TargetRoles);
    }

    [Fact]
    [Trait("Category", "Integration")]
    public async Task GetCatalogCourses_ReturnsCoursesForStage()
    {
        var factory = new ApplicationDbContextFactory();
        await using var db = factory.CreateDbContext([]);
        var userContext = new UserContext();
        var courses = new CourseRepository(db, userContext);

        var handler = new GetCatalogCoursesHandler(courses);

        var ugResult = await handler.Handle(new GetCatalogCoursesQuery("Undergraduate"), default);
        Assert.False(ugResult.IsError);
        Assert.NotEmpty(ugResult.Value.Courses);

        var schoolResult = await handler.Handle(new GetCatalogCoursesQuery("School"), default);
        Assert.False(schoolResult.IsError);
        Assert.NotEmpty(schoolResult.Value.Courses);
    }

    [Fact]
    [Trait("Category", "Integration")]
    public async Task GetCatalogInstitutions_SearchesAndReturnsInstitutions()
    {
        var factory = new ApplicationDbContextFactory();
        await using var db = factory.CreateDbContext([]);
        var userContext = new UserContext();
        var institutions = new InstitutionRepository(db, userContext);

        var handler = new GetCatalogInstitutionsHandler(institutions);

        var searchResult = await handler.Handle(new GetCatalogInstitutionsQuery("Institute", 10), default);
        Assert.False(searchResult.IsError);
        Assert.NotEmpty(searchResult.Value.Institutions);
        Assert.Contains(searchResult.Value.Institutions, i => i.Contains("Institute", StringComparison.OrdinalIgnoreCase));
    }

    [Fact]
    [Trait("Category", "Integration")]
    public async Task GetCatalogInstitutions_SingleCharacterQuery_MatchesOnlyStartsWith()
    {
        var factory = new ApplicationDbContextFactory();
        await using var db = factory.CreateDbContext([]);
        var userContext = new UserContext();
        var institutions = new InstitutionRepository(db, userContext);

        var handler = new GetCatalogInstitutionsHandler(institutions);

        var searchResult = await handler.Handle(new GetCatalogInstitutionsQuery("i", 10), default);
        Assert.False(searchResult.IsError);
        Assert.NotEmpty(searchResult.Value.Institutions);

        // Every returned item should start with 'i' (either short name or name)
        foreach (var inst in searchResult.Value.Institutions)
        {
            var startsWithI = inst.StartsWith("i", StringComparison.OrdinalIgnoreCase)
                || (inst.Contains("(") && inst.Substring(inst.IndexOf('(') + 1).StartsWith("i", StringComparison.OrdinalIgnoreCase));
            Assert.True(startsWithI, $"Institution '{inst}' was expected to start with 'i'.");
        }
    }

    [Fact]
    [Trait("Category", "Integration")]
    public async Task GetCatalogInstitutions_RanksPrefixMatchesFirst()
    {
        var factory = new ApplicationDbContextFactory();
        await using var db = factory.CreateDbContext([]);
        var userContext = new UserContext();
        var institutions = new InstitutionRepository(db, userContext);

        var handler = new GetCatalogInstitutionsHandler(institutions);

        var searchResult = await handler.Handle(new GetCatalogInstitutionsQuery("tech", 20), default);
        Assert.False(searchResult.IsError);
        Assert.NotEmpty(searchResult.Value.Institutions);

        // Verify that prefix matches appear before non-prefix matches
        var sawNonPrefix = false;
        foreach (var inst in searchResult.Value.Institutions)
        {
            var isPrefix = inst.StartsWith("tech", StringComparison.OrdinalIgnoreCase)
                || (inst.Contains("(") && inst.Substring(inst.IndexOf('(') + 1).StartsWith("tech", StringComparison.OrdinalIgnoreCase));

            if (!isPrefix)
            {
                sawNonPrefix = true;
            }
            else if (sawNonPrefix)
            {
                Assert.Fail($"Prefix match '{inst}' appeared after a non-prefix match in the result set.");
            }
        }
    }
}
