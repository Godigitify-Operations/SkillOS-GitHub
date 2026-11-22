using SkillOS.Background.Executor.Interface;
using SkillOS.Domain;
using Microsoft.Extensions.DependencyInjection;

namespace SkillOS.Background.Executor
{
    public static class ExecutorConfigurationExtension
    {
        public static IServiceCollection AddExecutorRegistrations(this IServiceCollection services)
        {
            services.AddKeyedScoped<IExecutor, DomainEventDispatcherExecutor>(JobConstants.DomainEventDispatcherJob);
            return services;
        }
    }
}
