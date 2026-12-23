namespace Finflow.Domain.Accounts;

public static class PasswordRules
{
    public const int MinLength = 10;

    /// <summary>O teto evita que senhas enormes ocupem o servidor.</summary>
    public const int MaxLength = 128;

    public static string Require(string? password, string email)
    {
        if (password is null || password.Length < MinLength)
        {
            throw new DomainException("password_short", $"A senha precisa ter pelo menos {MinLength} caracteres.");
        }

        if (password.Length > MaxLength)
        {
            throw new DomainException("password_long", $"A senha aceita até {MaxLength} caracteres.");
        }

        if (IsPredictable(password, email))
        {
            throw new DomainException("password_weak", "Escolha uma senha menos previsível: uma frase curta funciona bem.");
        }

        return password;
    }

    private static bool IsPredictable(string password, string email)
    {
        var localPart = email.Split('@')[0];
        return password.Distinct().Count() < 5
            || password.Contains("finflow", StringComparison.OrdinalIgnoreCase)
            || (localPart.Length >= 4 && password.Contains(localPart, StringComparison.OrdinalIgnoreCase))
            || IsSequence(password);
    }

    // 1234567890, abcdefghij e afins
    private static bool IsSequence(string password)
    {
        var steps = password.Zip(password.Skip(1), (a, b) => b - a).ToArray();
        return steps.Count(step => step is 1 or -1) >= steps.Length - 1;
    }
}
