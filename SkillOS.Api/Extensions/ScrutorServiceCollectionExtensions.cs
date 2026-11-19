using Castle.DynamicProxy;
using SkillOS.Api.Interceptors;
using System.Reflection;
using SkillOS.Persistance.Interfaces;
using SkillOS.Domain.Common;
using SkillOS.Services.Configuration;

namespace SkillOS.Api.Extensions;

public static class ScrutorServiceCollectionExtensions
{
    private static readonly ProxyGenerator _proxyGenerator = new();

    /// <summary>
    /// Registers all repositories from SkillOS.Persistance assembly using Scrutor with automatic interface matching and logging proxy
    /// </summary>
    public static IServiceCollection AddRepositoriesWithScrutorAndLoggingProxy(this IServiceCollection services)
    {
        // Get all service types from SkillOS.Persistance assembly
        var repositoryTypes = Assembly.GetAssembly(typeof(IUserRepository))!
            .GetTypes()
            .Where(type => type.IsClass && !type.IsAbstract)
            .Where(type => type.Namespace != null && type.Namespace.Contains("Implementations"))
            .ToList();

        foreach (var repositoryType in repositoryTypes)
        {
            var interfaces = repositoryType.GetInterfaces()
                .Where(i => i.Namespace != null && i.Namespace.Contains("Interfaces"))
                .ToList();

            foreach (var interfaceType in interfaces)
            {
                // Register with logging proxy
                services.AddScoped(interfaceType, serviceProvider =>
                {
                    var implementation = ActivatorUtilities.CreateInstance(serviceProvider, repositoryType);
                    var logger = serviceProvider.GetRequiredService<ILogger<LoggingInterceptor>>();
                    var interceptor = new LoggingInterceptor(logger);

                    return _proxyGenerator.CreateInterfaceProxyWithTarget(interfaceType, implementation, interceptor);
                });
            }
        }
        return services;
    }

    /// <summary>
    /// Registers all services from SkillOS.Services assembly using Scrutor with logging proxy
    /// </summary>
    public static IServiceCollection AddServicesWithScrutorAndLoggingProxy(this IServiceCollection services)
    {
        // Get all service types from SkillOS.Services assembly
        var serviceTypes = typeof(AppConfiguration).Assembly
            .GetTypes()
            .Where(type => type.IsClass && !type.IsAbstract)
            .Where(type => type.Namespace != null && type.Namespace.Contains("Implementations"))
            .ToList();

        foreach (var serviceType in serviceTypes)
        {
            var interfaces = serviceType.GetInterfaces()
                .Where(i => i.Namespace != null && i.Namespace.Contains("Interfaces"))
                .ToList();

            foreach (var interfaceType in interfaces)
            {
                // Register with logging proxy
                services.AddScoped(interfaceType, serviceProvider =>
                {
                    var implementation = ActivatorUtilities.CreateInstance(serviceProvider, serviceType);
                    var logger = serviceProvider.GetRequiredService<ILogger<LoggingInterceptor>>();
                    var interceptor = new LoggingInterceptor(logger);

                    return _proxyGenerator.CreateInterfaceProxyWithTarget(interfaceType, implementation, interceptor);
                });
            }
        }

        return services;
    }

    /// <summary>
    /// Registers the request-scoped user context and the HTTP context accessor it is filled from
    /// </summary>
    public static IServiceCollection AddUtilityServices(this IServiceCollection services)
    {
        services.AddHttpContextAccessor();
        services.AddScoped<UserContext>();
        return services;
    }
}
