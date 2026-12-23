using System.Net;
using System.Net.Http.Json;
using Finflow.Api.Security;
using Microsoft.AspNetCore.Hosting.Server;
using Microsoft.AspNetCore.Hosting.Server.Features;
using Microsoft.Extensions.DependencyInjection;

namespace Finflow.Api.Tests;

public class InputTests(ServerFixture server)
{
    [Theory]
    [InlineData("""{"description":"A","amountCents":1,"type":"despesa","categoryId":"$","date":"2026-12-23","userId":"00000000-0000-0000-0000-000000000000"}""")]
    [InlineData("""{"description":"A","amountCents":1,"amountCents":2,"type":"despesa","categoryId":"$","date":"2026-12-23"}""")]
    [InlineData("""{"description":"A","amountCents":1.5,"type":"despesa","categoryId":"$","date":"2026-12-23"}""")]
    [InlineData("""{"description":"A","amountCents":"1","type":"despesa","categoryId":"$","date":"2026-12-23"}""")]
    [InlineData("""{"description":"A","amountCents":99999999999999999999,"type":"despesa","categoryId":"$","date":"2026-12-23"}""")]
    [InlineData("""{"description":"A","amountCents":1,"type":1,"categoryId":"$","date":"2026-12-23"}""")]
    [InlineData("""{"description":"A","amountCents":1,"type":"Expense","categoryId":"$","date":"2026-12-23"}""")]
    [InlineData("""{"description":"A","amountCents":1,"type":"despesa","categoryId":"$","date":"2026-02-30"}""")]
    [InlineData("""{"description":null,"amountCents":1,"type":"despesa","categoryId":"$","date":"2026-12-23"}""")]
    [InlineData("""{"amountCents":1,"type":"despesa","categoryId":"$","date":"2026-12-23"}""")]
    [InlineData("""{"description":"A" """)]
    [InlineData("[]")]
    [InlineData("null")]
    [InlineData("")]
    public async Task Corpo_fora_do_formato_e_recusado_sem_detalhes_internos(string template)
    {
        var client = await server.SignUpAsync();
        var json = template.Replace("$", await client.CategoryIdAsync(), StringComparison.Ordinal);

        var text = await ApiClient.FailsAsync(
            await client.SendRawAsync(HttpMethod.Post, "/api/transactions", json),
            HttpStatusCode.BadRequest,
            "request_invalid");

        Assert.DoesNotContain("Finflow.", text, StringComparison.Ordinal);
        Assert.DoesNotContain("Json", text, StringComparison.Ordinal);
        Assert.DoesNotContain(" at ", text, StringComparison.Ordinal);
    }

    [Theory]
    [InlineData("'; DROP TABLE users; --")]
    [InlineData("\" OR \"\"=\"")]
    [InlineData("<script>alert(1)</script>")]
    [InlineData("{{constructor.constructor('x')()}}")]
    [InlineData("$(rm -rf /)")]
    public async Task Textos_maliciosos_sao_so_textos(string text)
    {
        var client = await server.SignUpAsync();
        await client.AddTransactionAsync(text);

        Assert.Equal(text, (string?)(await client.DataAsync())["transactions"]![0]!["description"]);
    }

    [Fact]
    public async Task Corpo_grande_demais_e_recusado_no_servidor_real()
    {
        // O servidor de testes em memoria ignora o limite de tamanho, entao aqui sobe o Kestrel
        await using var factory = server.CreateFactory();
        factory.UseKestrel(0);
        factory.StartServer();
        var address = factory.Services.GetRequiredService<IServer>().Features.Get<IServerAddressesFeature>()!.Addresses.First();
        using var http = new HttpClient { BaseAddress = new Uri(address) };
        http.DefaultRequestHeaders.Add(EdgeGuard.SecretHeader, ServerFixture.EdgeSecret);
        http.DefaultRequestHeaders.Add(EdgeGuard.ClientHeader, "1");
        http.DefaultRequestHeaders.Add("Origin", ServerFixture.SiteOrigin);

        var response = await http.PostAsJsonAsync(
            "/api/account/login",
            new { email = "a@exemplo.com", password = new string('x', 20_000) },
            TestContext.Current.CancellationToken);

        await ApiClient.FailsAsync(response, HttpStatusCode.RequestEntityTooLarge, "too_large");
    }

    [Fact]
    public async Task Rota_inexistente_responde_404_curto()
    {
        var client = await server.SignUpAsync();
        await ApiClient.FailsAsync(await client.GetAsync("/api/segredos"), HttpStatusCode.NotFound, "not_found");
        await ApiClient.FailsAsync(await client.DeleteAsync("/api/goals/nao-e-um-id"), HttpStatusCode.NotFound, "not_found");
    }
}
