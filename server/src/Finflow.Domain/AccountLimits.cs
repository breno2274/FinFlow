namespace Finflow.Domain;

/// <summary>Tetos por conta, para uma pessoa so nao esgotar o banco gratuito.</summary>
public static class AccountLimits
{
    public const int Transactions = 5_000;
    public const int Categories = 100;
    public const int Budgets = 1_200;
    public const int Goals = 100;

    public static void Require(int count, int limit, string what)
    {
        if (count > limit)
        {
            throw new DomainException(
                "limit_reached",
                $"Cada conta guarda até {limit} {what}.",
                DomainErrorKind.Conflict);
        }
    }
}
