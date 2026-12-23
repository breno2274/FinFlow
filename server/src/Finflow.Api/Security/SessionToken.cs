using System.Buffers.Text;
using System.Security.Cryptography;
using Finflow.Domain.Accounts;

namespace Finflow.Api.Security;

/// <summary>Codigo aleatorio de 256 bits que identifica a sessao. Vive no cookie; o banco so conhece o resumo.</summary>
internal static class SessionToken
{
    // O prefixo __Host- faz o navegador exigir HTTPS, caminho raiz e nenhum subdominio
    public const string CookieName = "__Host-finflow";

    private const int TokenSize = 32;

    private static readonly CookieOptions Options = new()
    {
        HttpOnly = true,
        Secure = true,
        SameSite = SameSiteMode.Strict,
        Path = "/",
        IsEssential = true
    };

    /// <summary>Entrega um codigo novo ao navegador e devolve o resumo a ser guardado.</summary>
    public static byte[] Issue(HttpResponse response)
    {
        var token = RandomNumberGenerator.GetBytes(TokenSize);
        response.Cookies.Append(
            CookieName,
            Base64Url.EncodeToString(token),
            new CookieOptions(Options) { MaxAge = Session.TotalLimit });
        return SHA256.HashData(token);
    }

    public static void Clear(HttpResponse response) => response.Cookies.Delete(CookieName, Options);

    public static byte[]? ReadHash(HttpRequest request)
    {
        if (!request.Cookies.TryGetValue(CookieName, out var value) || !Base64Url.IsValid(value, out var size) || size != TokenSize)
        {
            return null;
        }

        return SHA256.HashData(Base64Url.DecodeFromChars(value));
    }
}
