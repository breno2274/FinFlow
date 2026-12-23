using Finflow.Data.Configurations;
using Finflow.Data.Security;
using Finflow.Domain;
using Finflow.Domain.Accounts;
using Finflow.Domain.Finance;
using Microsoft.EntityFrameworkCore;

namespace Finflow.Data;

public sealed class FinflowDbContext(
    DbContextOptions<FinflowDbContext> options,
    RowAccess access,
    FieldCipher cipher) : DbContext(options)
{
    public RowAccess Access { get; } = access;

    public DbSet<User> Users => Set<User>();

    public DbSet<Session> Sessions => Set<Session>();

    public DbSet<Preferences> Preferences => Set<Preferences>();

    public DbSet<Category> Categories => Set<Category>();

    public DbSet<Transaction> Transactions => Set<Transaction>();

    public DbSet<Budget> Budgets => Set<Budget>();

    public DbSet<Goal> Goals => Set<Goal>();

    // Lida a cada consulta pelos filtros abaixo
    private Guid? CurrentUserId => Access.UserId;

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfiguration(new UserConfiguration(cipher));
        modelBuilder.ApplyConfiguration(new SessionConfiguration());
        modelBuilder.ApplyConfiguration(new PreferencesConfiguration());
        modelBuilder.ApplyConfiguration(new CategoryConfiguration(cipher));
        modelBuilder.ApplyConfiguration(new TransactionConfiguration(cipher));
        modelBuilder.ApplyConfiguration(new BudgetConfiguration());
        modelBuilder.ApplyConfiguration(new GoalConfiguration(cipher));

        // Primeira camada do isolamento. A segunda sao as chaves compostas e a terceira, as politicas do PostgreSQL.
        modelBuilder.Entity<Preferences>().HasQueryFilter(row => row.UserId == CurrentUserId);
        modelBuilder.Entity<Category>().HasQueryFilter(row => row.UserId == CurrentUserId);
        modelBuilder.Entity<Transaction>().HasQueryFilter(row => row.UserId == CurrentUserId);
        modelBuilder.Entity<Budget>().HasQueryFilter(row => row.UserId == CurrentUserId);
        modelBuilder.Entity<Goal>().HasQueryFilter(row => row.UserId == CurrentUserId);
    }

    public override Task<int> SaveChangesAsync(
        bool acceptAllChangesOnSuccess,
        CancellationToken cancellationToken = default)
    {
        if (ChangeTracker.Entries<IOwned>().Any(entry => entry.Entity.UserId != CurrentUserId))
        {
            throw new InvalidOperationException("Tentativa de gravar um registro de outra pessoa.");
        }

        return base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);
    }

    public override int SaveChanges(bool acceptAllChangesOnSuccess) =>
        throw new NotSupportedException("Use SaveChangesAsync.");
}
