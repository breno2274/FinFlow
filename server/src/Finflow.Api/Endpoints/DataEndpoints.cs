using Finflow.Api.Contracts;
using Finflow.Api.Security;
using Finflow.Data;
using Finflow.Domain;
using Finflow.Domain.Finance;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Finflow.Api.Endpoints;

internal static class DataEndpoints
{
    /// <summary>Uma conta no limite de registros gera um arquivo de cerca de 2 MB.</summary>
    public const int ImportSizeLimit = 4 * 1024 * 1024;

    public static void MapData(this IEndpointRouteBuilder api)
    {
        var data = api.MapGroup("/data");
        data.MapGet("", async (FinflowDbContext db, CancellationToken cancellationToken) =>
            TypedResults.Ok(await db.ReadAllAsync(cancellationToken)));
        data.MapPost("/clear", ClearAsync);
        data.MapPost("/import", ImportAsync)
            .RequireRateLimiting(RateLimits.Import)
            .WithMetadata(new RequestSizeLimitAttribute(ImportSizeLimit));
    }

    /// <summary>Apaga lancamentos, orcamentos e metas. As categorias ficam, como na demonstracao.</summary>
    private static Task<IResult> ClearAsync(FinflowDbContext db, CancellationToken cancellationToken) =>
        db.ChangeAccountAsync<IResult>(async () =>
        {
            await RemoveRecordsAsync(db, cancellationToken);
            return TypedResults.NoContent();
        }, cancellationToken);

    private static async Task<IResult> ImportAsync(
        ImportRequest request,
        FinflowDbContext db,
        CancellationToken cancellationToken)
    {
        AccountLimits.Require(request.Categories.Count, AccountLimits.Categories, "categorias");
        AccountLimits.Require(request.Transactions.Count, AccountLimits.Transactions, "movimentações");
        AccountLimits.Require(request.Budgets.Count, AccountLimits.Budgets, "orçamentos");
        AccountLimits.Require(request.Goals.Count, AccountLimits.Goals, "metas");

        // Tudo e montado e conferido antes de tocar no que ja existe
        var userId = db.CurrentUserId();
        var categories = ReadCategories(request.Categories, userId);
        var transactions = request.Transactions
            .Select(row => Transaction.Import(Find(categories, row.CategoryId), row.ToDetails(), Guid.CreateVersion7()))
            .ToList();
        var budgets = request.Budgets
            .Select(row => Budget.Create(Find(categories, row.CategoryId), row.LimitCents, row.Month))
            .ToList();
        if (budgets.DistinctBy(budget => (budget.CategoryId, budget.Month)).Count() != budgets.Count)
        {
            throw new DomainException("budget_repeated", "O backup tem dois orçamentos para a mesma categoria e mês.");
        }

        var goals = request.Goals.Select(row => Goal.Create(userId, row.ToDetails())).ToList();

        await db.ChangeAccountAsync(async () =>
        {
            await RemoveRecordsAsync(db, cancellationToken);
            await db.Categories.ExecuteDeleteAsync(cancellationToken);
            db.Categories.AddRange(categories.Values);
            db.Transactions.AddRange(transactions);
            db.Budgets.AddRange(budgets);
            db.Goals.AddRange(goals);
            return true;
        }, cancellationToken);

        return TypedResults.Ok(await db.ReadAllAsync(cancellationToken));
    }

    private static async Task RemoveRecordsAsync(FinflowDbContext db, CancellationToken cancellationToken)
    {
        await db.Transactions.ExecuteDeleteAsync(cancellationToken);
        await db.Budgets.ExecuteDeleteAsync(cancellationToken);
        await db.Goals.ExecuteDeleteAsync(cancellationToken);
    }

    private static Dictionary<string, Category> ReadCategories(IReadOnlyList<ImportCategory> rows, Guid userId)
    {
        var categories = new Dictionary<string, Category>(StringComparer.Ordinal);
        foreach (var row in rows)
        {
            if (categories.Values.Any(category => category.HasSameNameAs(row.Name, row.Type))
                || !categories.TryAdd(row.Id, Category.Create(userId, row.Name, row.Type, row.Color)))
            {
                throw new DomainException("category_repeated", "O backup tem categorias repetidas.");
            }
        }

        return categories;
    }

    private static Category Find(Dictionary<string, Category> categories, string id) =>
        categories.GetValueOrDefault(id)
        ?? throw new DomainException("category_missing", "O backup tem registros sem categoria.");
}
