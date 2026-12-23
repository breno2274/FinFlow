using Finflow.Api.Contracts;
using Finflow.Data;
using Finflow.Domain.Accounts;
using Microsoft.EntityFrameworkCore;

namespace Finflow.Api.Endpoints;

internal static class AccountQueries
{
    /// <summary>
    /// Executa uma alteracao com a conta travada. Pedidos simultaneos da mesma pessoa entram em fila,
    /// entao conferir uma regra e gravar em seguida nao deixa brecha entre os dois passos.
    /// </summary>
    public static async Task<T> ChangeAccountAsync<T>(
        this FinflowDbContext db,
        Func<Task<T>> change,
        CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var userId = db.CurrentUserId();
        await db.Database.ExecuteSqlAsync($"SELECT 1 FROM users WHERE id = {userId} FOR UPDATE", cancellationToken);

        var result = await change();
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return result;
    }

    public static Guid CurrentUserId(this FinflowDbContext db) =>
        db.Access.UserId ?? throw new InvalidOperationException("Operacao sem uma pessoa identificada.");

    public static Task<User> CurrentUserAsync(this FinflowDbContext db, CancellationToken cancellationToken)
    {
        var userId = db.CurrentUserId();
        return db.Users.SingleAsync(user => user.Id == userId, cancellationToken);
    }

    public static async Task<DataResponse> ReadAllAsync(this FinflowDbContext db, CancellationToken cancellationToken)
    {
        // Uma transacao faz as leituras enxergarem o mesmo instante
        await using var snapshot = await db.Database.BeginTransactionAsync(
            System.Data.IsolationLevel.RepeatableRead,
            cancellationToken);

        var user = await db.CurrentUserAsync(cancellationToken);
        var preferences = await db.Preferences.SingleAsync(cancellationToken);
        var categories = await db.Categories.AsNoTracking().OrderBy(row => row.Id).ToListAsync(cancellationToken);
        var transactions = await db.Transactions.AsNoTracking().OrderBy(row => row.Id).ToListAsync(cancellationToken);
        var budgets = await db.Budgets.AsNoTracking().OrderBy(row => row.Id).ToListAsync(cancellationToken);
        var goals = await db.Goals.AsNoTracking().OrderBy(row => row.Id).ToListAsync(cancellationToken);

        return new DataResponse(
            new ProfileResponse(user.Name, user.Email, preferences.Theme),
            [.. categories.Select(CategoryResponse.From)],
            [.. transactions.Select(TransactionResponse.From)],
            [.. budgets.Select(BudgetResponse.From)],
            [.. goals.Select(GoalResponse.From)]);
    }
}
