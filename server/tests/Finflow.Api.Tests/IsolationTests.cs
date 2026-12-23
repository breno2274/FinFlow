using System.Net;

namespace Finflow.Api.Tests;

/// <summary>Uma pessoa conectada tenta alcancar os registros de outra por todas as rotas.</summary>
public class IsolationTests(ServerFixture server)
{
    [Fact]
    public async Task Ninguem_le_altera_ou_apaga_registros_de_outra_conta()
    {
        var victim = await server.SignUpAsync();
        var attacker = await server.SignUpAsync();
        var category = await victim.CategoryIdAsync();
        var ownCategory = await attacker.CategoryIdAsync();
        var transaction = (string)(await victim.AddTransactionAsync("Segredo"))["id"]!;
        var budget = (string)(await ApiClient.OkAsync(await victim.PostAsync(
            "/api/budgets", new { categoryId = category, limitCents = 100, month = "2026-12" })))["id"]!;
        var goal = (string)(await ApiClient.OkAsync(await victim.PostAsync("/api/goals", GoalBody)))["id"]!;
        var before = (await victim.DataAsync()).ToJsonString();

        HttpResponseMessage[] attempts =
        [
            await attacker.PutAsync($"/api/transactions/{transaction}", ApiClient.TransactionBody(ownCategory, "Trocado")),
            await attacker.DeleteAsync($"/api/transactions/{transaction}"),
            await attacker.PutAsync($"/api/categories/{category}", new { name = "Trocada", type = "despesa", color = "#000000" }),
            await attacker.DeleteAsync($"/api/categories/{category}"),
            await attacker.PutAsync($"/api/budgets/{budget}", new { categoryId = ownCategory, limitCents = 1, month = "2026-12" }),
            await attacker.DeleteAsync($"/api/budgets/{budget}"),
            await attacker.PutAsync($"/api/goals/{goal}", GoalBody),
            await attacker.DeleteAsync($"/api/goals/{goal}"),
            await attacker.PostAsync($"/api/goals/{goal}/contributions", new { amountCents = 1 }),
        ];

        foreach (var attempt in attempts)
        {
            // A resposta e igual a de um registro inexistente: nem a existencia vaza
            await ApiClient.FailsAsync(attempt, HttpStatusCode.NotFound, "not_found");
        }

        Assert.Equal(before, (await victim.DataAsync()).ToJsonString());
        Assert.DoesNotContain("Segredo", (await attacker.DataAsync()).ToJsonString(), StringComparison.Ordinal);
    }

    [Fact]
    public async Task Ninguem_usa_a_categoria_de_outra_conta()
    {
        var victim = await server.SignUpAsync();
        var attacker = await server.SignUpAsync();
        var category = await victim.CategoryIdAsync();

        await ApiClient.FailsAsync(
            await attacker.PostAsync("/api/transactions", ApiClient.TransactionBody(category)),
            HttpStatusCode.NotFound,
            "not_found");
        await ApiClient.FailsAsync(
            await attacker.PostAsync("/api/budgets", new { categoryId = category, limitCents = 100, month = "2026-12" }),
            HttpStatusCode.NotFound,
            "not_found");
    }

    [Fact]
    public async Task Apagar_e_importar_so_mexem_na_propria_conta()
    {
        var victim = await server.SignUpAsync();
        var attacker = await server.SignUpAsync();
        await victim.AddTransactionAsync("Fica aqui");

        Assert.Equal(HttpStatusCode.NoContent, (await attacker.PostAsync("/api/data/clear")).StatusCode);
        await ApiClient.OkAsync(await attacker.PostAsync("/api/data/import", new
        {
            categories = Array.Empty<object>(),
            transactions = Array.Empty<object>(),
            budgets = Array.Empty<object>(),
            goals = Array.Empty<object>()
        }));
        await attacker.PostAsync("/api/account/delete", new { password = attacker.Password });

        var data = await victim.DataAsync();
        Assert.Single(data["transactions"]!.AsArray());
        Assert.Equal(9, data["categories"]!.AsArray().Count);
    }

    private static object GoalBody => new { name = "Viagem", targetCents = 1000, currentCents = 0, color = "#76B8B2" };
}
