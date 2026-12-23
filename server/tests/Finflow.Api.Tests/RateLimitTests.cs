using System.Net;
using Finflow.Api.Security;

namespace Finflow.Api.Tests;

public class RateLimitTests(ServerFixture server)
{
    [Fact]
    public async Task Tentativas_seguidas_de_senha_sao_freadas_sem_trancar_o_dono()
    {
        var owner = await server.SignUpAsync();
        var attacker = server.CreateClient();

        for (var attempt = 0; attempt < 8; attempt++)
        {
            await ApiClient.FailsAsync(await attacker.LoginAsync(owner.Email, $"chute numero {attempt}"), HttpStatusCode.BadRequest, "login_failed");
        }

        // Nem a senha certa entra depois do limite, para o atacante nao saber que acertou
        await ApiClient.FailsAsync(await attacker.LoginAsync(owner.Email, owner.Password), HttpStatusCode.TooManyRequests, "too_many_attempts");
        await ApiClient.OkAsync(await server.CreateClient().LoginAsync(owner.Email, owner.Password));
    }

    [Fact]
    public async Task Cadastros_em_massa_do_mesmo_endereco_sao_freados()
    {
        var client = server.CreateClient();
        var body = new { name = "Robo", email = "invalido", password = "x", theme = "light" };
        for (var attempt = 0; attempt < 10; attempt++)
        {
            Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsync("/api/account/register", body)).StatusCode);
        }

        var refused = await client.PostAsync("/api/account/register", body);
        await ApiClient.FailsAsync(refused, HttpStatusCode.TooManyRequests, "too_many_attempts");
        Assert.True(refused.Headers.RetryAfter?.Delta > TimeSpan.Zero);
    }

    [Fact]
    public async Task Enderecos_ipv6_do_mesmo_bloco_contam_juntos()
    {
        var client = server.CreateClient();
        HttpResponseMessage? last = null;
        for (var attempt = 0; attempt <= 20; attempt++)
        {
            client.Headers[ClientAddress.Header] = $"2001:db8:77:1::{attempt + 1:x}";
            last = await client.LoginAsync("invalido", "x");
        }

        Assert.Equal(HttpStatusCode.TooManyRequests, last!.StatusCode);
        client.Headers[ClientAddress.Header] = "2001:db8:77:2::1";
        Assert.Equal(HttpStatusCode.BadRequest, (await client.LoginAsync("invalido", "x")).StatusCode);
    }
}
