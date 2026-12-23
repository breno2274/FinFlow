namespace Finflow.Domain.Finance;

public sealed record TransactionDetails(
    string? Description,
    long AmountCents,
    TransactionType Type,
    DateOnly Date,
    string? Notes);

public sealed class Transaction : IOwned
{
    public const int DescriptionMaxLength = 120;
    public const int NotesMaxLength = 500;
    public const int DescriptionMaxDigits = 5;

    private Transaction()
    {
    }

    public Guid Id { get; private set; }

    public Guid UserId { get; private set; }

    public Guid CategoryId { get; private set; }

    public string Description { get; private set; } = "";

    public string? Notes { get; private set; }

    public long AmountCents { get; private set; }

    public TransactionType Type { get; private set; }

    public DateOnly Date { get; private set; }

    public static Transaction Create(Category category, TransactionDetails details)
    {
        RequireFewDigits(details.Description);
        return Import(category, details, Guid.CreateVersion7());
    }

    /// <summary>Backups antigos podem ter mais digitos na descricao, entao so essa regra e dispensada.</summary>
    public static Transaction Import(Category category, TransactionDetails details, Guid id)
    {
        var transaction = new Transaction { Id = id, UserId = category.UserId };
        transaction.Apply(category, details);
        return transaction;
    }

    public void Update(Category category, TransactionDetails details)
    {
        RequireFewDigits(details.Description);
        Apply(category, details);
    }

    private void Apply(Category category, TransactionDetails details)
    {
        if (category.Type != details.Type)
        {
            throw new DomainException("category_type_mismatch", "A categoria escolhida é de outro tipo de movimentação.");
        }

        CategoryId = category.Id;
        Description = Text.Require(details.Description, "descrição", DescriptionMaxLength);
        Notes = Text.Optional(details.Notes, "observações", NotesMaxLength, allowLineBreaks: true);
        AmountCents = Money.RequirePositive(details.AmountCents, "valor");
        Type = details.Type;
        Date = CalendarRules.RequireDate(details.Date);
    }

    // Evita que numeros de cartao e de documentos sejam guardados na descricao
    private static void RequireFewDigits(string? description)
    {
        if (description?.Count(char.IsDigit) > DescriptionMaxDigits)
        {
            throw new DomainException(
                "description_digits",
                $"A descrição pode conter no máximo {DescriptionMaxDigits} dígitos numéricos.");
        }
    }
}
