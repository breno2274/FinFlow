using System.Collections.Concurrent;
using System.Security.Cryptography;
using Finflow.Api.Security;
using Finflow.Data;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Npgsql;

[assembly: AssemblyFixture(typeof(Finflow.Api.Tests.ServerFixture))]

namespace Finflow.Api.Tests;

/// <summary>
/// Servidor completo ligado a um PostgreSQL de verdade, com o mesmo usuario restrito da producao.
/// O endereco do banco vem de FINFLOW_TEST_DB (npm run testar:servidor cuida disso).
/// </summary>
public sealed class ServerFixture : IAsyncLifetime
{
    public const string SiteOrigin = "https://site.teste";
    public const string LeakedPassword = "senha-que-ja-vazou-77";

    public static readonly string EdgeSecret = RandomNumberGenerator.GetHexString(48);

    private readonly string _database = $"finflow_{Guid.NewGuid():N}";
    private readonly string _appPassword = RandomNumberGenerator.GetHexString(48);
    private NpgsqlDataSource? _server;

    /// <summary>Acesso de dono, so para os testes olharem o banco por dentro.</summary>
    public NpgsqlDataSource Owner { get; private set; } = null!;

    public string AppConnection { get; private set; } = "";

    public string OwnerConnection { get; private set; } = "";

    internal ServerFactory Factory { get; private set; } = null!;

    public async ValueTask InitializeAsync()
    {
        var address = Environment.GetEnvironmentVariable("FINFLOW_TEST_DB")
            ?? throw new InvalidOperationException("Rode os testes com: npm run testar:servidor");

        var settings = new NpgsqlConnectionStringBuilder(ConnectionSettings.Secure(address));
        _server = NpgsqlDataSource.Create(settings.ConnectionString);
        await using (var create = _server.CreateCommand($"CREATE DATABASE {_database}"))
        {
            await create.ExecuteNonQueryAsync();
        }

        settings.Database = _database;
        OwnerConnection = settings.ConnectionString;
        await DatabaseSetup.RunAsync(OwnerConnection, _appPassword);
        Owner = NpgsqlDataSource.Create(OwnerConnection);

        settings.Username = DatabaseSetup.AppRole;
        settings.Password = _appPassword;
        AppConnection = settings.ConnectionString;
        Factory = CreateFactory();
    }

    internal ServerFactory CreateFactory(string? connection = null, int maxAccounts = 10_000) =>
        new(connection ?? AppConnection, maxAccounts);

    internal ApiClient CreateClient() => new(Factory);

    /// <summary>Cria uma conta nova e devolve o navegador ja conectado nela.</summary>
    internal async Task<ApiClient> SignUpAsync()
    {
        var client = CreateClient();
        await client.RegisterAsync();
        return client;
    }

    public async Task<T?> QueryAsync<T>(string sql, params object[] values)
    {
        await using var command = Owner.CreateCommand(sql);
        foreach (var value in values)
        {
            command.Parameters.AddWithValue(value);
        }

        return await command.ExecuteScalarAsync() is T result ? result : default;
    }

    public async ValueTask DisposeAsync()
    {
        if (Factory is not null)
        {
            await Factory.DisposeAsync();
        }

        if (Owner is not null)
        {
            await Owner.DisposeAsync();
        }

        if (_server is not null)
        {
            await using (var drop = _server.CreateCommand($"DROP DATABASE IF EXISTS {_database} WITH (FORCE)"))
            {
                await drop.ExecuteNonQueryAsync();
            }

            await _server.DisposeAsync();
        }
    }
}

internal sealed class ServerFactory(string connection, int maxAccounts) : WebApplicationFactory<Program>
{
    // As mesmas chaves em todos os servidores do teste, porque o modelo do EF e reaproveitado entre eles
    private static readonly string EncryptionKey = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32));
    private static readonly string EmailKey = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32));

    public LogCollector Logs { get; } = new();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Production");
        builder.UseSetting("Database:Url", connection);
        builder.UseSetting("Encryption:Keys:1", EncryptionKey);
        builder.UseSetting("Encryption:EmailKey", EmailKey);
        builder.UseSetting("Edge:Secret", ServerFixture.EdgeSecret);
        builder.UseSetting("Site:Origin", ServerFixture.SiteOrigin);
        builder.UseSetting("Accounts:Max", $"{maxAccounts}");
        builder.ConfigureLogging(logging => logging.AddProvider(Logs));
        builder.ConfigureTestServices(services =>
            services.AddSingleton<IBreachedPasswords, FakeBreachedPasswords>());
    }

    private sealed class FakeBreachedPasswords : IBreachedPasswords
    {
        public Task<bool> ContainsAsync(string password, CancellationToken cancellationToken) =>
            Task.FromResult(password == ServerFixture.LeakedPassword);
    }
}

internal sealed class LogCollector : ILoggerProvider, ILogger
{
    private readonly ConcurrentQueue<string> _lines = new();

    public string Text => string.Join('\n', _lines);

    public ILogger CreateLogger(string categoryName) => this;

    public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;

    public bool IsEnabled(LogLevel logLevel) => true;

    public void Log<TState>(
        LogLevel logLevel,
        EventId eventId,
        TState state,
        Exception? exception,
        Func<TState, Exception?, string> formatter) =>
        _lines.Enqueue($"{formatter(state, exception)} {exception}");

    public void Dispose()
    {
    }
}
