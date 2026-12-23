using Npgsql;

namespace Finflow.Data;

public static class ConnectionSettings
{
    /// <summary>
    /// Aceita o endereco no formato dos provedores (postgresql://...) ou no do Npgsql e aplica as regras
    /// de seguranca: fora desta maquina, a conexao e sempre cifrada e o certificado e conferido.
    /// </summary>
    public static string Secure(string value)
    {
        var settings = value.StartsWith("postgres", StringComparison.OrdinalIgnoreCase) && value.Contains("://", StringComparison.Ordinal)
            ? FromUrl(new Uri(value))
            : new NpgsqlConnectionStringBuilder(value);

        // O isolamento por linha guarda quem esta usando a conexao. O endereco "-pooler" do Neon divide
        // uma conexao entre varios pedidos e misturaria as pessoas
        if (settings.Host?.Split('.')[0].EndsWith("-pooler", StringComparison.OrdinalIgnoreCase) == true)
        {
            throw new ArgumentException("Use o endereco direto do banco, sem \"-pooler\".", nameof(value));
        }

        settings.SslMode = settings.Host is "localhost" or "127.0.0.1" ? SslMode.Disable : SslMode.VerifyFull;
        settings.IncludeErrorDetail = false;
        settings.PersistSecurityInfo = false;
        settings.ApplicationName = "finflow";
        settings.MaxPoolSize = 10;

        // O Neon pausa depois de 5 minutos parado. Soltar as conexoes antes evita usar uma ja encerrada.
        settings.ConnectionIdleLifetime = 60;
        return settings.ConnectionString;
    }

    private static NpgsqlConnectionStringBuilder FromUrl(Uri url)
    {
        var credentials = url.UserInfo.Split(':', 2);
        return new NpgsqlConnectionStringBuilder
        {
            Host = url.Host,
            Port = url.Port > 0 ? url.Port : 5432,
            Database = Uri.UnescapeDataString(url.AbsolutePath.TrimStart('/')),
            Username = Uri.UnescapeDataString(credentials[0]),
            Password = credentials.Length > 1 ? Uri.UnescapeDataString(credentials[1]) : null
        };
    }
}
