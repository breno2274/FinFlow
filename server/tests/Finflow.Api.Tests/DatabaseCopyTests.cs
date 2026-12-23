using Finflow.Data;
using Npgsql;

namespace Finflow.Api.Tests;

public class DatabaseCopyTests(ServerFixture server)
{
    private static CancellationToken Cancellation => TestContext.Current.CancellationToken;

    [Fact]
    public async Task Copia_restaurada_em_outro_banco_abre_a_mesma_conta()
    {
        var client = await server.SignUpAsync();
        await client.AddTransactionAsync("Feira; \"orgânica\", de sábado");
        var before = (await client.DataAsync()).ToJsonString();

        var file = Path.Combine(Path.GetTempPath(), $"finflow-{Guid.NewGuid():N}.zip");
        var target = new NpgsqlConnectionStringBuilder(server.OwnerConnection) { Database = $"finflow_{Guid.NewGuid():N}" };
        await ExecuteAsync($"CREATE DATABASE {target.Database}");
        try
        {
            await DatabaseCopy.SaveAsync(server.OwnerConnection, file, Cancellation);
            await DatabaseSetup.RunAsync(target.ConnectionString, appPassword: null, Cancellation);
            await DatabaseCopy.RestoreAsync(target.ConnectionString, file, Cancellation);

            var restored = new NpgsqlConnectionStringBuilder(server.AppConnection) { Database = target.Database };
            await using var factory = server.CreateFactory(restored.ConnectionString);
            var visitor = new ApiClient(factory);
            var after = await ApiClient.OkAsync(await visitor.LoginAsync(client.Email, client.Password));
            Assert.Equal(before, after.ToJsonString());

            // Uma segunda restauracao por cima misturaria os dados
            await Assert.ThrowsAsync<InvalidOperationException>(() => DatabaseCopy.RestoreAsync(target.ConnectionString, file, Cancellation));
        }
        finally
        {
            File.Delete(file);
            await ExecuteAsync($"DROP DATABASE IF EXISTS {target.Database} WITH (FORCE)");
        }
    }

    [Fact]
    public async Task Copia_nao_sobrescreve_arquivo_que_ja_existe()
    {
        var file = Path.GetTempFileName();
        try
        {
            await Assert.ThrowsAsync<IOException>(() => DatabaseCopy.SaveAsync(server.OwnerConnection, file, Cancellation));
        }
        finally
        {
            File.Delete(file);
        }
    }

    [Theory]
    [InlineData("postgresql://dono:x@ep-abc-pooler.us-east-1.aws.neon.tech/finflow")]
    [InlineData("postgresql://dono:x@ep-abc-pooler.c-2.us-east-1.aws.neon.tech/finflow?sslmode=require")]
    public void Endereco_com_conexoes_compartilhadas_e_recusado(string address) =>
        Assert.Throws<ArgumentException>(() => ConnectionSettings.Secure(address));

    [Fact]
    public void Fora_desta_maquina_a_conexao_e_cifrada_e_o_certificado_conferido()
    {
        var settings = new NpgsqlConnectionStringBuilder(
            ConnectionSettings.Secure("postgresql://dono:x@ep-abc.us-east-1.aws.neon.tech/finflow?sslmode=disable"));
        Assert.Equal(SslMode.VerifyFull, settings.SslMode);
    }

    private async Task ExecuteAsync(string sql)
    {
        await using var command = server.Owner.CreateCommand(sql);
        await command.ExecuteNonQueryAsync(Cancellation);
    }
}
