using System.Globalization;

namespace Finflow.Domain.Finance;

public static class CalendarRules
{
    private static readonly DateOnly Earliest = new(1970, 1, 1);
    private static readonly DateOnly Latest = new(2199, 12, 31);

    public static DateOnly RequireDate(DateOnly date) =>
        date >= Earliest && date <= Latest
            ? date
            : throw new DomainException("date_invalid", "Informe uma data entre 1970 e 2199.");

    /// <summary>Converte a chave AAAA-MM no primeiro dia do mes.</summary>
    public static DateOnly RequireMonth(string? monthKey) =>
        DateOnly.TryParseExact(monthKey, "yyyy-MM", CultureInfo.InvariantCulture, DateTimeStyles.None, out var month)
            ? RequireDate(month)
            : throw new DomainException("month_invalid", "Informe o mês no formato AAAA-MM.");

    public static string ToMonthKey(DateOnly month) => month.ToString("yyyy-MM", CultureInfo.InvariantCulture);
}
