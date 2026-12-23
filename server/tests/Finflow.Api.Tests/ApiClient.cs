using System.Net;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text.Json;
using System.Text.Json.Nodes;
using Finflow.Api.Security;
using Microsoft.AspNetCore.Mvc.Testing;

namespace Finflow.Api.Tests;

/// <summary>Navegador de teste: guarda cookies e envia o que a borda do Cloudflare enviaria.</summary>
internal sealed class ApiClient
{
    private readonly HttpClient _http;

    public ApiClient(ServerFactory factory)
    {
        _http = factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            BaseAddress = new Uri("https://localhost"),
            AllowAutoRedirect = false
        });
        Headers = new Dictionary<string, string>
        {
            [EdgeGuard.SecretHeader] = ServerFixture.EdgeSecret,
            [EdgeGuard.ClientHeader] = "1",
            [ClientAddress.Header] = new IPAddress(RandomNumberGenerator.GetBytes(4)).ToString(),
            ["Origin"] = ServerFixture.SiteOrigin
        };
    }

    public Dictionary<string, string> Headers { get; }

    public string Name { get; } = $"Pessoa {Guid.NewGuid():N}"[..20];

    public string Email { get; } = $"p{Guid.NewGuid():N}@exemplo.com";

    public string Password { get; } = $"frase longa {RandomNumberGenerator.GetHexString(8)}";

    /// <summary>Codigo recebido no cadastro, que a pessoa guardaria fora do Finflow.</summary>
    public string RecoveryCode { get; private set; } = "";

    public async Task<JsonNode> RegisterAsync()
    {
        var answer = await OkAsync(await PostAsync("/api/account/register", new { name = Name, email = Email, password = Password, theme = "light" }));
        RecoveryCode = (string)answer["recoveryCode"]!;
        return answer["data"]!;
    }

    public Task<HttpResponseMessage> RecoverAsync(string email, string code, string newPassword) =>
        PostAsync("/api/account/recover", new { email, code, newPassword });

    public Task<HttpResponseMessage> LoginAsync(string? email = null, string? password = null) =>
        PostAsync("/api/account/login", new { email = email ?? Email, password = password ?? Password });

    public async Task<JsonNode> DataAsync() => await OkAsync(await GetAsync("/api/data"));

    public async Task<string> CategoryIdAsync(string type = "despesa") =>
        (await DataAsync())["categories"]!.AsArray().First(row => (string?)row!["type"] == type)!["id"]!.GetValue<string>();

    public async Task<JsonNode> AddTransactionAsync(string description = "Mercado", string? categoryId = null) =>
        await OkAsync(await PostAsync("/api/transactions", TransactionBody(categoryId ?? await CategoryIdAsync(), description)));

    public static object TransactionBody(string categoryId, string description = "Mercado", long amountCents = 1_990) =>
        new { description, amountCents, type = "despesa", categoryId, date = "2026-12-23" };

    public Task<HttpResponseMessage> GetAsync(string path) => SendAsync(HttpMethod.Get, path);

    public Task<HttpResponseMessage> PostAsync(string path, object? body = null) => SendAsync(HttpMethod.Post, path, body);

    public Task<HttpResponseMessage> PutAsync(string path, object body) => SendAsync(HttpMethod.Put, path, body);

    public Task<HttpResponseMessage> DeleteAsync(string path) => SendAsync(HttpMethod.Delete, path);

    public Task<HttpResponseMessage> SendAsync(HttpMethod method, string path, object? body = null) =>
        SendContentAsync(method, path, body is null ? null : JsonContent.Create(body));

    public Task<HttpResponseMessage> SendRawAsync(HttpMethod method, string path, string json) =>
        SendContentAsync(method, path, new StringContent(json, System.Text.Encoding.UTF8, "application/json"));

    public static async Task<JsonNode> OkAsync(HttpResponseMessage response)
    {
        var text = await response.Content.ReadAsStringAsync();
        Assert.True(response.StatusCode == HttpStatusCode.OK, $"{(int)response.StatusCode}: {text}");
        return JsonNode.Parse(text)!;
    }

    /// <summary>Confere o status e o codigo do erro e devolve o texto inteiro da resposta.</summary>
    public static async Task<string> FailsAsync(HttpResponseMessage response, HttpStatusCode status, string code)
    {
        var text = await response.Content.ReadAsStringAsync();
        Assert.True(response.StatusCode == status, $"Esperava {(int)status}, veio {(int)response.StatusCode}: {text}");
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        Assert.Equal(code, JsonDocument.Parse(text).RootElement.GetProperty("code").GetString());
        return text;
    }

    private async Task<HttpResponseMessage> SendContentAsync(HttpMethod method, string path, HttpContent? content)
    {
        using var request = new HttpRequestMessage(method, path) { Content = content };
        foreach (var (name, value) in Headers)
        {
            request.Headers.TryAddWithoutValidation(name, value);
        }

        return await _http.SendAsync(request, TestContext.Current.CancellationToken);
    }
}
