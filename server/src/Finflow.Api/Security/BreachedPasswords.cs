using System.Security.Cryptography;
using System.Text;
using Finflow.Domain;

namespace Finflow.Api.Security;

internal interface IBreachedPasswords
{
    Task<bool> ContainsAsync(string password, CancellationToken cancellationToken);
}

/// <summary>
/// Consulta a lista publica de senhas vazadas (Have I Been Pwned). So os 5 primeiros caracteres do resumo saem
/// daqui: o servico devolve centenas de candidatos e a comparacao final acontece neste servidor.
/// </summary>
internal sealed class BreachedPasswords(HttpClient http) : IBreachedPasswords
{
    private const int PrefixLength = 5;

    public async Task<bool> ContainsAsync(string password, CancellationToken cancellationToken)
    {
#pragma warning disable CA5350 // O servico usa SHA-1 como indice; a senha guardada usa PBKDF2
        var hash = Convert.ToHexString(SHA1.HashData(Encoding.UTF8.GetBytes(password)));
#pragma warning restore CA5350

        try
        {
            var candidates = await http.GetStringAsync(new Uri(hash[..PrefixLength], UriKind.Relative), cancellationToken);
            return candidates
                .Split('\n', StringSplitOptions.TrimEntries)
                .Any(line => line.StartsWith(hash[PrefixLength..], StringComparison.OrdinalIgnoreCase)
                    && !line.EndsWith(":0", StringComparison.Ordinal));
        }
        catch (Exception error) when (error is HttpRequestException or TaskCanceledException
            && !cancellationToken.IsCancellationRequested)
        {
            // Sem conseguir conferir, a senha nao e aceita
            throw new DomainException(
                "password_check_unavailable",
                "Não foi possível conferir a senha agora. Tente de novo em instantes.",
                DomainErrorKind.Unavailable);
        }
    }
}
