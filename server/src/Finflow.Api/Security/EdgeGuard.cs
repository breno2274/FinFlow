using System.Security.Cryptography;
using System.Text;

namespace Finflow.Api.Security;

/// <summary>
/// Primeira barreira: so aceita pedidos que passaram pelo Cloudflare e, em qualquer alteracao,
/// exige que tenham saido do proprio site.
/// </summary>
internal sealed class EdgeGuard(RequestDelegate next, ServerSettings settings)
{
    public const string SecretHeader = "X-Edge-Secret";
    public const string ClientHeader = "X-Finflow";

    private readonly byte[] _expected = SHA256.HashData(settings.EdgeSecret);

    public Task InvokeAsync(HttpContext context)
    {
        if (context.Request.Path == HealthPath)
        {
            return next(context);
        }

        if (!CameThroughEdge(context.Request) || !CameFromSite(context.Request))
        {
            context.Response.StatusCode = StatusCodes.Status403Forbidden;
            return Task.CompletedTask;
        }

        return next(context);
    }

    public const string HealthPath = "/health";

    // Comparar os resumos em tempo constante nao revela nem o tamanho do segredo
    private bool CameThroughEdge(HttpRequest request)
    {
        var received = SHA256.HashData(Encoding.UTF8.GetBytes(request.Headers[SecretHeader].ToString()));
        return CryptographicOperations.FixedTimeEquals(received, _expected);
    }

    private bool CameFromSite(HttpRequest request) =>
        HttpMethods.IsGet(request.Method)
        || (request.Headers.Origin == settings.SiteOrigin && request.Headers[ClientHeader] == "1");
}
