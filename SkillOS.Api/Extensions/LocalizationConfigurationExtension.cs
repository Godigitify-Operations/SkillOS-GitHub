using Microsoft.AspNetCore.Localization;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Localization;
using System.Globalization;
using System.Reflection;

namespace SkillOS.Api.Extensions;

public static class LocalizationConfigurationExtension
{
    public static IServiceCollection ConfigureLocalization(this IServiceCollection services)
    {
        // Add localization services
        services.AddLocalization(options =>
        {
            options.ResourcesPath = "Resources";
        });

        services.Configure<RequestLocalizationOptions>(options =>
        {
            var supportedCultures = new[]
            {
                new CultureInfo("en"), // Default English
                new CultureInfo("hi") // Hindi
            };

            options.DefaultRequestCulture = new RequestCulture("en"); // English as default
            options.SupportedCultures = supportedCultures;
            options.SupportedUICultures = supportedCultures;

            // Get culture from Accept-Language header
            options.RequestCultureProviders.Insert(0, new AcceptLanguageHeaderRequestCultureProvider());
        });

        // Register IStringLocalizer for ErrorMessages resource
        services.AddScoped(provider =>
        {
            var factory = provider.GetRequiredService<IStringLocalizerFactory>();
            return factory.Create("ErrorMessages", Assembly.GetExecutingAssembly().GetName().Name!);
        });

        return services;
    }
}
