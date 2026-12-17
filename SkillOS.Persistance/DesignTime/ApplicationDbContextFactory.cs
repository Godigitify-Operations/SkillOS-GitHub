using SkillOS.Domain.Common;
using SkillOS.Domain.Events;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.Extensions.Configuration;

namespace SkillOS.Persistance.DesignTime;

/// <summary>Builds the DbContext for <c>dotnet ef</c> without starting the API host.</summary>
public sealed class ApplicationDbContextFactory : IDesignTimeDbContextFactory<ApplicationDbContext>
{
    public ApplicationDbContext CreateDbContext(string[] args)
    {
        var apiProjectDir = FindApiProjectDirectory();

        var configuration = new ConfigurationBuilder()
            .SetBasePath(apiProjectDir)
            .AddJsonFile("appsettings.json", optional: true, reloadOnChange: false)
            .AddJsonFile("appsettings.Development.json", optional: true, reloadOnChange: false)
            .AddJsonFile("secrets.json", optional: true, reloadOnChange: false)
            // Spelled out because Persistance can't reference SkillOS.Api. Keep in step with
            // <UserSecretsId> in SkillOS.Api.csproj.
            .AddUserSecrets("d2e2e136-9c44-4deb-a927-9069d98cfac8")
            .AddEnvironmentVariables()
            .Build();

        var connectionString = configuration.GetConnectionString("DefaultConnection");
        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new InvalidOperationException(
                "No database connection string found for migrations. " +
                "Set it in SkillOS.Api user secrets (dotnet user-secrets set " +
                "\"ConnectionStrings:DefaultConnection\" \"...\" --project SkillOS.Api), " +
                "in appsettings.Development.json, or as the environment variable " +
                "ConnectionStrings__DefaultConnection.");
        }

        var optionsBuilder = new DbContextOptionsBuilder<ApplicationDbContext>();
        optionsBuilder.UseNpgsql(connectionString);

        var enqueuer = new NoOpDomainEventEnqueuer();
        var userContext = new UserContext();

        return new ApplicationDbContext(optionsBuilder.Options, enqueuer, userContext);
    }

    private static string FindApiProjectDirectory()
    {
        var start = new DirectoryInfo(Directory.GetCurrentDirectory());
        for (var dir = start; dir != null; dir = dir.Parent)
        {
            var candidate = Path.Combine(dir.FullName, "SkillOS.Api");
            if (Directory.Exists(candidate) && File.Exists(Path.Combine(candidate, "SkillOS.Api.csproj")))
                return candidate;
        }

        throw new InvalidOperationException(
            "Could not locate SkillOS.Api project folder (needed to load appsettings for migrations). " +
            "Run `dotnet ef` from the solution repository root, or set ConnectionStrings__DefaultConnection.");
    }

    private sealed class NoOpDomainEventEnqueuer : IDomainEventEnqueuer
    {
        public Task EnqueueAsync(IReadOnlyList<IDomainEvent> events, CancellationToken cancellationToken = default)
            => Task.CompletedTask;
    }
}
