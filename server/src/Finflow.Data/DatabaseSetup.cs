using System.Text.RegularExpressions;
using Finflow.Data.Security;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Finflow.Data;

/// <summary>
/// Prepara o banco com o usuario dono: aplica as migracoes e cria o usuario restrito que a API usa.
/// Pode ser executado quantas vezes for preciso.
/// </summary>
public static partial class DatabaseSetup
{
    public const string AppRole = "finflow_app";

    // Lista explicita: tabela nova so fica acessivel para a API quando alguem a incluir aqui
    private const string GrantsSql =
        $"""
        REVOKE ALL ON SCHEMA public FROM PUBLIC;
        REVOKE ALL ON ALL TABLES IN SCHEMA public FROM {AppRole};
        GRANT USAGE ON SCHEMA public TO {AppRole};

        GRANT SELECT, INSERT, DELETE ON users TO {AppRole};
        GRANT UPDATE (name_cipher, password_hash, recovery_hash) ON users TO {AppRole};
        GRANT SELECT, INSERT, DELETE ON sessions TO {AppRole};
        GRANT UPDATE (last_seen_at) ON sessions TO {AppRole};
        GRANT SELECT, INSERT, UPDATE ON preferences TO {AppRole};
        GRANT SELECT, INSERT, UPDATE, DELETE ON categories, transactions, budgets, goals TO {AppRole};

        GRANT EXECUTE ON FUNCTION count_accounts() TO {AppRole};
        GRANT EXECUTE ON FUNCTION remove_expired_sessions(timestamptz) TO {AppRole};

        ALTER ROLE {AppRole} SET statement_timeout = '15s';
        ALTER ROLE {AppRole} SET lock_timeout = '5s';
        ALTER ROLE {AppRole} SET idle_in_transaction_session_timeout = '15s';
        """;

    /// <param name="ownerConnection">Conexao com o usuario dono.</param>
    /// <param name="appPassword">Senha do usuario restrito. Vazia mantem a que ele ja tem.</param>
    /// <param name="cancellationToken">Cancela o preparo.</param>
    public static async Task RunAsync(string ownerConnection, string? appPassword, CancellationToken cancellationToken = default)
    {
        // A senha entra em um comando que nao aceita parametros, entao so passa se for inofensiva
        if (!string.IsNullOrEmpty(appPassword) && !SafePassword().IsMatch(appPassword))
        {
            throw new ArgumentException("A senha do usuario da API precisa ter de 32 a 128 letras e numeros.", nameof(appPassword));
        }

        await MigrateAsync(ownerConnection, cancellationToken);

        await using var source = NpgsqlDataSource.Create(ownerConnection);
        await using var exists = source.CreateCommand("SELECT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = $1)");
        exists.Parameters.AddWithValue(AppRole);
        var roleExists = await exists.ExecuteScalarAsync(cancellationToken) is true;
        if (!string.IsNullOrEmpty(appPassword))
        {
            await using var role = source.CreateCommand(
                $"{(roleExists ? "ALTER" : "CREATE")} ROLE {AppRole} WITH LOGIN PASSWORD '{appPassword}'");
            await role.ExecuteNonQueryAsync(cancellationToken);
        }
        else if (!roleExists)
        {
            throw new ArgumentException("O usuario da API ainda nao existe, entao a senha dele e obrigatoria.", nameof(appPassword));
        }

        await using var grants = source.CreateCommand(GrantsSql);
        await grants.ExecuteNonQueryAsync(cancellationToken);
    }

    private static async Task MigrateAsync(string ownerConnection, CancellationToken cancellationToken)
    {
        var options = new DbContextOptionsBuilder<FinflowDbContext>()
            .UseNpgsql(ownerConnection)
            .UseSnakeCaseNamingConvention()
            .Options;

        // As migracoes nao leem nem gravam textos cifrados, entao a chave aqui nao importa
        var cipher = new FieldCipher(new Dictionary<byte, byte[]> { [1] = new byte[32] }, 1);
        await using var db = new FinflowDbContext(options, new RowAccess(), cipher);
        await db.Database.MigrateAsync(cancellationToken);
    }

    [GeneratedRegex("^[A-Za-z0-9]{32,128}$")]
    private static partial Regex SafePassword();
}
