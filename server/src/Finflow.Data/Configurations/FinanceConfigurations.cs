using Finflow.Data.Security;
using Finflow.Domain.Accounts;
using Finflow.Domain.Finance;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Finflow.Data.Configurations;

internal sealed class CategoryConfiguration(FieldCipher cipher) : IEntityTypeConfiguration<Category>
{
    public void Configure(EntityTypeBuilder<Category> builder)
    {
        builder.ToTable("categories", table =>
            table.HasCheckConstraint("ck_categories_type", "type IN ('Income', 'Expense')"));
        builder.HasKey(category => category.Id);
        builder.Property(category => category.Id).ValueGeneratedNever();
        builder.Property(category => category.Name).IsEncrypted(cipher, "name");
        builder.Property(category => category.Type).HasConversion<string>();

        // Alvo das chaves estrangeiras compostas: ninguem aponta para a categoria de outra pessoa
        builder.HasAlternateKey(category => new { category.UserId, category.Id });
        builder.HasOne<User>().WithMany().HasForeignKey(category => category.UserId).OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class TransactionConfiguration(FieldCipher cipher) : IEntityTypeConfiguration<Transaction>
{
    public void Configure(EntityTypeBuilder<Transaction> builder)
    {
        builder.ToTable("transactions", table =>
        {
            table.HasCheckConstraint("ck_transactions_type", "type IN ('Income', 'Expense')");
            table.HasCheckConstraint("ck_transactions_amount", $"amount_cents BETWEEN 1 AND {Money.MaxCents}");
        });
        builder.HasKey(transaction => transaction.Id);
        builder.Property(transaction => transaction.Id).ValueGeneratedNever();
        builder.Property(transaction => transaction.Description).IsEncrypted(cipher, "description");
        builder.Property(transaction => transaction.Notes!).IsEncrypted(cipher, "notes").IsRequired(false);
        builder.Property(transaction => transaction.Type).HasConversion<string>();
        builder.HasIndex(transaction => new { transaction.UserId, transaction.Date });
        builder.HasOne<User>().WithMany().HasForeignKey(transaction => transaction.UserId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<Category>().WithMany()
            .HasForeignKey(transaction => new { transaction.UserId, transaction.CategoryId })
            .HasPrincipalKey(category => new { category.UserId, category.Id })
            .OnDelete(DeleteBehavior.NoAction);
    }
}

internal sealed class BudgetConfiguration : IEntityTypeConfiguration<Budget>
{
    public void Configure(EntityTypeBuilder<Budget> builder)
    {
        builder.ToTable("budgets", table =>
        {
            table.HasCheckConstraint("ck_budgets_limit", $"limit_cents BETWEEN 1 AND {Money.MaxCents}");
            table.HasCheckConstraint("ck_budgets_month", "EXTRACT(DAY FROM month) = 1");
        });
        builder.HasKey(budget => budget.Id);
        builder.Property(budget => budget.Id).ValueGeneratedNever();
        builder.HasIndex(budget => new { budget.UserId, budget.CategoryId, budget.Month }).IsUnique();
        builder.HasOne<User>().WithMany().HasForeignKey(budget => budget.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<Category>().WithMany()
            .HasForeignKey(budget => new { budget.UserId, budget.CategoryId })
            .HasPrincipalKey(category => new { category.UserId, category.Id })
            .OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class GoalConfiguration(FieldCipher cipher) : IEntityTypeConfiguration<Goal>
{
    public void Configure(EntityTypeBuilder<Goal> builder)
    {
        builder.ToTable("goals", table =>
        {
            table.HasCheckConstraint("ck_goals_target", $"target_cents BETWEEN 1 AND {Money.MaxCents}");
            table.HasCheckConstraint("ck_goals_current", $"current_cents BETWEEN 0 AND {Money.MaxCents}");
        });
        builder.HasKey(goal => goal.Id);
        builder.Property(goal => goal.Id).ValueGeneratedNever();
        builder.Property(goal => goal.Name).IsEncrypted(cipher, "name");
        builder.HasIndex(goal => goal.UserId);
        builder.HasOne<User>().WithMany().HasForeignKey(goal => goal.UserId).OnDelete(DeleteBehavior.Cascade);
    }
}
