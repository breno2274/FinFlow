using Finflow.Data;
using Npgsql;

namespace Finflow.Api.Tests;

/// <summary>
/// Conversa direto com o PostgreSQL usando o usuario da API, sem nenhum filtro do codigo:
/// o que segura os dados aqui e so o banco.
/// </summary>
public class RowLevelSecurityTests(ServerFixture server)
{
    private static readonly string[] Tables =
        ["users", "sessions", "preferences", "categories", "transactions", "budgets", "goals"];

    [Fact]
    public async Task Sem_identificacao_nenhuma_linha_aparece()
    {
        await (await server.SignUpAsync()).AddTransactionAsync();
        await using var app = NpgsqlDataSource.Create(server.AppConnection);

        foreach (var table in Tables)
        {
            await using var count = app.CreateCommand($"SELECT count(*) FROM {table}");
            Assert.Equal(0L, await count.ExecuteScalarAsync(TestContext.Current.CancellationToken));
        }
    }

    [Fact]
    public async Task Identificada_a_pessoa_so_ve_e_altera_o_que_e_dela()
    {
        var victim = await UserAsync();
        var attacker = await UserAsync();
        await using var app = await OpenAsAsync(attacker.Id);

        Assert.Equal(9L, await ScalarAsync(app, "SELECT count(*) FROM categories"));
        Assert.Equal(1L, await ScalarAsync(app, "SELECT count(*) FROM users"));
        Assert.Equal(0, await ExecuteAsync(app, $"UPDATE categories SET color = '#000000' WHERE user_id = '{victim.Id}'"));
        Assert.Equal(0, await ExecuteAsync(app, $"DELETE FROM categories WHERE user_id = '{victim.Id}'"));
        Assert.Equal(0, await ExecuteAsync(app, $"DELETE FROM users WHERE id = '{victim.Id}'"));
    }

    [Fact]
    public async Task O_banco_recusa_gravar_em_nome_de_outra_pessoa()
    {
        var victim = await UserAsync();
        var attacker = await UserAsync();
        await using var app = await OpenAsAsync(attacker.Id);

        await AssertRefusedAsync(app, PostgresErrorCodes.InsufficientPrivilege,
            $"INSERT INTO goals (id, user_id, name_cipher, target_cents, current_cents, color) VALUES (gen_random_uuid(), '{victim.Id}', '', 1, 0, '#000000')");
        await AssertRefusedAsync(app, PostgresErrorCodes.InsufficientPrivilege,
            $"UPDATE categories SET user_id = '{victim.Id}'");

        // Registro proprio apontando para a categoria alheia: quem recusa e a chave composta
        await AssertRefusedAsync(app, PostgresErrorCodes.ForeignKeyViolation,
            $"INSERT INTO budgets (id, user_id, category_id, limit_cents, month) VALUES (gen_random_uuid(), '{attacker.Id}', '{victim.CategoryId}', 1, '2026-12-01')");
    }

    [Theory]
    [InlineData("CREATE TABLE invasao (id int)")]
    [InlineData("ALTER TABLE users DISABLE ROW LEVEL SECURITY")]
    [InlineData("DROP TABLE goals")]
    [InlineData("TRUNCATE transactions")]
    [InlineData("SET ROLE finflow_owner")]
    [InlineData("UPDATE users SET email_hash = ''")]
    [InlineData("UPDATE users SET created_at = now()")]
    [InlineData("SELECT * FROM \"__EFMigrationsHistory\"")]
    public async Task O_usuario_da_api_nao_tem_poder_de_administrador(string sql)
    {
        await using var app = await OpenAsAsync((await UserAsync()).Id);
        await AssertRefusedAsync(app, PostgresErrorCodes.InsufficientPrivilege, sql);
    }

    [Fact]
    public async Task Toda_tabela_do_banco_tem_isolamento()
    {
        var unprotected = await server.QueryAsync<string>(
            """
            SELECT string_agg(relname, ', ') FROM pg_class
            WHERE relnamespace = 'public'::regnamespace AND relkind IN ('r', 'p')
              AND NOT relrowsecurity AND relname <> '__EFMigrationsHistory'
            """);

        Assert.Null(unprotected);
    }

    [Fact]
    public async Task A_api_se_recusa_a_trabalhar_com_o_usuario_dono_do_banco()
    {
        await using var factory = server.CreateFactory(server.OwnerConnection);
        var client = new ApiClient(factory);

        await ApiClient.FailsAsync(await client.LoginAsync(), System.Net.HttpStatusCode.InternalServerError, "unexpected");
        Assert.Contains("InvalidOperationException", factory.Logs.Text, StringComparison.Ordinal);
    }

    [Fact]
    public async Task Preparar_o_banco_de_novo_nao_estraga_nada()
    {
        var existing = await UserAsync();
        var password = new NpgsqlConnectionStringBuilder(server.AppConnection).Password!;

        await DatabaseSetup.RunAsync(server.OwnerConnection, password, TestContext.Current.CancellationToken);

        Assert.Equal(1L, await server.QueryAsync<long>("SELECT count(*) FROM users WHERE id = $1", existing.Id));
        await Assert.ThrowsAsync<ArgumentException>(() => DatabaseSetup.RunAsync(
            server.OwnerConnection, "x'; DROP TABLE users; --", TestContext.Current.CancellationToken));
    }

    private async Task<(Guid Id, Guid CategoryId)> UserAsync()
    {
        var categoryId = Guid.Parse(await (await server.SignUpAsync()).CategoryIdAsync());
        return (await server.QueryAsync<Guid>("SELECT user_id FROM categories WHERE id = $1", categoryId), categoryId);
    }

    private async Task<NpgsqlConnection> OpenAsAsync(Guid userId)
    {
        var connection = new NpgsqlConnection(server.AppConnection);
        await connection.OpenAsync();
        await ScalarAsync(connection, $"SELECT set_config('app.user_id', '{userId}', false)");
        return connection;
    }

    private static async Task<object?> ScalarAsync(NpgsqlConnection connection, string sql)
    {
        await using var command = new NpgsqlCommand(sql, connection);
        return await command.ExecuteScalarAsync();
    }

    private static async Task<int> ExecuteAsync(NpgsqlConnection connection, string sql)
    {
        await using var command = new NpgsqlCommand(sql, connection);
        return await command.ExecuteNonQueryAsync();
    }

    private static async Task AssertRefusedAsync(NpgsqlConnection connection, string sqlState, string sql) =>
        Assert.Equal(sqlState, (await Assert.ThrowsAsync<PostgresException>(() => ExecuteAsync(connection, sql))).SqlState);
}
