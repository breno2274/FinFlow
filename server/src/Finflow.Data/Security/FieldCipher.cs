using System.Security.Cryptography;
using System.Text;

namespace Finflow.Data.Security;

/// <summary>
/// Cifra os textos pessoais antes de irem para o banco (AES-256-GCM).
/// Formato gravado: numero da chave (1 byte), nonce (12), autenticacao (16) e texto cifrado.
/// </summary>
public sealed class FieldCipher
{
    private const int KeySize = 32;
    private const int NonceSize = 12;
    private const int TagSize = 16;
    private const int HeaderSize = 1 + NonceSize + TagSize;

    private readonly Dictionary<byte, byte[]> _keys;
    private readonly byte _currentKey;

    /// <param name="keys">Todas as chaves aceitas para leitura. As antigas ficam ate os dados serem regravados.</param>
    /// <param name="currentKey">Chave usada em tudo que for gravado a partir de agora.</param>
    public FieldCipher(IReadOnlyDictionary<byte, byte[]> keys, byte currentKey)
    {
        if (keys.Values.Any(key => key.Length != KeySize))
        {
            throw new ArgumentException("Cada chave de cifra precisa ter 32 bytes.", nameof(keys));
        }

        if (!keys.ContainsKey(currentKey))
        {
            throw new ArgumentException("A chave de cifra atual nao esta na lista de chaves.", nameof(currentKey));
        }

        _keys = keys.ToDictionary(pair => pair.Key, pair => pair.Value);
        _currentKey = currentKey;
    }

    /// <param name="purpose">Nome da coluna. Impede que um valor cifrado seja copiado de uma coluna para outra.</param>
    public byte[] Encrypt(string text, string purpose)
    {
        var plain = Encoding.UTF8.GetBytes(text);
        var output = new byte[HeaderSize + plain.Length];
        output[0] = _currentKey;

        var nonce = output.AsSpan(1, NonceSize);
        RandomNumberGenerator.Fill(nonce);

        using var aes = new AesGcm(_keys[_currentKey], TagSize);
        aes.Encrypt(nonce, plain, output.AsSpan(HeaderSize), output.AsSpan(1 + NonceSize, TagSize), Associated(purpose));
        return output;
    }

    public string Decrypt(byte[] data, string purpose)
    {
        if (data.Length < HeaderSize || !_keys.TryGetValue(data[0], out var key))
        {
            throw new CryptographicException("Valor cifrado em formato desconhecido.");
        }

        var plain = new byte[data.Length - HeaderSize];
        using var aes = new AesGcm(key, TagSize);
        aes.Decrypt(
            data.AsSpan(1, NonceSize),
            data.AsSpan(HeaderSize),
            data.AsSpan(1 + NonceSize, TagSize),
            plain,
            Associated(purpose));
        return Encoding.UTF8.GetString(plain);
    }

    private static byte[] Associated(string purpose) => Encoding.UTF8.GetBytes(purpose);
}
