namespace Finflow.Domain.Accounts;

public sealed class User
{
    public const int NameMaxLength = 60;

    private User()
    {
    }

    public Guid Id { get; private set; }

    /// <summary>Resumo com chave do e-mail: permite procurar a conta sem guardar o endereco legivel.</summary>
    public byte[] EmailHash { get; private set; } = [];

    public string Email { get; private set; } = "";

    public string Name { get; private set; } = "";

    public string PasswordHash { get; private set; } = "";

    /// <summary>Resumo do codigo de recuperacao. Nulo em contas que ainda nao criaram um.</summary>
    public string? RecoveryHash { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public static User Create(string email, byte[] emailHash, string? name, DateTimeOffset now) => new()
    {
        Id = Guid.CreateVersion7(),
        Email = email,
        EmailHash = emailHash,
        Name = Text.Require(name, "nome", NameMaxLength),
        CreatedAt = now
    };

    public void SetPasswordHash(string passwordHash) => PasswordHash = passwordHash;

    public void SetRecoveryHash(string recoveryHash) => RecoveryHash = recoveryHash;

    public void Rename(string? name) => Name = Text.Require(name, "nome", NameMaxLength);
}
