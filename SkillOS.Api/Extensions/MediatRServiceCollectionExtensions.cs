using MediatR;
using SkillOS.Api.Behaviors;
using Microsoft.Extensions.DependencyInjection;
using System.Reflection;

namespace SkillOS.Api.Extensions;

public static class MediatRServiceCollectionExtensions
{
    public static IServiceCollection AddMediatRWithBehaviors(
        this IServiceCollection services,
        params Assembly[] assemblies)
    {
        if (assemblies.Length == 0)
        {
            assemblies = new[] { Assembly.GetCallingAssembly() };
        }

        services.AddMediatR(cfg =>
        {
            cfg.RegisterServicesFromAssemblies(assemblies);
        });

        services.AddScoped(typeof(IPipelineBehavior<,>), typeof(LoggingBehavior<,>));

        return services;
    }
}
