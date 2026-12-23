using System.Security.Cryptography;
using System.Text;
using Finflow.Data.Security;

namespace Finflow.Api.Tests;

public class EncryptionTests(ServerFixture server)
{
    [Fact]
    public async Task Nada_pessoal_fica_legivel_no_banco_nem_nos_logs()
    {
        await using var factory = server.CreateFactory();
        var client = new ApiClient(factory);
        await client.RegisterAsync();
        var category = (string)(await ApiClient.OkAsync(await client.PostAsync(
            "/api/categories", new { name = "Marca-Categoria", type = "despesa", color = "#123456" })))["id"]!;
        await ApiClient.OkAsync(await client.PostAsync("/api/transactions", new
        {
            description = "Marca-Descricao",
            amountCents = 100,
            type = "despesa",
            categoryId = category,
            date = "2026-12-23",
            notes = "Marca-Observacao"
        }));
        await ApiClient.OkAsync(await client.PostAsync(
            "/api/goals", new { name = "Marca-Meta", targetCents = 100, currentCents = 0, color = "#123456" }));
        await client.PostAsync("/api/transactions", new { description = "Marca-Erro", campoEstranho = 1 });
        await client.LoginAsync(password: "Marca-Senha-Errada");

        string[] secrets =
        [
            client.Email, client.Name, client.Password,
            "Marca-Categoria", "Marca-Descricao", "Marca-Observacao", "Marca-Meta", "Marca-Erro", "Marca-Senha-Errada"
        ];

        foreach (var table in new[] { "users", "sessions", "preferences", "categories", "transactions", "budgets", "goals" })
        {
            // O PostgreSQL mostra colunas binarias em hexadecimal, entao as duas formas sao procuradas
            var dump = await server.QueryAsync<string>($"SELECT string_agg(t::text, ' ') FROM {table} t") ?? "";
            foreach (var secret in secrets)
            {
                Assert.DoesNotContain(secret, dump, StringComparison.OrdinalIgnoreCase);
                Assert.DoesNotContain(Convert.ToHexString(Encoding.UTF8.GetBytes(secret)), dump, StringComparison.OrdinalIgnoreCase);
            }
        }

        Assert.Contains("POST /api/transactions/ 200", factory.Logs.Text, StringComparison.Ordinal);
        foreach (var secret in secrets)
        {
            Assert.DoesNotContain(secret, factory.Logs.Text, StringComparison.OrdinalIgnoreCase);
        }

        Assert.DoesNotContain(client.Headers["X-Client-IP"], factory.Logs.Text, StringComparison.Ordinal);
    }

    [Fact]
    public async Task O_codigo_de_sessao_guardado_nao_serve_para_entrar()
    {
        var client = await server.SignUpAsync();
        var category = Guid.Parse(await client.CategoryIdAsync());
        var stored = await server.QueryAsync<byte[]>(
            "SELECT token_hash FROM sessions WHERE user_id = (SELECT user_id FROM categories WHERE id = $1)",
            category);

        var thief = server.CreateClient();
        thief.Headers["Cookie"] = $"__Host-finflow={System.Buffers.Text.Base64Url.EncodeToString(stored)}";
        Assert.Equal(System.Net.HttpStatusCode.Unauthorized, (await thief.GetAsync("/api/data")).StatusCode);
    }

    [Fact]
    public void Valores_iguais_geram_textos_cifrados_diferentes()
    {
        var cipher = new FieldCipher(Keys(1), 1);

        Assert.NotEqual(cipher.Encrypt("Mercado", "a"), cipher.Encrypt("Mercado", "a"));
    }

    [Fact]
    public void Texto_adulterado_ou_trocado_de_coluna_e_recusado()
    {
        var cipher = new FieldCipher(Keys(1), 1);
        var data = cipher.Encrypt("Mercado", "transactions.description");

        Assert.Equal("Mercado", cipher.Decrypt(data, "transactions.description"));
        Assert.ThrowsAny<CryptographicException>(() => cipher.Decrypt(data, "users.name"));
        data[^1] ^= 1;
        Assert.ThrowsAny<CryptographicException>(() => cipher.Decrypt(data, "transactions.description"));
        Assert.ThrowsAny<CryptographicException>(() => cipher.Decrypt([1, 2, 3], "transactions.description"));
    }

    [Fact]
    public void Chave_nova_convive_com_a_antiga()
    {
        var keys = Keys(1, 2);
        var old = new FieldCipher(new Dictionary<byte, byte[]> { [1] = keys[1] }, 1).Encrypt("Mercado", "a");
        var rotated = new FieldCipher(keys, 2);

        Assert.Equal("Mercado", rotated.Decrypt(old, "a"));
        Assert.Equal(2, rotated.Encrypt("Mercado", "a")[0]);
    }

    private static Dictionary<byte, byte[]> Keys(params byte[] ids) =>
        ids.ToDictionary(id => id, _ => RandomNumberGenerator.GetBytes(32));
}
