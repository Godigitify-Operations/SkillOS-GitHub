using SkillOS.Background.Executor.Interface;
using SkillOS.Domain;
using Microsoft.Extensions.DependencyInjection;

namespace SkillOS.Background.Executor
{
    public static class ExecutorConfigurationExtension
    {
        /// <summary>
        /// Registers all background job executors. Call from API (or host) so Manager can resolve
        /// IExecutor by job name.
        /// </summary>
        public static IServiceCollection AddExecutorRegistrations(this IServiceCollection services)
        {
            services.AddKeyedScoped<IExecutor, DomainEventDispatcherExecutor>(JobConstants.DomainEventDispatcherJob);
            return services;
        }
    }
}
