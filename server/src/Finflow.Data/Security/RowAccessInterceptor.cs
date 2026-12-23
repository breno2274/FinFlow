using System.Data.Common;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace Finflow.Data.Security;

/// <summary>
/// A cada conexao aberta, informa ao banco de quem e o pedido. Na primeira, confere se o usuario do banco
/// esta mesmo sujeito ao isolamento por linha e recusa trabalhar se nao estiver.
/// </summary>
public sealed class RowAccessInterceptor : DbConnectionInterceptor
{
    private const string IdentifySql =
        "SELECT set_config('app.user_id', @user_id, false), set_config('app.lookup_key', @lookup_key, false)";

    // Verdadeiro se o usuario ignora o isolamento ou se alguma tabela ficou sem ele
    private const string EscapesIsolationSql =
        """
        SELECT r.rolsuper OR r.rolbypassrls OR EXISTS (
            SELECT 1
            FROM pg_class t
            JOIN pg_namespace n ON n.oid = t.relnamespace
            WHERE n.nspname = 'public'
              AND t.relkind IN ('r', 'p')
              AND t.relname <> '__EFMigrationsHistory'
              AND (NOT t.relrowsecurity OR pg_has_role(r.oid, t.relowner, 'MEMBER')))
        FROM pg_roles r
        WHERE r.rolname = current_user
        """;

    private volatile bool _isolationConfirmed;

    public override void ConnectionOpened(DbConnection connection, ConnectionEndEventData eventData) =>
        throw new NotSupportedException("Use apenas operacoes assincronas com o banco.");

    public override async Task ConnectionOpenedAsync(
        DbConnection connection,
        ConnectionEndEventData eventData,
        CancellationToken cancellationToken = default)
    {
        var access = ((FinflowDbContext)eventData.Context!).Access;

        if (!_isolationConfirmed)
        {
            await using var check = connection.CreateCommand();
            check.CommandText = EscapesIsolationSql;
            if (await check.ExecuteScalarAsync(cancellationToken) is not false)
            {
                throw new InvalidOperationException(
                    "O usuario do banco escapa do isolamento por linha. Use o usuario restrito criado pelo Finflow.DbSetup.");
            }

            _isolationConfirmed = true;
        }

        await using var identify = connection.CreateCommand();
        identify.CommandText = IdentifySql;
        AddParameter(identify, "user_id", access.UserId?.ToString() ?? "");
        AddParameter(identify, "lookup_key", access.LookupKey is { } key ? Convert.ToHexStringLower(key) : "");
        await identify.ExecuteNonQueryAsync(cancellationToken);
    }

    private static void AddParameter(DbCommand command, string name, string value)
    {
        var parameter = command.CreateParameter();
        parameter.ParameterName = name;
        parameter.Value = value;
        command.Parameters.Add(parameter);
    }
}
