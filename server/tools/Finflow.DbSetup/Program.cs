using Finflow.Data;
using Npgsql;

// Uso: preparar | copiar <arquivo.zip> | restaurar <arquivo.zip>
// FINFLOW_DB_APP_PASSWORD so e preciso na primeira vez ou para trocar a senha do usuario restrito.
// Os segredos chegam por variaveis de ambiente: argumentos ficam visiveis na lista de processos.
var owner = Environment.GetEnvironmentVariable("FINFLOW_DB_OWNER");
var appPassword = Environment.GetEnvironmentVariable("FINFLOW_DB_APP_PASSWORD");

if (string.IsNullOrWhiteSpace(owner))
{
    return Explain("Defina FINFLOW_DB_OWNER.");
}

try
{
    var connection = ConnectionSettings.Secure(owner);
    switch (args)
    {
        case ["preparar"]:
            await DatabaseSetup.RunAsync(connection, appPassword);
            Console.WriteLine("Banco pronto: migracoes aplicadas e usuario restrito configurado.");
            return 0;

        case ["copiar", var file]:
            await DatabaseCopy.SaveAsync(connection, file);
            Console.WriteLine($"Copia salva em {file}");
            return 0;

        case ["restaurar", var file]:
            await DatabaseCopy.RestoreAsync(connection, file);
            Console.WriteLine("Copia restaurada.");
            return 0;

        default:
            return Explain("Uso: preparar | copiar <arquivo.zip> | restaurar <arquivo.zip>");
    }
}
catch (Exception error) when (error is NpgsqlException or TimeoutException)
{
    // So o tipo e o codigo: a mensagem completa pode citar o endereco do banco ou dados gravados
    return Explain($"Falhou: {error.GetType().Name} {(error as PostgresException)?.SqlState}");
}
catch (Exception error) when (error is ArgumentException or InvalidOperationException or InvalidDataException or IOException)
{
    return Explain(error.Message);
}

static int Explain(string message)
{
    Console.Error.WriteLine(message);
    return 1;
}
