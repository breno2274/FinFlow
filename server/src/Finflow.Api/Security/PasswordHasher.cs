using System.Globalization;
using System.Security.Cryptography;
using System.Threading.RateLimiting;
using Finflow.Domain;

namespace Finflow.Api.Security;

/// <summary>
/// Senhas com PBKDF2-HMAC-SHA512, sal unico e custo recomendado pela OWASP.
/// O calculo e pesado de proposito, entao poucos rodam ao mesmo tempo para o servidor nao travar.
/// </summary>
internal sealed class PasswordHasher : IDisposable
{
    private const string Scheme = "pbkdf2-sha512";
    private const int Iterations = 220_000;
    private const int SaltSize = 16;
    private const int HashSize = 32;

    private readonly ConcurrencyLimiter _slots = new(new ConcurrencyLimiterOptions
    {
        PermitLimit = 2,
        QueueLimit = 20,
        QueueProcessingOrder = QueueProcessingOrder.OldestFirst
    });

    // Conferida quando o e-mail nao existe, para a resposta demorar o mesmo tanto
    private readonly string _decoy = Format(RandomNumberGenerator.GetBytes(SaltSize), RandomNumberGenerator.GetBytes(HashSize));

    public async Task<string> HashAsync(string password, CancellationToken cancellationToken)
    {
        var salt = RandomNumberGenerator.GetBytes(SaltSize);
        return Format(salt, await DeriveAsync(password, salt, Iterations, cancellationToken));
    }

    public async Task<bool> VerifyAsync(string password, string? storedHash, CancellationToken cancellationToken)
    {
        var parts = (storedHash ?? _decoy).Split('$');
        if (parts.Length != 4 || parts[0] != Scheme)
        {
            throw new CryptographicException("Senha guardada em formato desconhecido.");
        }

        var iterations = int.Parse(parts[1], CultureInfo.InvariantCulture);
        var derived = await DeriveAsync(password, Convert.FromBase64String(parts[2]), iterations, cancellationToken);
        return CryptographicOperations.FixedTimeEquals(derived, Convert.FromBase64String(parts[3])) && storedHash is not null;
    }

    public void Dispose() => _slots.Dispose();

    private async Task<byte[]> DeriveAsync(string password, byte[] salt, int iterations, CancellationToken cancellationToken)
    {
        using var slot = await _slots.AcquireAsync(1, cancellationToken);
        if (!slot.IsAcquired)
        {
            throw new DomainException(
                "busy",
                "O servidor está ocupado. Tente de novo em instantes.",
                DomainErrorKind.Unavailable);
        }

        return await Task.Run(
            () => Rfc2898DeriveBytes.Pbkdf2(password, salt, iterations, HashAlgorithmName.SHA512, HashSize),
            cancellationToken);
    }

    private static string Format(byte[] salt, byte[] hash) => string.Create(
        CultureInfo.InvariantCulture,
        $"{Scheme}${Iterations}${Convert.ToBase64String(salt)}${Convert.ToBase64String(hash)}");
}
