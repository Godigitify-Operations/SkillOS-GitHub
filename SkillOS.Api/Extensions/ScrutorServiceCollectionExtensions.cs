using Castle.DynamicProxy;
using SkillOS.Api.Interceptors;
using SkillOS.Services.Interfaces;
using Scrutor;
using System.Reflection;
using SkillOS.Persistance.Interfaces;
using SkillOS.Domain.Common;

namespace SkillOS.Api.Extensions;

public static class ScrutorServiceCollectionExtensions
{
    private static readonly ProxyGenerator _proxyGenerator = new();

    /// <summary>
    /// Registers all services from SkillOS.Services assembly using Scrutor with automatic interface matching
    /// </summary>
    public static IServiceCollection AddServicesWithScrutor(this IServiceCollection services)
    {
        // Register all services from SkillOS.Services assembly
        services.Scan(scan => scan
            .FromAssemblyOf<ITestService>() // Scan from SkillOS.Services assembly
            .AddClasses(classes => classes
                .Where(type => type.IsClass && !type.IsAbstract)
                .Where(type => type.Namespace != null && type.Namespace.Contains("Implementations")))
            .UsingRegistrationStrategy(RegistrationStrategy.Skip)
            .AsImplementedInterfaces()
            .WithScopedLifetime());

        return services;
    }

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
        var serviceTypes = Assembly.GetAssembly(typeof(ITestService))!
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
    /// Registers services with Scrutor using custom naming conventions
    /// </summary>
    public static IServiceCollection AddServicesWithScrutorConventions(this IServiceCollection services)
    {
        services.Scan(scan => scan
            .FromAssemblyOf<ITestService>()
            .AddClasses(classes => classes
                .Where(type => type.IsClass && !type.IsAbstract)
                .Where(type => type.Namespace != null && type.Namespace.Contains("Implementations")))
            .UsingRegistrationStrategy(RegistrationStrategy.Skip)
            .AsMatchingInterface()
            .WithScopedLifetime());

        return services;
    }

    /// <summary>
    /// Registers user connect service with Scrutor
    /// </summary>
    public static IServiceCollection AddUtilityServices(this IServiceCollection services)
    {
        services.AddHttpContextAccessor();
        services.AddScoped<UserContext>();
        services.AddScoped<SkillOS.Api.Utilities.UserContextService>();
        return services;
    }
}
