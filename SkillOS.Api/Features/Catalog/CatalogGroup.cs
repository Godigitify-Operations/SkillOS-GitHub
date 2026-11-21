using FastEndpoints;

namespace SkillOS.Api.Features.Catalog;

/// <summary>
/// Route prefix and Swagger tag for every endpoint in Features/Catalog. Endpoints declare
/// <c>Group&lt;CatalogGroup&gt;()</c> and a route relative to <c>/api/catalog</c>.
/// </summary>
public sealed class CatalogGroup : Group
{
    public CatalogGroup()
    {
        Configure("api/catalog", ep => ep.Description(x => x.WithTags("Catalog")));
    }
}
