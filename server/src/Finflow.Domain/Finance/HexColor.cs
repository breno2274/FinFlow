namespace Finflow.Domain.Finance;

public static class HexColor
{
    public static string Require(string? value)
    {
        var color = value?.Trim() ?? "";
        if (color.Length != 7 || color[0] != '#' || !color.AsSpan(1).ContainsOnlyHexDigits())
        {
            throw new DomainException("color_invalid", "Escolha uma cor válida.");
        }

        return color.ToUpperInvariant();
    }

    private static bool ContainsOnlyHexDigits(this ReadOnlySpan<char> text)
    {
        foreach (var c in text)
        {
            if (!char.IsAsciiHexDigit(c))
            {
                return false;
            }
        }

        return true;
    }
}
