using Finflow.Api.Contracts;
using Finflow.Data;
using Finflow.Domain;
using Finflow.Domain.Finance;
using Microsoft.EntityFrameworkCore;

namespace Finflow.Api.Endpoints;

internal static class BudgetEndpoints
{
    public static void MapBudgets(this IEndpointRouteBuilder api)
    {
        var budgets = api.MapGroup("/budgets");
        budgets.MapPost("", CreateAsync);
        budgets.MapPut("/{id:guid}", UpdateAsync);
        budgets.MapDelete("/{id:guid}", DeleteAsync);
    }

    private static Task<IResult> CreateAsync(
        BudgetRequest request,
        FinflowDbContext db,
        CancellationToken cancellationToken) =>
        db.ChangeAccountAsync<IResult>(async () =>
        {
            var count = await db.Budgets.CountAsync(cancellationToken);
            AccountLimits.Require(count + 1, AccountLimits.Budgets, "orçamentos");

            var category = await db.FindCategoryAsync(request.CategoryId, cancellationToken);
            var budget = Budget.Create(category, request.LimitCents, request.Month);
            await RequireOnlyOneAsync(db, budget, cancellationToken);
            db.Budgets.Add(budget);
            return TypedResults.Ok(BudgetResponse.From(budget));
        }, cancellationToken);

    private static Task<IResult> UpdateAsync(
        Guid id,
        BudgetRequest request,
        FinflowDbContext db,
        CancellationToken cancellationToken) =>
        db.ChangeAccountAsync<IResult>(async () =>
        {
            var budget = await FindAsync(db, id, cancellationToken);
            var category = await db.FindCategoryAsync(request.CategoryId, cancellationToken);
            budget.Update(category, request.LimitCents, request.Month);
            await RequireOnlyOneAsync(db, budget, cancellationToken);
            return TypedResults.Ok(BudgetResponse.From(budget));
        }, cancellationToken);

    private static Task<IResult> DeleteAsync(Guid id, FinflowDbContext db, CancellationToken cancellationToken) =>
        db.ChangeAccountAsync<IResult>(async () =>
        {
            db.Budgets.Remove(await FindAsync(db, id, cancellationToken));
            return TypedResults.NoContent();
        }, cancellationToken);

    private static async Task<Budget> FindAsync(FinflowDbContext db, Guid id, CancellationToken cancellationToken) =>
        await db.Budgets.SingleOrDefaultAsync(budget => budget.Id == id, cancellationToken)
        ?? throw DomainException.NotFound();

    private static async Task RequireOnlyOneAsync(FinflowDbContext db, Budget budget, CancellationToken cancellationToken)
    {
        var exists = await db.Budgets.AnyAsync(
            other => other.Id != budget.Id && other.CategoryId == budget.CategoryId && other.Month == budget.Month,
            cancellationToken);
        if (exists)
        {
            throw new DomainException(
                "budget_repeated",
                "Já existe um orçamento para esta categoria neste mês. Edite o que já existe.",
                DomainErrorKind.Conflict);
        }
    }
}
