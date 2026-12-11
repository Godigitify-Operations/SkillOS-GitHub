using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

namespace SkillOS.Services.JudgeBox;

public static class JudgeBoxServiceCollectionExtensions
{
    public static IServiceCollection AddJudgeBoxClient(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        services.Configure<JudgeBoxOptions>(configuration.GetSection(JudgeBoxOptions.SectionName));
        services.AddHttpClient<IJudgeBoxClient, JudgeBoxClient>((sp, client) =>
        {
            var options = sp.GetRequiredService<IOptions<JudgeBoxOptions>>().Value;
            if (!string.IsNullOrWhiteSpace(options.BaseUrl))
            {
                client.BaseAddress = new Uri(options.BaseUrl.TrimEnd('/') + "/");
            }

            client.Timeout = options.ResolveHttpTimeout();
        });

        return services;
    }
}
