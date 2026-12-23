using Finflow.Api.Contracts;
using Finflow.Data;
using Finflow.Domain;
using Finflow.Domain.Finance;
using Microsoft.EntityFrameworkCore;

namespace Finflow.Api.Endpoints;

internal static class TransactionEndpoints
{
    public static void MapTransactions(this IEndpointRouteBuilder api)
    {
        var transactions = api.MapGroup("/transactions");
        transactions.MapPost("", CreateAsync);
        transactions.MapPut("/{id:guid}", UpdateAsync);
        transactions.MapDelete("/{id:guid}", DeleteAsync);
    }

    private static Task<IResult> CreateAsync(
        TransactionRequest request,
        FinflowDbContext db,
        CancellationToken cancellationToken) =>
        db.ChangeAccountAsync<IResult>(async () =>
        {
            var count = await db.Transactions.CountAsync(cancellationToken);
            AccountLimits.Require(count + 1, AccountLimits.Transactions, "movimentações");

            var category = await db.FindCategoryAsync(request.CategoryId, cancellationToken);
            var transaction = Transaction.Create(category, request.ToDetails());
            db.Transactions.Add(transaction);
            return TypedResults.Ok(TransactionResponse.From(transaction));
        }, cancellationToken);

    private static Task<IResult> UpdateAsync(
        Guid id,
        TransactionRequest request,
        FinflowDbContext db,
        CancellationToken cancellationToken) =>
        db.ChangeAccountAsync<IResult>(async () =>
        {
            var transaction = await FindAsync(db, id, cancellationToken);
            var category = await db.FindCategoryAsync(request.CategoryId, cancellationToken);
            transaction.Update(category, request.ToDetails());
            return TypedResults.Ok(TransactionResponse.From(transaction));
        }, cancellationToken);

    private static Task<IResult> DeleteAsync(Guid id, FinflowDbContext db, CancellationToken cancellationToken) =>
        db.ChangeAccountAsync<IResult>(async () =>
        {
            db.Transactions.Remove(await FindAsync(db, id, cancellationToken));
            return TypedResults.NoContent();
        }, cancellationToken);

    private static async Task<Transaction> FindAsync(FinflowDbContext db, Guid id, CancellationToken cancellationToken) =>
        await db.Transactions.SingleOrDefaultAsync(transaction => transaction.Id == id, cancellationToken)
        ?? throw DomainException.NotFound();
}
