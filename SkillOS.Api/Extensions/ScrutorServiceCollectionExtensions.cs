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

    public static IServiceCollection AddServicesWithScrutor(this IServiceCollection services)
    {
        services.Scan(scan => scan
            .FromAssemblyOf<ITestService>()
            .AddClasses(classes => classes
                .Where(type => type.IsClass && !type.IsAbstract)
                .Where(type => type.Namespace != null && type.Namespace.Contains("Implementations")))
            .UsingRegistrationStrategy(RegistrationStrategy.Skip)
            .AsImplementedInterfaces()
            .WithScopedLifetime());

        return services;
    }

    public static IServiceCollection AddRepositoriesWithScrutorAndLoggingProxy(this IServiceCollection services)
    {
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

    public static IServiceCollection AddServicesWithScrutorAndLoggingProxy(this IServiceCollection services)
    {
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

    public static IServiceCollection AddUtilityServices(this IServiceCollection services)
    {
        services.AddScoped<SkillOS.Api.Features.LearnerCourses.LearnerCourseAccessService>();
        services.AddScoped<SkillOS.Api.Features.SkillPassports.Shared.SkillGraphCourseCompletionService>();
        services.AddScoped<SkillOS.Api.Features.InstituteSubmissions.Sources.Contest.IContestSubmissionReviewSource,
            SkillOS.Api.Features.InstituteSubmissions.Sources.Contest.ContestSubmissionReviewSource>();
        services.AddHttpContextAccessor();
        services.AddScoped<UserContext>();
        services.AddScoped<SkillOS.Api.Utilities.UserContextService>();
        services.AddScoped<SkillOS.Api.Shared.IInstructorBatchScope, SkillOS.Api.Shared.InstructorBatchScope>();
        services.AddScoped<SkillOS.Api.Features.Cohorts.Shared.ICohortTenantScope, SkillOS.Api.Features.Cohorts.Shared.CohortTenantScope>();
        return services;
    }
}
