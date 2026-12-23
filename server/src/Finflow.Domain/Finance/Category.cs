namespace Finflow.Domain.Finance;

public sealed class Category : IOwned
{
    public const int NameMaxLength = 60;

    private Category()
    {
    }

    public Guid Id { get; private set; }

    public Guid UserId { get; private set; }

    public string Name { get; private set; } = "";

    public TransactionType Type { get; private set; }

    public string Color { get; private set; } = "";

    public static Category Create(Guid userId, string? name, TransactionType type, string? color) => new()
    {
        Id = Guid.CreateVersion7(),
        UserId = userId,
        Name = Text.Require(name, "nome da categoria", NameMaxLength),
        Type = type,
        Color = HexColor.Require(color)
    };

    /// <summary>Trocar o tipo de uma categoria em uso deixaria despesas dentro de uma categoria de receita.</summary>
    public void Update(string? name, TransactionType type, string? color, bool isInUse)
    {
        if (type != Type && isInUse)
        {
            throw new DomainException(
                "category_in_use",
                "Esta categoria já tem registros, então o tipo dela não pode mudar.",
                DomainErrorKind.Conflict);
        }

        Name = Text.Require(name, "nome da categoria", NameMaxLength);
        Type = type;
        Color = HexColor.Require(color);
    }

    public bool HasSameNameAs(string? name, TransactionType type) =>
        Type == type && string.Equals(Name, name?.Trim(), StringComparison.OrdinalIgnoreCase);

    /// <summary>Categorias de uma conta nova, iguais as da demonstracao.</summary>
    public static IReadOnlyList<Category> Defaults(Guid userId) =>
    [
        Create(userId, "Salário", TransactionType.Income, "#329B76"),
        Create(userId, "Bônus e Prêmios", TransactionType.Income, "#76B8B2"),
        Create(userId, "Investimentos", TransactionType.Income, "#6E9BD9"),
        Create(userId, "Outras entradas", TransactionType.Income, "#A9DDBA"),
        Create(userId, "Moradia", TransactionType.Expense, "#4D9690"),
        Create(userId, "Alimentação", TransactionType.Expense, "#76B8B2"),
        Create(userId, "Transporte", TransactionType.Expense, "#6E9BD9"),
        Create(userId, "Saúde", TransactionType.Expense, "#D96868"),
        Create(userId, "Lazer", TransactionType.Expense, "#E5A83B")
    ];
}
