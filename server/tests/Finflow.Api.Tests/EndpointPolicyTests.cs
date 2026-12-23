using System.Net;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;

namespace Finflow.Api.Tests;

public class EndpointPolicyTests(ServerFixture server)
{
    /// <summary>Tornar outra rota publica precisa ser uma decisao consciente, registrada aqui.</summary>
    private static readonly string[] PublicRoutes =
        ["/api/account/login", "/api/account/recover", "/api/account/register", "/api/status", "/health"];

    [Fact]
    public void So_as_rotas_combinadas_sao_publicas() =>
        Assert.Equal(PublicRoutes, Routes()
            .Where(route => route.Metadata.GetMetadata<IAllowAnonymous>() is not null)
            .Select(route => route.RoutePattern.RawText)
            .Order());

    [Fact]
    public async Task Sem_sessao_toda_rota_privada_responde_401()
    {
        var visitor = server.CreateClient();
        var tested = 0;
        foreach (var route in Routes().Where(route => !PublicRoutes.Contains(route.RoutePattern.RawText)))
        {
            var path = route.RoutePattern.RawText!.Replace("{id:guid}", Guid.NewGuid().ToString(), StringComparison.Ordinal);
            var method = route.Metadata.GetRequiredMetadata<HttpMethodMetadata>().HttpMethods.Single();
            await ApiClient.FailsAsync(
                await visitor.SendAsync(new HttpMethod(method), path, method == "GET" ? null : new { }),
                HttpStatusCode.Unauthorized,
                "signed_out");
            tested++;
        }

        Assert.True(tested >= 20, $"So {tested} rotas foram conferidas.");
    }

    private IEnumerable<RouteEndpoint> Routes() =>
        server.Factory.Services.GetRequiredService<EndpointDataSource>().Endpoints.OfType<RouteEndpoint>();
}
