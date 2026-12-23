namespace Finflow.Domain.Accounts;

public sealed class Session
{
    /// <summary>Sem uso por este tempo, a sessao acaba.</summary>
    public static readonly TimeSpan IdleLimit = TimeSpan.FromDays(7);

    /// <summary>Mesmo em uso, a pessoa precisa entrar de novo depois deste tempo.</summary>
    public static readonly TimeSpan TotalLimit = TimeSpan.FromDays(30);

    private static readonly TimeSpan TouchInterval = TimeSpan.FromHours(1);

    private Session()
    {
    }

    /// <summary>Resumo do codigo que esta no cookie. O codigo em si nunca e guardado.</summary>
    public byte[] TokenHash { get; private set; } = [];

    public Guid UserId { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset LastSeenAt { get; private set; }

    public DateTimeOffset ExpiresAt { get; private set; }

    public static Session Start(Guid userId, byte[] tokenHash, DateTimeOffset now) => new()
    {
        TokenHash = tokenHash,
        UserId = userId,
        CreatedAt = now,
        LastSeenAt = now,
        ExpiresAt = now + TotalLimit
    };

    public bool IsActive(DateTimeOffset now) => now < ExpiresAt && now < LastSeenAt + IdleLimit;

    /// <summary>Anota o uso no maximo uma vez por hora, para nao gravar no banco a cada pedido.</summary>
    public bool Touch(DateTimeOffset now)
    {
        if (now < LastSeenAt + TouchInterval)
        {
            return false;
        }

        LastSeenAt = now;
        return true;
    }
}
