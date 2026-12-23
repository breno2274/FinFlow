using Finflow.Data.Security;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Finflow.Data.Configurations;

internal static class EncryptedText
{
    /// <summary>Guarda o texto cifrado em uma coluna terminada em _cipher.</summary>
    public static PropertyBuilder<string> IsEncrypted(
        this PropertyBuilder<string> property,
        FieldCipher cipher,
        string column)
    {
        var purpose = $"{property.Metadata.DeclaringType.GetTableName()}.{column}";
        return property
            .HasColumnName($"{column}_cipher")
            .HasConversion(text => cipher.Encrypt(text, purpose), data => cipher.Decrypt(data, purpose));
    }
}
