using Finflow.Domain;
using Finflow.Domain.Finance;

namespace Finflow.Domain.Tests;

public class FinanceRulesTests
{
    private static readonly Guid UserId = Guid.NewGuid();
    private static readonly DateOnly Date = new(2026, 12, 23);

    private static readonly Category Food = Category.Create(UserId, "Alimentação", TransactionType.Expense, "#76b8b2");
    private static readonly Category Salary = Category.Create(UserId, "Salário", TransactionType.Income, "#329B76");

    [Fact]
    public void Lancamento_herda_o_dono_da_categoria()
    {
        var transaction = Transaction.Create(Food, Expense());

        Assert.Equal(UserId, transaction.UserId);
        Assert.Equal(Food.Id, transaction.CategoryId);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    [InlineData(Money.MaxCents + 1)]
    [InlineData(long.MaxValue)]
    public void Lancamento_recusa_valor_fora_da_faixa(long cents) =>
        AssertRule("amount", () => Transaction.Create(Food, Expense() with { AmountCents = cents }));

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void Lancamento_exige_descricao(string? description) =>
        AssertRule("text_required", () => Transaction.Create(Food, Expense() with { Description = description }));

    [Fact]
    public void Descricao_recusa_numeros_longos_como_os_de_cartao()
    {
        AssertRule("description_digits", () => Transaction.Create(Food, Expense() with { Description = "Cartão 123456" }));
        Assert.Equal("Parcela 12345", Transaction.Create(Food, Expense() with { Description = "Parcela 12345" }).Description);
    }

    [Theory]
    [InlineData("nulo \0 aqui")]
    [InlineData("quebra\nde linha")]
    public void Descricao_recusa_caracteres_de_controle(string description) =>
        AssertRule("text_invalid", () => Transaction.Create(Food, Expense() with { Description = description }));

    // Montado na hora: o compilador trocaria a metade solta por outro caractere
    [Fact]
    public void Descricao_recusa_metade_de_emoji() =>
        AssertRule("text_invalid", () => Transaction.Create(Food, Expense() with { Description = "Pão " + (char)0xD83E }));

    [Fact]
    public void Textos_aceitam_acentos_emoji_e_observacoes_com_varias_linhas()
    {
        var transaction = Transaction.Create(Food, Expense() with { Description = " Pão 🥖 ", Notes = "um\ndois" });

        Assert.Equal("Pão 🥖", transaction.Description);
        Assert.Equal("um\ndois", transaction.Notes);
    }

    [Fact]
    public void Lancamento_recusa_categoria_de_outro_tipo() =>
        AssertRule("category_type_mismatch", () => Transaction.Create(Salary, Expense()));

    [Theory]
    [InlineData("1900-01-01")]
    [InlineData("2200-01-01")]
    public void Lancamento_recusa_data_absurda(string date) =>
        AssertRule("date_invalid", () => Transaction.Create(Food, Expense() with { Date = DateOnly.Parse(date, null) }));

    [Fact]
    public void Orcamento_so_vale_para_despesas_e_mes_valido()
    {
        AssertRule("category_type_mismatch", () => Budget.Create(Salary, 100, "2026-12"));
        AssertRule("month_invalid", () => Budget.Create(Food, 100, "2026-13"));
        AssertRule("month_invalid", () => Budget.Create(Food, 100, null));
        Assert.Equal(new DateOnly(2026, 12, 1), Budget.Create(Food, 100, "2026-12").Month);
    }

    [Fact]
    public void Aporte_soma_e_nunca_passa_do_limite()
    {
        var goal = Goal.Create(UserId, new GoalDetails("Viagem", 500_000, 1_000, null, "#76B8B2"));

        goal.Contribute(250);
        Assert.Equal(1_250, goal.CurrentCents);

        AssertRule("amount", () => goal.Contribute(0));
        AssertRule("amount", () => goal.Contribute(-500));
        AssertRule("amount", () => goal.Contribute(Money.MaxCents));
        Assert.Equal(1_250, goal.CurrentCents);
    }

    [Fact]
    public void Categoria_em_uso_nao_troca_de_tipo()
    {
        var category = Category.Create(UserId, "Freela", TransactionType.Income, "#112233");

        AssertRule("category_in_use", () => category.Update("Freela", TransactionType.Expense, "#112233", isInUse: true));
        category.Update("Projetos", TransactionType.Income, "#445566", isInUse: true);
        Assert.Equal("Projetos", category.Name);
    }

    [Theory]
    [InlineData("vermelho")]
    [InlineData("#12345")]
    [InlineData("#12345G")]
    [InlineData("url(//x)")]
    [InlineData(null)]
    public void Cor_aceita_apenas_hexadecimal(string? color) =>
        AssertRule("color_invalid", () => Category.Create(UserId, "Teste", TransactionType.Expense, color));

    private static TransactionDetails Expense() => new("Mercado", 1_990, TransactionType.Expense, Date, null);

    private static void AssertRule(string codePrefix, Action action) =>
        Assert.StartsWith(codePrefix, Assert.Throws<DomainException>(action).Code, StringComparison.Ordinal);
}
