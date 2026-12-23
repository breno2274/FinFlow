namespace Finflow.Domain.Finance;

/// <summary>Valores sempre em centavos inteiros, para nenhuma soma perder precisao.</summary>
public static class Money
{
    /// <summary>Um bilhao de reais.</summary>
    public const long MaxCents = 100_000_000_000;

    public static long RequirePositive(long cents, string field) =>
        cents > 0
            ? RequireWithinLimit(cents, field)
            : throw new DomainException("amount_invalid", $"O campo {field} precisa ser maior que zero.");

    public static long RequireNotNegative(long cents, string field) =>
        cents >= 0
            ? RequireWithinLimit(cents, field)
            : throw new DomainException("amount_invalid", $"O campo {field} não pode ser negativo.");

    private static long RequireWithinLimit(long cents, string field) =>
        cents <= MaxCents
            ? cents
            : throw new DomainException("amount_too_high", $"O campo {field} passa do valor máximo aceito.");
}
