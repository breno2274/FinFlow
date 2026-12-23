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
        var transaction = new Transaction { Id = Guid.CreateVersion7(), UserId = category.UserId };
        transaction.Update(category, details);
        return transaction;
    }

    public void Update(Category category, TransactionDetails details)
    {
        RequireFewDigits(details.Description);
        if (category.Type != details.Type)
        {
            throw new DomainException("category_type_mismatch", "A categoria escolhida é de outro tipo: confira se é despesa ou receita.");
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
                $"Use no máximo {DescriptionMaxDigits} números na descrição, para não guardar dados de cartão ou documento.");
        }
    }
}
