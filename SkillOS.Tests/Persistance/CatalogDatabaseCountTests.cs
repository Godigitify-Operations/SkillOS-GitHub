using SkillOS.Persistance.DesignTime;
using Microsoft.EntityFrameworkCore;
using Xunit;
using Xunit.Abstractions;

namespace SkillOS.Tests.Persistance;

[Trait("Category", "Integration")]
public class CatalogDatabaseCountTests
{
    private readonly ITestOutputHelper _output;

    public CatalogDatabaseCountTests(ITestOutputHelper output)
    {
        _output = output;
    }

    [Fact]
    [Trait("Category", "Integration")]
    public async Task VerifyCatalogDatabaseCounts()
    {
        var factory = new ApplicationDbContextFactory();
        await using var db = factory.CreateDbContext([]);

        var courseCount = await db.Courses.CountAsync();
        var roleCount = await db.TechRoles.CountAsync();
        var instCount = await db.Institutions.CountAsync();

        _output.WriteLine($"[VERIFIED] Courses in DB: {courseCount}");
        _output.WriteLine($"[VERIFIED] Tech Roles in DB: {roleCount}");
        _output.WriteLine($"[VERIFIED] Institutions in DB: {instCount}");

        Assert.True(courseCount > 0, "Courses should be seeded in PostgreSQL");
        Assert.True(roleCount > 0, "Tech Roles should be seeded in PostgreSQL");
        Assert.True(instCount > 0, "Institutions should be seeded in PostgreSQL");
    }
}
