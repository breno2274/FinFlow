using System.Net;
using System.Net.Sockets;

namespace Finflow.Api.Security;

internal static class ClientAddress
{
    public const string Header = "X-Client-IP";

    /// <summary>
    /// Endereco visto pelo Cloudflare. Em IPv6 uma pessoa controla o bloco /64 inteiro, entao o bloco conta como um so.
    /// Sem endereco valido, todos caem no mesmo limite: na duvida, o limite aperta.
    /// </summary>
    public static string PartitionKey(HttpContext context)
    {
        if (!IPAddress.TryParse(context.Request.Headers[Header].ToString(), out var address))
        {
            return "desconhecido";
        }

        if (address.IsIPv4MappedToIPv6)
        {
            address = address.MapToIPv4();
        }

        return address.AddressFamily == AddressFamily.InterNetworkV6
            ? Convert.ToHexStringLower(address.GetAddressBytes().AsSpan(0, 8))
            : address.ToString();
    }
}
