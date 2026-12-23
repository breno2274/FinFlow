using System.Security.Cryptography;
using System.Text;

namespace Finflow.Data.Security;

/// <summary>
/// Transforma o e-mail em um resumo com chave. Sem a chave, quem copiar o banco nao consegue
/// testar se um e-mail conhecido tem conta.
/// </summary>
public sealed class EmailIndex
{
    private readonly byte[] _key;

    public EmailIndex(byte[] key)
    {
        if (key.Length != 32)
        {
            throw new ArgumentException("A chave do indice de e-mail precisa ter 32 bytes.", nameof(key));
        }

        _key = key;
    }

    public byte[] Compute(string normalizedEmail) =>
        HMACSHA256.HashData(_key, Encoding.UTF8.GetBytes(normalizedEmail));
}
