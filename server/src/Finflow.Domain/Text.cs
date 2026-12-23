namespace Finflow.Domain;

/// <summary>Regras comuns a todo texto digitado.</summary>
public static class Text
{
    public static string Require(string? value, string field, int maxLength) =>
        Optional(value, field, maxLength)
        ?? throw new DomainException("text_required", $"Preencha o campo {field}.");

    public static string? Optional(string? value, string field, int maxLength, bool allowLineBreaks = false)
    {
        var text = value?.Trim();
        if (string.IsNullOrEmpty(text))
        {
            return null;
        }

        if (text.Length > maxLength)
        {
            throw new DomainException("text_too_long", $"O campo {field} aceita até {maxLength} caracteres.");
        }

        if (HasForbiddenCharacter(text, allowLineBreaks))
        {
            throw new DomainException("text_invalid", $"O campo {field} tem caracteres que não são aceitos.");
        }

        return text;
    }

    // Caracteres de controle e metades soltas de emoji nao sao texto e quebram exportacoes
    private static bool HasForbiddenCharacter(string text, bool allowLineBreaks)
    {
        for (var i = 0; i < text.Length; i++)
        {
            var c = text[i];
            if (char.IsControl(c) && !(allowLineBreaks && c is '\n' or '\r' or '\t'))
            {
                return true;
            }

            if (char.IsHighSurrogate(c) && i + 1 < text.Length && char.IsLowSurrogate(text[i + 1]))
            {
                i++;
            }
            else if (char.IsSurrogate(c))
            {
                return true;
            }
        }

        return false;
    }
}
