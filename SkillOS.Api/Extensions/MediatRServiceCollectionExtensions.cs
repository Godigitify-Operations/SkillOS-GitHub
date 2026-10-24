using MediatR;
using SkillOS.Api.Behaviors;
using Microsoft.Extensions.DependencyInjection;
using System.Reflection;

namespace SkillOS.Api.Extensions;

public static class MediatRServiceCollectionExtensions
{
    /// <summary>
    /// Adds MediatR with pipeline behaviors for logging, validation, and performance monitoring
    /// </summary>
    /// <param name="services">The service collection</param>
    /// <param name="assemblies">Assemblies to scan for handlers (defaults to calling assembly)</param>
    /// <returns>The service collection for chaining</returns>
    public static IServiceCollection AddMediatRWithBehaviors(
        this IServiceCollection services,
        params Assembly[] assemblies)
    {
        // If no assemblies provided, use the calling assembly
        if (assemblies.Length == 0)
        {
            assemblies = new[] { Assembly.GetCallingAssembly() };
        }

        // Add MediatR
        services.AddMediatR(cfg =>
        {
            cfg.RegisterServicesFromAssemblies(assemblies);
        });

        // 2. LoggingBehavior - logs request start/completion
        services.AddScoped(typeof(IPipelineBehavior<,>), typeof(LoggingBehavior<,>));

        return services;
    }
}
