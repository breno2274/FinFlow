using System.Security.Cryptography;

namespace Finflow.Domain.Accounts;

/// <summary>Codigo que a pessoa guarda fora do Finflow e usa para criar uma senha nova quando esquece a dela.</summary>
public static class RecoveryCode
{
    // Sem I, L, O e U, que se confundem com outros sinais em um papel escrito a mao
    private const string Alphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
    private const int Length = 16;
    private const int GroupSize = 4;

    /// <summary>Codigo novo de 80 bits, no formato mostrado para a pessoa: XXXX-XXXX-XXXX-XXXX.</summary>
    public static string Create() => string.Join(
        '-',
        RandomNumberGenerator.GetString(Alphabet, Length).Chunk(GroupSize).Select(group => new string(group)));

    /// <summary>
    /// Desfaz as diferencas de quem digita: minusculas, espacos, tracos e sinais parecidos.
    /// Devolve nulo quando o texto nao tem como ser um codigo.
    /// </summary>
    public static string? Read(string? typed)
    {
        var code = string.Concat((typed ?? "").ToUpperInvariant().Where(char.IsAsciiLetterOrDigit))
            .Replace('O', '0')
            .Replace('I', '1')
            .Replace('L', '1');
        return code.Length == Length && code.All(Alphabet.Contains) ? code : null;
    }
}
