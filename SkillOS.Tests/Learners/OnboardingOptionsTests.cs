using System;
using System.Threading.Tasks;
using SkillOS.Api.Features.Catalog.Queries;
using SkillOS.Api.Features.Learners.Queries;
using SkillOS.Domain.Catalog;
using SkillOS.Persistance.DesignTime;
using Xunit;

namespace SkillOS.Tests.Learners;

public class OnboardingOptionsTests
{
    [Fact]
    public async Task GetOnboardingOptions_ReturnsStagesLanguagesAndFallbacks()
    {
        var factory = new ApplicationDbContextFactory();
        await using var db = factory.CreateDbContext([]);

        var handler = new GetOnboardingOptionsHandler(db);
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
    public async Task GetCatalogCourses_ReturnsCoursesForStage()
    {
        var factory = new ApplicationDbContextFactory();
        await using var db = factory.CreateDbContext([]);

        var handler = new GetCatalogCoursesHandler(db);

        var ugResult = await handler.Handle(new GetCatalogCoursesQuery("Undergraduate"), default);
        Assert.False(ugResult.IsError);
        Assert.NotEmpty(ugResult.Value.Courses);

        var schoolResult = await handler.Handle(new GetCatalogCoursesQuery("School"), default);
        Assert.False(schoolResult.IsError);
        Assert.NotEmpty(schoolResult.Value.Courses);
    }

    [Fact]
    public async Task GetCatalogInstitutions_SearchesAndReturnsInstitutions()
    {
        var factory = new ApplicationDbContextFactory();
        await using var db = factory.CreateDbContext([]);

        var handler = new GetCatalogInstitutionsHandler(db);

        var searchResult = await handler.Handle(new GetCatalogInstitutionsQuery("Institute", 10), default);
        Assert.False(searchResult.IsError);
        Assert.NotEmpty(searchResult.Value.Institutions);
        Assert.Contains("Other", searchResult.Value.Institutions);
    }
}
