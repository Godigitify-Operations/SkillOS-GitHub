using System.Reflection;
using FastEndpoints;
using FastEndpoints.Swagger;
using SkillOS.Api.Attributes;
using SkillOS.Api.PreProcessors;
using SkillOS.Api.Serialization;
using SkillOS.Api.Shared.Response;

namespace SkillOS.Api.Extensions;

public static class FastEndpointsExtensions
{
    public static IServiceCollection AddSkillOSFastEndpoints(this IServiceCollection services)
    {
        services.AddFastEndpoints(o =>
        {
            o.IncludeAbstractValidators = true;
            o.Assemblies = new[] { Assembly.GetExecutingAssembly() };
        });
        services.SwaggerDocument(o => o.AutoTagPathSegmentIndex = 0);
        return services;
    }

    public static WebApplication UseSkillOSFastEndpoints(this WebApplication app)
    {
        app.UseFastEndpoints(c =>
        {
            // DateTimes are UTC in and 'Z'-suffixed out.
            c.Serializer.Options.Converters.Add(new UtcDateTimeJsonConverter());
            c.Serializer.Options.Converters.Add(new UtcNullableDateTimeJsonConverter());

            // Validation failures short-circuit before ResponseHandler; normalize them to the one error envelope.
            c.Errors.ResponseBuilder = (failures, _, statusCode) =>
                ValidationErrorResponseBuilder.Build(failures, statusCode);

            c.Versioning.Prefix = "v";
            c.Versioning.DefaultVersion = 0;
            c.Versioning.PrependToRoute = false;
            c.Endpoints.ShortNames = true;
            c.Endpoints.Configurator = ConfigureEndpoint;
        });
        return app;
    }

    private static void ConfigureEndpoint(EndpointDefinition ep)
    {
        var hasSkillOSAccess = ep.EndpointAttributes?.Any(a => a is SkillOSAccessAttribute) == true;
        if (!hasSkillOSAccess)
        {
            ep.AllowAnonymous();
        }

        // The preprocessor's 401/403 short-circuits aren't in any Results<> union, so declare them for Swagger here.
        var isProtected = hasSkillOSAccess
            || ep.EndpointAttributes?.Any(a => a is SkillOSAuthenticatedAttribute) == true;
        if (isProtected)
        {
            ep.Description(b => b
                .Produces<ApiErrorResponse>(StatusCodes.Status401Unauthorized, "application/json")
                .Produces<ApiErrorResponse>(StatusCodes.Status403Forbidden, "application/json"));
        }

        ep.PreProcessor<AuthenticationPreprocessor>(Order.Before);
    }
}
