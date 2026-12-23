using System.Diagnostics;
using Microsoft.AspNetCore.Diagnostics;

namespace Finflow.Api.Security;

/// <summary>Uma linha por pedido, sem endereco de quem pediu, sem corpo e sem identificadores.</summary>
internal sealed partial class RequestLog(RequestDelegate next, ILogger<RequestLog> logger)
{
    public async Task InvokeAsync(HttpContext context)
    {
        var start = Stopwatch.GetTimestamp();
        try
        {
            await next(context);
        }
        finally
        {
            if (context.Request.Path != EdgeGuard.HealthPath)
            {
                // Quando ha erro, o ASP.NET guarda a rota original a parte
                var endpoint = context.Features.Get<IExceptionHandlerFeature>()?.Endpoint ?? context.GetEndpoint();
                var route = (endpoint as RouteEndpoint)?.RoutePattern.RawText ?? "(sem rota)";
                var elapsed = (long)Stopwatch.GetElapsedTime(start).TotalMilliseconds;
                LogRequest(context.Request.Method, route, context.Response.StatusCode, elapsed);
            }
        }
    }

    [LoggerMessage(Level = LogLevel.Information, Message = "{Method} {Route} {Status} {Elapsed}ms")]
    private partial void LogRequest(string method, string route, int status, long elapsed);
}
