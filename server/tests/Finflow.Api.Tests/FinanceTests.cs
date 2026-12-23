using System.Net;
using System.Text.Json.Nodes;

namespace Finflow.Api.Tests;

public class FinanceTests(ServerFixture server)
{
    [Fact]
    public async Task Lancamento_pode_ser_criado_editado_e_excluido()
    {
        var client = await server.SignUpAsync();
        var category = await client.CategoryIdAsync();
        var id = (string)(await client.AddTransactionAsync("Mercado", category))["id"]!;

        await ApiClient.OkAsync(await client.PutAsync($"/api/transactions/{id}", ApiClient.TransactionBody(category, "Feira", 501)));
        var saved = (await client.DataAsync())["transactions"]!.AsArray().Single()!;
        Assert.Equal("Feira", (string?)saved["description"]);
        Assert.Equal(501, (long)saved["amountCents"]!);
        Assert.Equal("2026-12-23", (string?)saved["date"]);

        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync($"/api/transactions/{id}")).StatusCode);
        await ApiClient.FailsAsync(await client.DeleteAsync($"/api/transactions/{id}"), HttpStatusCode.NotFound, "not_found");
    }

    [Fact]
    public async Task Categoria_com_lancamentos_nao_e_excluida_nem_troca_de_tipo()
    {
        var client = await server.SignUpAsync();
        var category = await client.CategoryIdAsync();
        await client.AddTransactionAsync("Mercado", category);

        await ApiClient.FailsAsync(await client.DeleteAsync($"/api/categories/{category}"), HttpStatusCode.Conflict, "category_in_use");
        await ApiClient.FailsAsync(
            await client.PutAsync($"/api/categories/{category}", new { name = "Outro nome", type = "receita", color = "#112233" }),
            HttpStatusCode.Conflict,
            "category_in_use");
    }

    [Fact]
    public async Task Excluir_categoria_leva_junto_os_orcamentos_dela()
    {
        var client = await server.SignUpAsync();
        var category = await client.CategoryIdAsync();
        await ApiClient.OkAsync(await AddBudgetAsync(client, category));

        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync($"/api/categories/{category}")).StatusCode);
        Assert.Empty((await client.DataAsync())["budgets"]!.AsArray());
    }

    [Fact]
    public async Task Categoria_repetida_e_recusada_mesmo_com_outra_caixa()
    {
        var client = await server.SignUpAsync();
        await ApiClient.FailsAsync(
            await client.PostAsync("/api/categories", new { name = " MORADIA ", type = "despesa", color = "#112233" }),
            HttpStatusCode.Conflict,
            "category_repeated");
        await ApiClient.OkAsync(await client.PostAsync("/api/categories", new { name = "Moradia", type = "receita", color = "#112233" }));
    }

    [Fact]
    public async Task Orcamentos_simultaneos_para_o_mesmo_mes_viram_um_so()
    {
        var client = await server.SignUpAsync();
        var category = await client.CategoryIdAsync();

        var responses = await Task.WhenAll(Enumerable.Range(0, 6).Select(_ => AddBudgetAsync(client, category)));

        Assert.Single(responses, response => response.StatusCode == HttpStatusCode.OK);
        Assert.Single((await client.DataAsync())["budgets"]!.AsArray());
    }

    [Fact]
    public async Task Aportes_simultaneos_sao_todos_somados()
    {
        var client = await server.SignUpAsync();
        var goal = (string)(await ApiClient.OkAsync(await client.PostAsync(
            "/api/goals", new { name = "Reserva", targetCents = 100_000, currentCents = 0, color = "#112233", targetDate = "2027-06-30" })))["id"]!;

        await Task.WhenAll(Enumerable.Range(0, 8).Select(async _ => await ApiClient.OkAsync(
            await client.PostAsync($"/api/goals/{goal}/contributions", new { amountCents = 125 }))));

        Assert.Equal(1_000, (long)(await client.DataAsync())["goals"]![0]!["currentCents"]!);
    }

    [Fact]
    public async Task Limpar_apaga_registros_e_mantem_categorias()
    {
        var client = await server.SignUpAsync();
        await client.AddTransactionAsync();
        await client.PostAsync("/api/data/clear");

        var data = await client.DataAsync();
        Assert.Empty(data["transactions"]!.AsArray());
        Assert.Equal(9, data["categories"]!.AsArray().Count);
    }

    [Fact]
    public async Task Conta_cheia_recusa_o_proximo_lancamento()
    {
        var client = await server.SignUpAsync();
        var category = await client.CategoryIdAsync();
        await server.QueryAsync<object>(
            """
            INSERT INTO transactions (id, user_id, category_id, description_cipher, amount_cents, type, date)
            SELECT gen_random_uuid(), user_id, id, '', 1, type, '2026-12-23' FROM categories, generate_series(1, 5000)
            WHERE id = $1
            """,
            Guid.Parse(category));

        await ApiClient.FailsAsync(
            await client.PostAsync("/api/transactions", ApiClient.TransactionBody(category)),
            HttpStatusCode.Conflict,
            "limit_reached");
    }

    private static Task<HttpResponseMessage> AddBudgetAsync(ApiClient client, string category) =>
        client.PostAsync("/api/budgets", new { categoryId = category, limitCents = 90_000, month = "2026-12" });
}
