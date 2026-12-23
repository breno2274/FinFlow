using Finflow.Domain.Accounts;
using Finflow.Domain.Finance;

namespace Finflow.Api.Contracts;

internal sealed record CategoryRequest(string Name, TransactionType Type, string Color);

internal sealed record TransactionRequest(
    string Description,
    long AmountCents,
    TransactionType Type,
    Guid CategoryId,
    DateOnly Date,
    string? Notes = null)
{
    public TransactionDetails ToDetails() => new(Description, AmountCents, Type, Date, Notes);
}

internal sealed record BudgetRequest(Guid CategoryId, long LimitCents, string Month);

internal sealed record GoalRequest(
    string Name,
    long TargetCents,
    long CurrentCents,
    string Color,
    DateOnly? TargetDate = null)
{
    public GoalDetails ToDetails() => new(Name, TargetCents, CurrentCents, TargetDate, Color);
}

internal sealed record ContributionRequest(long AmountCents);

internal sealed record CategoryResponse(Guid Id, string Name, TransactionType Type, string Color)
{
    public static CategoryResponse From(Category category) =>
        new(category.Id, category.Name, category.Type, category.Color);
}

internal sealed record TransactionResponse(
    Guid Id,
    string Description,
    long AmountCents,
    TransactionType Type,
    Guid CategoryId,
    DateOnly Date,
    string? Notes)
{
    public static TransactionResponse From(Transaction transaction) => new(
        transaction.Id,
        transaction.Description,
        transaction.AmountCents,
        transaction.Type,
        transaction.CategoryId,
        transaction.Date,
        transaction.Notes);
}

internal sealed record BudgetResponse(Guid Id, Guid CategoryId, long LimitCents, string Month)
{
    public static BudgetResponse From(Budget budget) =>
        new(budget.Id, budget.CategoryId, budget.LimitCents, CalendarRules.ToMonthKey(budget.Month));
}

internal sealed record GoalResponse(
    Guid Id,
    string Name,
    long TargetCents,
    long CurrentCents,
    DateOnly? TargetDate,
    string Color)
{
    public static GoalResponse From(Goal goal) =>
        new(goal.Id, goal.Name, goal.TargetCents, goal.CurrentCents, goal.TargetDate, goal.Color);
}

internal sealed record ProfileResponse(string Name, string Email, Theme Theme, bool HasRecoveryCode)
{
    public static ProfileResponse From(User user, Preferences preferences) =>
        new(user.Name, user.Email, preferences.Theme, user.RecoveryHash is not null);
}

internal sealed record DataResponse(
    ProfileResponse Profile,
    IReadOnlyList<CategoryResponse> Categories,
    IReadOnlyList<TransactionResponse> Transactions,
    IReadOnlyList<BudgetResponse> Budgets,
    IReadOnlyList<GoalResponse> Goals);
