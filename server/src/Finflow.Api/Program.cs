using System.Text.Json.Serialization;
using Finflow.Api;
using Finflow.Api.Endpoints;
using Finflow.Api.Security;
using Finflow.Data;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;

var builder = WebApplication.CreateBuilder(args);
var settings = ServerSettings.Load(builder.Configuration);

builder.WebHost.ConfigureKestrel(server =>
{
    server.AddServerHeader = false;
    server.Limits.MaxRequestBodySize = 16 * 1024;
    server.Limits.MaxRequestHeadersTotalSize = 16 * 1024;
    server.Limits.MaxConcurrentConnections = 200;
});

// JSON estrito: campo desconhecido, repetido ou faltando e erro, em vez de ser ignorado
builder.Services.ConfigureHttpJsonOptions(json =>
{
    json.SerializerOptions.UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow;
    json.SerializerOptions.AllowDuplicateProperties = false;
    json.SerializerOptions.PropertyNameCaseInsensitive = false;
    json.SerializerOptions.RespectNullableAnnotations = true;
    json.SerializerOptions.RespectRequiredConstructorParameters = true;
    json.SerializerOptions.NumberHandling = JsonNumberHandling.Strict;
    json.SerializerOptions.MaxDepth = 8;
    json.SerializerOptions.Converters.Add(new JsonStringEnumConverter(namingPolicy: null, allowIntegerValues: false));
});
builder.Services.Configure<RouteHandlerOptions>(options => options.ThrowOnBadRequest = true);

builder.Services.AddSingleton(settings);
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddSingleton<PasswordHasher>();
builder.Services.AddSingleton<LoginThrottle>();
builder.Services.AddFinflowData(settings.ConnectionString, settings.Cipher, settings.EmailIndex);
builder.Services.AddFinflowRateLimits();
builder.Services.AddHttpClient<IBreachedPasswords, BreachedPasswords>(http =>
{
    http.BaseAddress = new Uri("https://api.pwnedpasswords.com/range/");
    http.DefaultRequestHeaders.Add("Add-Padding", "true");
    http.Timeout = TimeSpan.FromSeconds(5);
});

builder.Services
    .AddAuthentication(SessionAuthentication.SchemeName)
    .AddScheme<AuthenticationSchemeOptions, SessionAuthentication>(SessionAuthentication.SchemeName, null);

// Negar por padrao: rota sem declaracao nenhuma tambem exige sessao
builder.Services.AddAuthorizationBuilder()
    .SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build());

builder.Services.AddExceptionHandler<ErrorHandler>();
builder.Services.AddProblemDetails(options => options.CustomizeProblemDetails = context =>
{
    var (code, message) = ErrorHandler.ForStatus(context.HttpContext.Response.StatusCode);
    context.ProblemDetails.Title = message;
    context.ProblemDetails.Type = null;
    context.ProblemDetails.Extensions.Clear();
    context.ProblemDetails.Extensions["code"] = code;
});

var app = builder.Build();

app.UseMiddleware<RequestLog>();
app.Use((context, next) =>
{
    context.Response.OnStarting(() =>
    {
        var headers = context.Response.Headers;
        headers.CacheControl = "no-store";
        headers.XContentTypeOptions = "nosniff";
        headers.ContentSecurityPolicy = "default-src 'none'; frame-ancestors 'none'";
        return Task.CompletedTask;
    });
    return next(context);
});
app.UseExceptionHandler();
app.UseStatusCodePages();
app.UseMiddleware<EdgeGuard>();
app.UseRouting();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

// Nao toca no banco: e chamado a cada 10 minutos e o banco gratuito precisa poder descansar
app.MapGet(EdgeGuard.HealthPath, () => "ok").AllowAnonymous();

var api = app.MapGroup("/api");
api.MapGet("/status", () => TypedResults.NoContent()).AllowAnonymous();
api.MapAccount();
api.MapData();
api.MapCategories();
api.MapTransactions();
api.MapBudgets();
api.MapGoals();

await app.RunAsync();

/// <summary>Visivel para os testes ligarem o servidor inteiro.</summary>
public partial class Program;
