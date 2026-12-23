namespace Finflow.Domain.Finance;

public sealed record GoalDetails(
    string? Name,
    long TargetCents,
    long CurrentCents,
    DateOnly? TargetDate,
    string? Color);

public sealed class Goal : IOwned
{
    public const int NameMaxLength = 80;

    private Goal()
    {
    }

    public Guid Id { get; private set; }

    public Guid UserId { get; private set; }

    public string Name { get; private set; } = "";

    public long TargetCents { get; private set; }

    public long CurrentCents { get; private set; }

    public DateOnly? TargetDate { get; private set; }

    public string Color { get; private set; } = "";

    public static Goal Create(Guid userId, GoalDetails details)
    {
        var goal = new Goal { Id = Guid.CreateVersion7(), UserId = userId };
        goal.Update(details);
        return goal;
    }

    public void Update(GoalDetails details)
    {
        Name = Text.Require(details.Name, "nome da meta", NameMaxLength);
        TargetCents = Money.RequirePositive(details.TargetCents, "valor pretendido");
        CurrentCents = Money.RequireNotNegative(details.CurrentCents, "valor guardado");
        TargetDate = details.TargetDate is { } date ? CalendarRules.RequireDate(date) : null;
        Color = HexColor.Require(details.Color);
    }

    public void Contribute(long amountCents)
    {
        Money.RequirePositive(amountCents, "aporte");
        CurrentCents = Money.RequireNotNegative(CurrentCents + amountCents, "valor guardado");
    }
}
