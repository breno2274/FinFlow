namespace Finflow.Domain.Finance;

public sealed class Budget : IOwned
{
    private Budget()
    {
    }

    public Guid Id { get; private set; }

    public Guid UserId { get; private set; }

    public Guid CategoryId { get; private set; }

    public long LimitCents { get; private set; }

    /// <summary>Primeiro dia do mes de vigencia.</summary>
    public DateOnly Month { get; private set; }

    public static Budget Create(Category category, long limitCents, string? monthKey)
    {
        var budget = new Budget { Id = Guid.CreateVersion7(), UserId = category.UserId };
        budget.Update(category, limitCents, monthKey);
        return budget;
    }

    public void Update(Category category, long limitCents, string? monthKey)
    {
        if (category.Type != TransactionType.Expense)
        {
            throw new DomainException("category_type_mismatch", "Orçamentos só valem para categorias de despesa.");
        }

        CategoryId = category.Id;
        LimitCents = Money.RequirePositive(limitCents, "limite");
        Month = CalendarRules.RequireMonth(monthKey);
    }
}
