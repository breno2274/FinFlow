using System.Globalization;
using System.Text;
using Finflow.Data;
using Finflow.Data.Security;

namespace Finflow.Api;

/// <summary>
/// Tudo que muda entre ambientes. Se faltar algo ou um segredo for fraco, o servidor nem liga.
/// </summary>
internal sealed record ServerSettings(
    string ConnectionString,
    FieldCipher Cipher,
    EmailIndex EmailIndex,
    byte[] EdgeSecret,
    string SiteOrigin,
    int MaxAccounts)
{
    private const int MinSecretLength = 32;

    // 500 contas com o maximo de registros cabem no 1 GB do plano gratuito do banco
    private const int DefaultMaxAccounts = 500;

    public static ServerSettings Load(IConfiguration configuration)
    {
        var keys = configuration.GetSection("Encryption:Keys").GetChildren().ToDictionary(
            entry => byte.Parse(entry.Key, CultureInfo.InvariantCulture),
            entry => Convert.FromBase64String(entry.Value ?? ""));

        var edgeSecret = Require(configuration, "Edge:Secret");
        if (edgeSecret.Length < MinSecretLength)
        {
            throw new InvalidOperationException($"Edge:Secret precisa ter pelo menos {MinSecretLength} caracteres.");
        }

        return new ServerSettings(
            ConnectionSettings.Secure(Require(configuration, "Database:Url")),
            new FieldCipher(keys, configuration.GetValue<byte>("Encryption:CurrentKey", 1)),
            new EmailIndex(Convert.FromBase64String(Require(configuration, "Encryption:EmailKey"))),
            Encoding.UTF8.GetBytes(edgeSecret),
            new Uri(Require(configuration, "Site:Origin")).GetLeftPart(UriPartial.Authority),
            configuration.GetValue("Accounts:Max", DefaultMaxAccounts));
    }

    private static string Require(IConfiguration configuration, string key) =>
        configuration[key] is { Length: > 0 } value
            ? value
            : throw new InvalidOperationException($"Falta configurar {key}.");
}
