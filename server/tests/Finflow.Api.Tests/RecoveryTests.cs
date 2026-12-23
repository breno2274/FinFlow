using System.Net;

namespace Finflow.Api.Tests;

/// <summary>Volta para a conta de quem esqueceu a senha, com o codigo guardado no cadastro.</summary>
public class RecoveryTests(ServerFixture server)
{
    private const string NewPassword = "uma frase nova e comprida";

    [Fact]
    public async Task Codigo_troca_a_senha_mantem_os_dados_e_derruba_os_aparelhos()
    {
        var client = await server.SignUpAsync();
        await client.AddTransactionAsync("Continua aqui");
        var visitor = server.CreateClient();

        var answer = await ApiClient.OkAsync(
            await visitor.RecoverAsync(client.Email.ToUpperInvariant(), client.RecoveryCode.Replace("-", " ").ToLowerInvariant(), NewPassword));

        Assert.NotEqual(client.RecoveryCode, (string?)answer["recoveryCode"]);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/data")).StatusCode);

        // Recuperar nao conecta: a pessoa entra em seguida com a senha nova
        Assert.Equal(HttpStatusCode.Unauthorized, (await visitor.GetAsync("/api/data")).StatusCode);
        await ApiClient.FailsAsync(await visitor.LoginAsync(client.Email, client.Password), HttpStatusCode.BadRequest, "login_failed");
        var data = await ApiClient.OkAsync(await visitor.LoginAsync(client.Email, NewPassword));
        Assert.Equal("Continua aqui", (string?)data["transactions"]![0]!["description"]);
    }

    [Fact]
    public async Task Codigo_vale_uma_vez_e_o_seguinte_funciona()
    {
        var client = await server.SignUpAsync();
        var next = (string)(await ApiClient.OkAsync(await client.RecoverAsync(client.Email, client.RecoveryCode, NewPassword)))["recoveryCode"]!;

        await FailsAsync(await client.RecoverAsync(client.Email, client.RecoveryCode, "outra frase comprida"));
        await ApiClient.OkAsync(await client.RecoverAsync(client.Email, next, "outra frase comprida"));
    }

    [Fact]
    public async Task Pedidos_simultaneos_com_o_mesmo_codigo_nao_valem_duas_vezes()
    {
        var client = await server.SignUpAsync();
        var responses = await Task.WhenAll(Enumerable.Range(0, 4).Select(number =>
            server.CreateClient().RecoverAsync(client.Email, client.RecoveryCode, $"{NewPassword} {number}")));

        Assert.Single(responses, response => response.StatusCode == HttpStatusCode.OK);
    }

    [Fact]
    public async Task Email_inexistente_conta_sem_codigo_e_codigo_errado_dao_a_mesma_resposta()
    {
        var known = await server.SignUpAsync();
        var old = await server.SignUpAsync();
        await server.QueryAsync<object>(
            "UPDATE users SET recovery_hash = NULL WHERE id = (SELECT user_id FROM categories WHERE id = $1)",
            Guid.Parse(await old.CategoryIdAsync()));
        Assert.False((bool)(await old.DataAsync())["profile"]!["hasRecoveryCode"]!);

        var visitor = server.CreateClient();
        const string wrong = "0000-0000-0000-0000";
        var answers = new[]
        {
            await FailsAsync(await visitor.RecoverAsync(known.Email, wrong, NewPassword)),
            await FailsAsync(await visitor.RecoverAsync(old.Email, old.RecoveryCode, NewPassword)),
            await FailsAsync(await visitor.RecoverAsync("ninguem@exemplo.com", wrong, NewPassword)),
            await FailsAsync(await visitor.RecoverAsync(known.Email, "nao e um codigo", NewPassword))
        };

        Assert.Single(answers.Distinct());
    }

    [Theory]
    [InlineData("curta", "password_short")]
    [InlineData(ServerFixture.LeakedPassword, "password_breached")]
    public async Task Senha_nova_segue_as_mesmas_regras_e_o_codigo_continua_valendo(string password, string code)
    {
        var client = await server.SignUpAsync();

        await ApiClient.FailsAsync(await client.RecoverAsync(client.Email, client.RecoveryCode, password), HttpStatusCode.BadRequest, code);
        await ApiClient.OkAsync(await client.RecoverAsync(client.Email, client.RecoveryCode, NewPassword));
    }

    [Fact]
    public async Task Codigo_novo_exige_a_senha_e_aposenta_o_anterior()
    {
        var client = await server.SignUpAsync();
        Assert.True((bool)(await client.DataAsync())["profile"]!["hasRecoveryCode"]!);

        await ApiClient.FailsAsync(
            await client.PostAsync("/api/account/recovery-code", new { password = "errada errada" }),
            HttpStatusCode.BadRequest,
            "password_wrong");
        var created = await ApiClient.OkAsync(await client.PostAsync("/api/account/recovery-code", new { password = client.Password }));

        // Criar o codigo nao mexe na sessao
        await client.DataAsync();
        await FailsAsync(await client.RecoverAsync(client.Email, client.RecoveryCode, NewPassword));
        await ApiClient.OkAsync(await client.RecoverAsync(client.Email, (string)created["recoveryCode"]!, NewPassword));
    }

    [Fact]
    public async Task Chutes_de_codigo_sao_freados_sem_atrapalhar_o_dono()
    {
        var owner = await server.SignUpAsync();
        var attacker = server.CreateClient();
        for (var attempt = 0; attempt < 8; attempt++)
        {
            await FailsAsync(await attacker.RecoverAsync(owner.Email, $"0000-0000-0000-000{attempt}", NewPassword));
        }

        await ApiClient.FailsAsync(
            await attacker.RecoverAsync(owner.Email, owner.RecoveryCode, NewPassword),
            HttpStatusCode.TooManyRequests,
            "too_many_attempts");
        await ApiClient.OkAsync(await server.CreateClient().RecoverAsync(owner.Email, owner.RecoveryCode, NewPassword));
    }

    [Fact]
    public async Task Quem_errou_a_senha_ate_o_limite_ainda_recupera_a_conta()
    {
        var client = await server.SignUpAsync();
        var phone = server.CreateClient();
        for (var attempt = 0; attempt <= 8; attempt++)
        {
            await phone.LoginAsync(client.Email, "esqueci a senha");
        }

        await ApiClient.OkAsync(await phone.RecoverAsync(client.Email, client.RecoveryCode, NewPassword));
    }

    [Fact]
    public async Task O_banco_guarda_so_o_resumo_do_codigo()
    {
        var client = await server.SignUpAsync();
        var stored = await server.QueryAsync<string>(
            "SELECT recovery_hash FROM users WHERE id = (SELECT user_id FROM categories WHERE id = $1)",
            Guid.Parse(await client.CategoryIdAsync()));

        Assert.StartsWith("pbkdf2-sha512$", stored, StringComparison.Ordinal);
        Assert.DoesNotContain(client.RecoveryCode.Replace("-", ""), stored, StringComparison.Ordinal);
    }

    private static Task<string> FailsAsync(HttpResponseMessage response) =>
        ApiClient.FailsAsync(response, HttpStatusCode.BadRequest, "recovery_failed");
}
