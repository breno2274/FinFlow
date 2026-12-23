using System.Globalization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;

namespace Finflow.Api.Security;

/// <summary>Limites de ritmo por endereco. Ficam na memoria porque existe uma unica instancia da API.</summary>
internal static class RateLimits
{
    public const string Credentials = "credentials";
    public const string Registration = "registration";
    public const string Import = "import";

    public static IServiceCollection AddFinflowRateLimits(this IServiceCollection services) =>
        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.OnRejected = (context, _) =>
            {
                if (context.Lease.TryGetMetadata(MetadataName.RetryAfter, out var wait))
                {
                    context.HttpContext.Response.Headers.RetryAfter =
                        ((int)Math.Ceiling(wait.TotalSeconds)).ToString(CultureInfo.InvariantCulture);
                }

                return ValueTask.CompletedTask;
            };

            options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(context =>
                context.Request.Path == EdgeGuard.HealthPath
                    ? RateLimitPartition.GetNoLimiter("health")
                    : PerAddress(context, permits: 240, TimeSpan.FromMinutes(1)));

            options.AddPolicy(Credentials, context => PerAddress(context, permits: 20, TimeSpan.FromMinutes(5)));
            options.AddPolicy(Registration, context => PerAddress(context, permits: 10, TimeSpan.FromHours(1)));
            options.AddPolicy(Import, context => PerAddress(context, permits: 10, TimeSpan.FromMinutes(10)));
        });

    private static RateLimitPartition<string> PerAddress(HttpContext context, int permits, TimeSpan window) =>
        RateLimitPartition.GetFixedWindowLimiter(ClientAddress.PartitionKey(context), _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = permits,
            Window = window,
            QueueLimit = 0
        });
}
