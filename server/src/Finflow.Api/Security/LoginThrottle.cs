using System.Threading.RateLimiting;
using Finflow.Domain;

namespace Finflow.Api.Security;

/// <summary>Cada tipo de tentativa tem a sua contagem: quem errou a senha varias vezes ainda pode recuperar a conta.</summary>
internal enum SecretKind
{
    Password,
    RecoveryCode
}

/// <summary>
/// Freia tentativas de senha e de codigo de recuperacao contra uma mesma conta. O limite mais apertado vale para o par conta e endereco,
/// para que um atacante nao consiga trancar a pessoa do lado de fora com poucas tentativas.
/// </summary>
internal sealed class LoginThrottle : IDisposable
{
    private readonly PartitionedRateLimiter<string> _perAccountAndAddress = Create(permits: 8, TimeSpan.FromMinutes(15));
    private readonly PartitionedRateLimiter<string> _perAccount = Create(permits: 60, TimeSpan.FromHours(1));

    public void Register(byte[] emailHash, HttpContext context, SecretKind kind = SecretKind.Password)
    {
        var account = $"{kind}|{Convert.ToHexStringLower(emailHash)}";
        using var near = _perAccountAndAddress.AttemptAcquire($"{account}|{ClientAddress.PartitionKey(context)}");
        using var wide = near.IsAcquired ? _perAccount.AttemptAcquire(account) : null;
        if (wide is not { IsAcquired: true })
        {
            throw new DomainException(
                "too_many_attempts",
                "Muitas tentativas seguidas. Espere alguns minutos e tente de novo.",
                DomainErrorKind.TooMany);
        }
    }

    public void Dispose()
    {
        _perAccountAndAddress.Dispose();
        _perAccount.Dispose();
    }

    private static PartitionedRateLimiter<string> Create(int permits, TimeSpan window) =>
        PartitionedRateLimiter.Create<string, string>(key =>
            RateLimitPartition.GetSlidingWindowLimiter(key, _ => new SlidingWindowRateLimiterOptions
            {
                PermitLimit = permits,
                Window = window,
                SegmentsPerWindow = 5,
                QueueLimit = 0
            }));
}
