using System.Net;
using Finflow.Api.Security;

namespace Finflow.Api.Tests;

public class SessionTests(ServerFixture server)
{
    [Fact]
    public async Task Cookie_fica_fora_do_alcance_de_scripts_e_de_outros_sites()
    {
        var client = server.CreateClient();
        var response = await client.PostAsync(
            "/api/account/register",
            new { name = "Ana", email = client.Email, password = client.Password, theme = "light" });

        var cookie = Assert.Single(response.Headers.GetValues("Set-Cookie")).ToLowerInvariant();
        Assert.StartsWith("__host-finflow=", cookie, StringComparison.Ordinal);
        Assert.Contains("; secure", cookie, StringComparison.Ordinal);
        Assert.Contains("; httponly", cookie, StringComparison.Ordinal);
        Assert.Contains("; samesite=strict", cookie, StringComparison.Ordinal);
        Assert.Contains("; path=/", cookie, StringComparison.Ordinal);

        // Guardado no aparelho por 400 dias, para a pessoa nao entrar de novo a cada visita
        Assert.Contains("; max-age=34560000", cookie, StringComparison.Ordinal);
        Assert.DoesNotContain("domain=", cookie, StringComparison.Ordinal);
    }

    [Fact]
    public async Task Sair_invalida_o_cookie_no_servidor()
    {
        var client = server.CreateClient();
        var token = await RegisterAndReadTokenAsync(client);
        Assert.Equal(HttpStatusCode.NoContent, (await client.PostAsync("/api/account/logout")).StatusCode);

        // Quem tiver copiado o cookie antes tambem perde o acesso
        var thief = server.CreateClient();
        thief.Headers["Cookie"] = $"{SessionToken.CookieName}={token}";
        await ApiClient.FailsAsync(await thief.GetAsync("/api/data"), HttpStatusCode.Unauthorized, "signed_out");
    }

    [Fact]
    public async Task Sair_de_todos_os_aparelhos_encerra_as_outras_sessoes()
    {
        var client = await server.SignUpAsync();
        var other = server.CreateClient();
        await ApiClient.OkAsync(await other.LoginAsync(client.Email, client.Password));

        await client.PostAsync("/api/account/logout-all");

        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/data")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await other.GetAsync("/api/data")).StatusCode);
    }

    [Fact]
    public async Task Voltar_meses_depois_nao_pede_a_senha()
    {
        var client = await server.SignUpAsync();
        var category = Guid.Parse(await client.CategoryIdAsync());
        await server.QueryAsync<object>(
            "UPDATE sessions SET last_seen_at = now() - interval '179 days' WHERE user_id = (SELECT user_id FROM categories WHERE id = $1)",
            category);

        // Entrar em qualquer conta dispara a faxina de sessoes vencidas, que nao pode levar esta junto
        var other = await server.SignUpAsync();
        await ApiClient.OkAsync(await other.LoginAsync());
        await client.DataAsync();
    }

    [Theory]
    [InlineData("last_seen_at = now() - interval '180 days 1 minute'")]
    [InlineData("expires_at = now() - interval '1 minute'")]
    public async Task Sessao_vencida_nao_vale(string change)
    {
        var client = await server.SignUpAsync();
        var category = Guid.Parse(await client.CategoryIdAsync());
        await server.QueryAsync<object>(
            $"UPDATE sessions SET {change} WHERE user_id = (SELECT user_id FROM categories WHERE id = $1)",
            category);

        await ApiClient.FailsAsync(await client.GetAsync("/api/data"), HttpStatusCode.Unauthorized, "signed_out");
    }

    [Theory]
    [InlineData("")]
    [InlineData("abc")]
    [InlineData("' OR 1=1 --")]
    [InlineData("AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA")]
    public async Task Cookie_inventado_nao_entra(string token)
    {
        var client = server.CreateClient();
        client.Headers["Cookie"] = $"{SessionToken.CookieName}={token}";

        await ApiClient.FailsAsync(await client.GetAsync("/api/data"), HttpStatusCode.Unauthorized, "signed_out");
    }

    [Fact]
    public async Task Cada_conta_mantem_no_maximo_dez_sessoes()
    {
        var client = await server.SignUpAsync();
        var category = Guid.Parse(await client.CategoryIdAsync());

        // Um endereco por aparelho, para o limite de tentativas nao interferir
        for (var device = 0; device < 12; device++)
        {
            await ApiClient.OkAsync(await server.CreateClient().LoginAsync(client.Email, client.Password));
        }

        Assert.Equal(10L, await server.QueryAsync<long>(
            "SELECT count(*) FROM sessions WHERE user_id = (SELECT user_id FROM categories WHERE id = $1)",
            category));
    }

    private static async Task<string> RegisterAndReadTokenAsync(ApiClient client)
    {
        var response = await client.PostAsync(
            "/api/account/register",
            new { name = "Ana", email = client.Email, password = client.Password, theme = "light" });
        return response.Headers.GetValues("Set-Cookie").Single().Split(';')[0].Split('=', 2)[1];
    }
}
