using System.Text.RegularExpressions;

namespace Finflow.Domain.Accounts;

public static partial class EmailAddress
{
    public const int MaxLength = 254;

    /// <summary>Deixa o e-mail em um formato unico, para a mesma pessoa nao criar duas contas por engano.</summary>
    public static string Require(string? value)
    {
        var email = value?.Trim().ToLowerInvariant() ?? "";
        if (email.Length > MaxLength || !Shape().IsMatch(email))
        {
            throw new DomainException("email_invalid", "Informe um e-mail válido.");
        }

        return email;
    }

    [GeneratedRegex(@"^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+\z",
        RegexOptions.None, matchTimeoutMilliseconds: 200)]
    private static partial Regex Shape();
}
