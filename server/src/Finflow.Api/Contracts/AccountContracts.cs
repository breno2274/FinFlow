using Finflow.Domain.Accounts;

namespace Finflow.Api.Contracts;

internal sealed record RegisterRequest(string Name, string Email, string Password, Theme Theme);

internal sealed record LoginRequest(string Email, string Password);

internal sealed record ProfileRequest(string Name, Theme Theme);

internal sealed record PasswordRequest(string CurrentPassword, string NewPassword);

/// <summary>Confirma com a senha uma acao que um aparelho esquecido aberto nao pode fazer sozinho.</summary>
internal sealed record ConfirmPasswordRequest(string Password);

internal sealed record RecoverRequest(string Email, string Code, string NewPassword);

/// <summary>Unico momento em que o codigo aparece: o banco guarda so o resumo dele.</summary>
internal sealed record RecoveryCodeResponse(string RecoveryCode);

internal sealed record RegisterResponse(string RecoveryCode, DataResponse Data);
