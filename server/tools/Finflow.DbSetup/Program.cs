using Finflow.Data;
using Npgsql;

// Os segredos chegam por variaveis de ambiente: argumentos ficam visiveis na lista de processos.
var owner = Environment.GetEnvironmentVariable("FINFLOW_DB_OWNER");
var appPassword = Environment.GetEnvironmentVariable("FINFLOW_DB_APP_PASSWORD");

if (string.IsNullOrWhiteSpace(owner) || string.IsNullOrWhiteSpace(appPassword))
{
    Console.Error.WriteLine("Defina FINFLOW_DB_OWNER e FINFLOW_DB_APP_PASSWORD.");
    return 2;
}

try
{
    await DatabaseSetup.RunAsync(ConnectionSettings.Secure(owner), appPassword);
    Console.WriteLine("Banco pronto: migracoes aplicadas e usuario restrito configurado.");
    return 0;
}
catch (Exception error) when (error is NpgsqlException or ArgumentException or TimeoutException)
{
    // So o tipo e o codigo: a mensagem completa pode citar o endereco do banco
    Console.Error.WriteLine($"Falhou: {error.GetType().Name} {(error as PostgresException)?.SqlState}");
    return 1;
}
