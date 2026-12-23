using Finflow.Domain.Accounts;

namespace Finflow.Api.Contracts;

internal sealed record RegisterRequest(string Name, string Email, string Password, Theme Theme);

internal sealed record LoginRequest(string Email, string Password);

internal sealed record ProfileRequest(string Name, Theme Theme);

internal sealed record PasswordRequest(string CurrentPassword, string NewPassword);

internal sealed record DeleteAccountRequest(string Password);
