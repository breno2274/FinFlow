using System.Net;
using Finflow.Api.Security;

namespace Finflow.Api.Tests;

public class EdgeGuardTests(ServerFixture server)
{
    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("chute")]
    public async Task Sem_o_segredo_da_borda_nada_responde(string? secret)
    {
        var client = await server.SignUpAsync();
        client.Headers.Remove(EdgeGuard.SecretHeader);
        if (secret is not null)
        {
            client.Headers[EdgeGuard.SecretHeader] = secret;
        }

        await ApiClient.FailsAsync(await client.GetAsync("/api/data"), HttpStatusCode.Forbidden, "refused");
        await ApiClient.FailsAsync(await client.LoginAsync(), HttpStatusCode.Forbidden, "refused");
    }

    [Theory]
    [InlineData("Origin", "https://site-malicioso.com")]
    [InlineData("Origin", "https://site.teste.malicioso.com")]
    [InlineData("Origin", "null")]
    [InlineData("Origin", null)]
    [InlineData("X-Finflow", null)]
    public async Task Outro_site_nao_altera_nada_em_nome_da_pessoa(string header, string? value)
    {
        var client = await server.SignUpAsync();
        var body = ApiClient.TransactionBody(await client.CategoryIdAsync());
        client.Headers.Remove(header);
        if (value is not null)
        {
            client.Headers[header] = value;
        }

        await ApiClient.FailsAsync(await client.PostAsync("/api/transactions", body), HttpStatusCode.Forbidden, "refused");
        Assert.Empty((await client.DataAsync())["transactions"]!.AsArray());
    }

    [Fact]
    public async Task Saude_responde_sem_segredo_e_sem_revelar_nada()
    {
        var client = server.CreateClient();
        client.Headers.Clear();

        var response = await client.GetAsync("/health");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("ok", await response.Content.ReadAsStringAsync(TestContext.Current.CancellationToken));
        Assert.False(response.Headers.Contains("Server"));
    }

    [Fact]
    public async Task Respostas_nao_ficam_guardadas_no_navegador_nem_na_borda()
    {
        var response = await (await server.SignUpAsync()).GetAsync("/api/data");

        Assert.Equal("no-store", response.Headers.GetValues("Cache-Control").Single());
        Assert.Equal("nosniff", response.Headers.GetValues("X-Content-Type-Options").Single());
    }
}
