using System.Diagnostics;
using System.Net;

namespace Finflow.Api.Tests;

public class AccountTests(ServerFixture server)
{
    [Fact]
    public async Task Conta_nova_ja_vem_com_categorias_e_conectada()
    {
        var client = server.CreateClient();
        var data = await client.RegisterAsync();

        Assert.Equal(client.Email, (string?)data["profile"]!["email"]);
        Assert.Equal(9, data["categories"]!.AsArray().Count);
        Assert.Empty(data["transactions"]!.AsArray());
        Assert.Equal(client.Name, (string?)(await client.DataAsync())["profile"]!["name"]);
    }

    [Fact]
    public async Task Entrar_em_outro_aparelho_mostra_os_mesmos_dados()
    {
        var phone = await server.SignUpAsync();
        await phone.AddTransactionAsync("Padaria");

        var computer = server.CreateClient();
        var data = await ApiClient.OkAsync(await computer.LoginAsync(phone.Email.ToUpperInvariant(), phone.Password));

        Assert.Equal("Padaria", (string?)data["transactions"]![0]!["description"]);
    }

    [Fact]
    public async Task Email_repetido_e_recusado()
    {
        var first = await server.SignUpAsync();
        var second = server.CreateClient();

        await ApiClient.FailsAsync(
            await second.PostAsync("/api/account/register", new { name = "Outra", email = first.Email, password = second.Password, theme = "light" }),
            HttpStatusCode.Conflict,
            "email_taken");
    }

    [Fact]
    public async Task Cadastros_simultaneos_do_mesmo_email_criam_uma_conta_so()
    {
        var model = server.CreateClient();
        var responses = await Task.WhenAll(Enumerable.Range(0, 4).Select(_ => server.CreateClient().PostAsync(
            "/api/account/register",
            new { name = "Mesma", email = model.Email, password = model.Password, theme = "light" })));

        Assert.Single(responses, response => response.StatusCode == HttpStatusCode.OK);
        Assert.Equal(3, responses.Count(response => response.StatusCode == HttpStatusCode.Conflict));
    }

    [Theory]
    [InlineData("curta", "password_short")]
    [InlineData("1234567890", "password_weak")]
    [InlineData(ServerFixture.LeakedPassword, "password_breached")]
    public async Task Senha_fraca_ou_vazada_e_recusada(string password, string code)
    {
        var client = server.CreateClient();
        await ApiClient.FailsAsync(
            await client.PostAsync("/api/account/register", new { name = "Ana", email = client.Email, password, theme = "light" }),
            HttpStatusCode.BadRequest,
            code);
    }

    [Fact]
    public async Task Email_inexistente_e_senha_errada_dao_a_mesma_resposta_no_mesmo_tempo()
    {
        var known = await server.SignUpAsync();
        var visitor = server.CreateClient();
        await visitor.LoginAsync("aquecimento@exemplo.com", "qualquer coisa");

        var (wrongPassword, knownTime) = await MeasureAsync(() => visitor.LoginAsync(known.Email, "senha errada 1"));
        var (unknownEmail, unknownTime) = await MeasureAsync(() => visitor.LoginAsync("ninguem@exemplo.com", "senha errada 1"));

        var first = await ApiClient.FailsAsync(wrongPassword, HttpStatusCode.BadRequest, "login_failed");
        var second = await ApiClient.FailsAsync(unknownEmail, HttpStatusCode.BadRequest, "login_failed");
        Assert.Equal(first, second);

        // O calculo da senha domina o tempo; sem ele a resposta sairia em poucos milissegundos
        Assert.True(unknownTime > knownTime / 3, $"existente {knownTime}, inexistente {unknownTime}");
    }

    [Fact]
    public async Task Teto_de_contas_fecha_o_cadastro()
    {
        await using var full = server.CreateFactory(maxAccounts: 0);
        var client = new ApiClient(full);

        await ApiClient.FailsAsync(
            await client.PostAsync("/api/account/register", new { name = "Ana", email = client.Email, password = client.Password, theme = "light" }),
            HttpStatusCode.Conflict,
            "accounts_full");
    }

    [Fact]
    public async Task Perfil_guarda_nome_e_tema()
    {
        var client = await server.SignUpAsync();
        await ApiClient.OkAsync(await client.PutAsync("/api/account/profile", new { name = "Novo Nome", theme = "dark" }));

        var profile = (await client.DataAsync())["profile"]!;
        Assert.Equal("Novo Nome", (string?)profile["name"]);
        Assert.Equal("dark", (string?)profile["theme"]);
    }

    [Fact]
    public async Task Trocar_a_senha_exige_a_atual_e_derruba_os_outros_aparelhos()
    {
        var client = await server.SignUpAsync();
        var other = server.CreateClient();
        await ApiClient.OkAsync(await other.LoginAsync(client.Email, client.Password));
        const string newPassword = "uma frase nova e comprida";

        await ApiClient.FailsAsync(
            await client.PostAsync("/api/account/password", new { currentPassword = "errada errada", newPassword }),
            HttpStatusCode.BadRequest,
            "password_wrong");

        var changed = await client.PostAsync("/api/account/password", new { currentPassword = client.Password, newPassword });
        Assert.Equal(HttpStatusCode.NoContent, changed.StatusCode);

        await client.DataAsync();
        Assert.Equal(HttpStatusCode.Unauthorized, (await other.GetAsync("/api/data")).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await server.CreateClient().LoginAsync(client.Email, client.Password)).StatusCode);
        await ApiClient.OkAsync(await server.CreateClient().LoginAsync(client.Email, newPassword));
    }

    [Fact]
    public async Task Excluir_a_conta_exige_a_senha_e_nao_deixa_rastro()
    {
        var client = await server.SignUpAsync();
        await client.AddTransactionAsync();
        var userId = await UserIdAsync(client);

        await ApiClient.FailsAsync(
            await client.PostAsync("/api/account/delete", new { password = "errada errada" }),
            HttpStatusCode.BadRequest,
            "password_wrong");
        var deleted = await client.PostAsync("/api/account/delete", new { password = client.Password });
        Assert.Equal(HttpStatusCode.NoContent, deleted.StatusCode);

        foreach (var table in new[] { "sessions", "preferences", "categories", "transactions", "budgets", "goals" })
        {
            Assert.Equal(0L, await server.QueryAsync<long>($"SELECT count(*) FROM {table} WHERE user_id = $1", userId));
        }

        Assert.Equal(0L, await server.QueryAsync<long>("SELECT count(*) FROM users WHERE id = $1", userId));
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/data")).StatusCode);
    }

    private async Task<Guid> UserIdAsync(ApiClient client)
    {
        var categoryId = Guid.Parse(await client.CategoryIdAsync());
        return await server.QueryAsync<Guid>("SELECT user_id FROM categories WHERE id = $1", categoryId);
    }

    private static async Task<(HttpResponseMessage Response, TimeSpan Elapsed)> MeasureAsync(Func<Task<HttpResponseMessage>> send)
    {
        var start = Stopwatch.GetTimestamp();
        var response = await send();
        return (response, Stopwatch.GetElapsedTime(start));
    }
}
