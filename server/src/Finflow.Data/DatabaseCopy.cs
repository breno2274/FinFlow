using System.IO.Compression;
using System.Text;
using System.Text.RegularExpressions;
using Npgsql;

namespace Finflow.Data;

/// <summary>
/// Copia de seguranca do banco em um arquivo .zip, com uma planilha CSV por tabela.
/// Os textos continuam cifrados: sem as chaves do servidor eles nao abrem.
/// </summary>
public static partial class DatabaseCopy
{
    // Na ordem em que podem ser gravadas. As sessoes ficam de fora: depois de restaurar, todos entram de novo
    private static readonly string[] Tables = ["users", "preferences", "categories", "transactions", "budgets", "goals"];

    public static async Task SaveAsync(string ownerConnection, string file, CancellationToken cancellationToken = default)
    {
        await using var connection = new NpgsqlConnection(ownerConnection);
        await connection.OpenAsync(cancellationToken);

        // Todas as tabelas sao lidas como estavam no mesmo instante
        await using var transaction = await connection.BeginTransactionAsync(System.Data.IsolationLevel.RepeatableRead, cancellationToken);

        // CreateNew: uma copia antiga nunca e sobrescrita por engano
        await using var output = new FileStream(file, FileMode.CreateNew, FileAccess.Write);
        await using var zip = new ZipArchive(output, ZipArchiveMode.Create);
        foreach (var table in Tables)
        {
            using var rows = await connection.BeginTextExportAsync($"COPY {table} TO STDOUT (FORMAT csv, HEADER)", cancellationToken);
            await using var entry = await zip.CreateEntry($"{table}.csv").OpenAsync(cancellationToken);
            await using var writer = new StreamWriter(entry, new UTF8Encoding(false));
            await CopyTextAsync(rows, writer, cancellationToken);
        }
    }

    /// <summary>Restaura em um banco ja preparado e sem nenhuma conta. Se algo falhar, nada fica gravado.</summary>
    public static async Task RestoreAsync(string ownerConnection, string file, CancellationToken cancellationToken = default)
    {
        await using var connection = new NpgsqlConnection(ownerConnection);
        await connection.OpenAsync(cancellationToken);
        await using var transaction = await connection.BeginTransactionAsync(cancellationToken);

        await using (var hasUsers = new NpgsqlCommand("SELECT EXISTS (SELECT 1 FROM users)", connection, transaction))
        {
            if (await hasUsers.ExecuteScalarAsync(cancellationToken) is true)
            {
                throw new InvalidOperationException("O banco de destino ja tem contas. Restaure em um banco vazio.");
            }
        }

        await using var zip = await ZipFile.OpenReadAsync(file, cancellationToken);
        foreach (var table in Tables)
        {
            var entry = zip.GetEntry($"{table}.csv") ?? throw new InvalidDataException($"A copia nao tem a tabela {table}.");
            using var reader = new StreamReader(await entry.OpenAsync(cancellationToken), Encoding.UTF8);

            // O cabecalho diz a ordem das colunas. Ele vem de um arquivo, entao so passa se for uma lista de nomes simples
            var columns = await reader.ReadLineAsync(cancellationToken) ?? "";
            if (!ColumnList().IsMatch(columns))
            {
                throw new InvalidDataException($"A tabela {table} da copia esta danificada.");
            }

            await using var writer = await connection.BeginTextImportAsync($"COPY {table} ({columns}) FROM STDIN (FORMAT csv)", cancellationToken);
            await CopyTextAsync(reader, writer, cancellationToken);
        }

        await transaction.CommitAsync(cancellationToken);
    }

    private static async Task CopyTextAsync(TextReader from, TextWriter to, CancellationToken cancellationToken)
    {
        var buffer = new char[16 * 1024];
        int read;
        while ((read = await from.ReadAsync(buffer, cancellationToken)) > 0)
        {
            await to.WriteAsync(buffer.AsMemory(0, read), cancellationToken);
        }
    }

    [GeneratedRegex("^[a-z_]+(,[a-z_]+)*$")]
    private static partial Regex ColumnList();
}
