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
    public async Task Backup_substitui_tudo_e_aceita_o_maximo_de_registros()
    {
        var client = await server.SignUpAsync();
        await client.AddTransactionAsync("Antigo");

        var data = await ApiClient.OkAsync(await client.PostAsync("/api/data/import", Backup(transactions: 5_000)));

        Assert.Equal(5_000, data["transactions"]!.AsArray().Count);
        Assert.DoesNotContain(data["transactions"]!.AsArray(), row => (string?)row!["description"] == "Antigo");
        Assert.Equal((string?)data["categories"]![0]!["id"], (string?)data["transactions"]![0]!["categoryId"]);

        // Conta cheia: o proximo lancamento e recusado
        await ApiClient.FailsAsync(
            await client.PostAsync("/api/transactions", ApiClient.TransactionBody((string)data["categories"]![0]!["id"]!)),
            HttpStatusCode.Conflict,
            "limit_reached");
        await ApiClient.FailsAsync(
            await client.PostAsync("/api/data/import", Backup(transactions: 5_001)),
            HttpStatusCode.Conflict,
            "limit_reached");
    }

    [Theory]
    [InlineData("transactions", "categoryId", "\"nao-existe\"", "category_missing")]
    [InlineData("transactions", "amountCents", "-5", "amount_invalid")]
    [InlineData("budgets", "month", "\"2026-99\"", "month_invalid")]
    [InlineData("categories", "color", "\"javascript:alert(1)\"", "color_invalid")]
    [InlineData("goals", "name", "\"\"", "text_required")]
    public async Task Backup_com_um_erro_nao_muda_nada(string list, string field, string value, string code)
    {
        var client = await server.SignUpAsync();
        await client.AddTransactionAsync("Continua aqui");
        var before = (await client.DataAsync()).ToJsonString();
        var backup = Backup(transactions: 3);
        backup[list]![0]![field] = JsonNode.Parse(value);

        await ApiClient.FailsAsync(await client.PostAsync("/api/data/import", backup), HttpStatusCode.BadRequest, code);

        Assert.Equal(before, (await client.DataAsync()).ToJsonString());
    }

    private static Task<HttpResponseMessage> AddBudgetAsync(ApiClient client, string category) =>
        client.PostAsync("/api/budgets", new { categoryId = category, limitCents = 90_000, month = "2026-12" });

    private static JsonObject Backup(int transactions) => new()
    {
        ["categories"] = new JsonArray(new JsonObject { ["id"] = "cat-desp-1", ["name"] = "Casa", ["type"] = "despesa", ["color"] = "#112233" }),
        ["transactions"] = new JsonArray([.. Enumerable.Range(1, transactions).Select(number => (JsonNode)new JsonObject
        {
            ["categoryId"] = "cat-desp-1",
            ["description"] = $"Conta {number}",
            ["amountCents"] = number,
            ["type"] = "despesa",
            ["date"] = "2026-11-05",
            ["notes"] = "veio do backup"
        })]),
        ["budgets"] = new JsonArray(new JsonObject { ["categoryId"] = "cat-desp-1", ["limitCents"] = 100, ["month"] = "2026-11" }),
        ["goals"] = new JsonArray(new JsonObject { ["name"] = "Viagem", ["targetCents"] = 100, ["currentCents"] = 1, ["color"] = "#112233" })
    };
}
