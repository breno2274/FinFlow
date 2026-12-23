using Finflow.Api.Contracts;
using Finflow.Api.Security;
using Finflow.Data;
using Finflow.Data.Security;
using Finflow.Domain;
using Finflow.Domain.Accounts;
using Finflow.Domain.Finance;
using Microsoft.EntityFrameworkCore;

namespace Finflow.Api.Endpoints;

internal static class AccountEndpoints
{
    private const int MaxSessions = 10;

    public static void MapAccount(this IEndpointRouteBuilder api)
    {
        var account = api.MapGroup("/account");
        account.MapPost("/register", RegisterAsync).AllowAnonymous().RequireRateLimiting(RateLimits.Registration);
        account.MapPost("/login", LoginAsync).AllowAnonymous().RequireRateLimiting(RateLimits.Credentials);
        account.MapPost("/recover", RecoverAsync).AllowAnonymous().RequireRateLimiting(RateLimits.Credentials);
        account.MapPost("/logout", LogoutAsync);
        account.MapPost("/logout-all", LogoutAllAsync);
        account.MapPut("/profile", UpdateProfileAsync);
        account.MapPost("/password", ChangePasswordAsync).RequireRateLimiting(RateLimits.Credentials);
        account.MapPost("/recovery-code", CreateRecoveryCodeAsync).RequireRateLimiting(RateLimits.Credentials);
        account.MapPost("/delete", DeleteAsync).RequireRateLimiting(RateLimits.Credentials);
    }

    private static async Task<IResult> RegisterAsync(
        RegisterRequest request,
        FinflowDbContext db,
        EmailIndex emails,
        PasswordHasher passwords,
        IBreachedPasswords breached,
        ServerSettings settings,
        TimeProvider clock,
        HttpContext http,
        CancellationToken cancellationToken)
    {
        var email = EmailAddress.Require(request.Email);
        await RequireStrongPasswordAsync(request.Password, email, breached, cancellationToken);

        var emailHash = emails.Compute(email);
        db.Access.LookUp(emailHash);
        if (await db.Users.AnyAsync(user => user.EmailHash == emailHash, cancellationToken))
        {
            throw new DomainException("email_taken", "Já existe uma conta com este e-mail. Entre com a sua senha.", DomainErrorKind.Conflict);
        }

        var accounts = await db.Database
            .SqlQuery<long>($"SELECT public.count_accounts() AS \"Value\"")
            .SingleAsync(cancellationToken);
        if (accounts >= settings.MaxAccounts)
        {
            throw new DomainException(
                "accounts_full",
                "O Finflow não está aceitando contas novas no momento.",
                DomainErrorKind.Conflict);
        }

        var now = clock.GetUtcNow();
        var user = User.Create(email, emailHash, request.Name, now);
        user.SetPasswordHash(await passwords.HashAsync(request.Password, cancellationToken));
        var recoveryCode = await RenewRecoveryCodeAsync(user, passwords, cancellationToken);

        // O contexto guarda tudo em uma unica transacao: ou a conta nasce completa, ou nao nasce
        db.Access.ActAs(user.Id);
        db.Users.Add(user);
        db.Preferences.Add(Preferences.Create(user.Id, request.Theme));
        db.Categories.AddRange(Category.Defaults(user.Id));
        db.Sessions.Add(Session.Start(user.Id, SessionToken.Issue(http.Response), now));
        await db.SaveChangesAsync(cancellationToken);

        return TypedResults.Ok(new RegisterResponse(recoveryCode, await db.ReadAllAsync(cancellationToken)));
    }

    private static async Task<IResult> LoginAsync(
        LoginRequest request,
        FinflowDbContext db,
        EmailIndex emails,
        PasswordHasher passwords,
        LoginThrottle throttle,
        TimeProvider clock,
        HttpContext http,
        CancellationToken cancellationToken)
    {
        var emailHash = emails.Compute(EmailAddress.Require(request.Email));
        throttle.Register(emailHash, http);

        db.Access.LookUp(emailHash);
        var user = await db.Users.AsNoTracking()
            .SingleOrDefaultAsync(row => row.EmailHash == emailHash, cancellationToken);

        // A mesma resposta para e-mail inexistente e senha errada
        if (!await IsPasswordAsync(passwords, request.Password, user, cancellationToken))
        {
            throw new DomainException("login_failed", "E-mail ou senha incorretos.");
        }

        var now = clock.GetUtcNow();
        db.Access.ActAs(user!.Id);
        await db.Database.ExecuteSqlAsync(
            $"SELECT public.remove_expired_sessions({now - Session.IdleLimit})",
            cancellationToken);
        await db.Sessions
            .Where(session => session.UserId == user.Id)
            .OrderByDescending(session => session.LastSeenAt)
            .Skip(MaxSessions - 1)
            .ExecuteDeleteAsync(cancellationToken);
        db.Sessions.Add(Session.Start(user.Id, SessionToken.Issue(http.Response), now));
        await db.SaveChangesAsync(cancellationToken);

        return TypedResults.Ok(await db.ReadAllAsync(cancellationToken));
    }

    /// <summary>
    /// Troca a senha de quem a esqueceu, usando o codigo guardado no cadastro. O codigo vale uma vez so
    /// e a resposta traz o proximo. A pessoa entra em seguida com a senha nova.
    /// </summary>
    private static async Task<IResult> RecoverAsync(
        RecoverRequest request,
        FinflowDbContext db,
        EmailIndex emails,
        PasswordHasher passwords,
        IBreachedPasswords breached,
        LoginThrottle throttle,
        HttpContext http,
        CancellationToken cancellationToken)
    {
        var emailHash = emails.Compute(EmailAddress.Require(request.Email));
        throttle.Register(emailHash, http, SecretKind.RecoveryCode);

        db.Access.LookUp(emailHash);
        var user = await db.Users.SingleOrDefaultAsync(row => row.EmailHash == emailHash, cancellationToken);

        // A mesma resposta para e-mail inexistente, conta sem codigo e codigo errado
        var code = RecoveryCode.Read(request.Code);
        if (code is null || !await passwords.VerifyAsync(code, user?.RecoveryHash, cancellationToken))
        {
            throw RecoveryFailed();
        }

        db.Access.ActAs(user!.Id);
        await RequireStrongPasswordAsync(request.NewPassword, user.Email, breached, cancellationToken);
        var usedHash = user.RecoveryHash;
        var passwordHash = await passwords.HashAsync(request.NewPassword, cancellationToken);

        return await db.ChangeAccountAsync<IResult>(async () =>
        {
            // Com a conta travada, um segundo pedido com o mesmo codigo ja encontra o resumo trocado
            await db.Entry(user).ReloadAsync(cancellationToken);
            if (user.RecoveryHash != usedHash)
            {
                throw RecoveryFailed();
            }

            user.SetPasswordHash(passwordHash);
            var nextCode = await RenewRecoveryCodeAsync(user, passwords, cancellationToken);
            await EndAllSessionsAsync(db, cancellationToken);
            SessionToken.Clear(http.Response);
            return TypedResults.Ok(new RecoveryCodeResponse(nextCode));
        }, cancellationToken);
    }

    private static async Task<IResult> CreateRecoveryCodeAsync(
        ConfirmPasswordRequest request,
        FinflowDbContext db,
        PasswordHasher passwords,
        LoginThrottle throttle,
        HttpContext http,
        CancellationToken cancellationToken)
    {
        var user = await db.CurrentUserAsync(cancellationToken);
        await RequireOwnPasswordAsync(passwords, throttle, request.Password, user, http, cancellationToken);
        var code = await RenewRecoveryCodeAsync(user, passwords, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
        return TypedResults.Ok(new RecoveryCodeResponse(code));
    }

    private static async Task<IResult> LogoutAsync(FinflowDbContext db, HttpContext http, CancellationToken cancellationToken)
    {
        var tokenHash = SessionToken.ReadHash(http.Request);
        await db.Sessions.Where(session => session.TokenHash == tokenHash).ExecuteDeleteAsync(cancellationToken);
        SessionToken.Clear(http.Response);
        return TypedResults.NoContent();
    }

    private static async Task<IResult> LogoutAllAsync(FinflowDbContext db, HttpContext http, CancellationToken cancellationToken)
    {
        await EndAllSessionsAsync(db, cancellationToken);
        SessionToken.Clear(http.Response);
        return TypedResults.NoContent();
    }

    private static async Task<IResult> UpdateProfileAsync(
        ProfileRequest request,
        FinflowDbContext db,
        CancellationToken cancellationToken)
    {
        var user = await db.CurrentUserAsync(cancellationToken);
        var preferences = await db.Preferences.SingleAsync(cancellationToken);
        user.Rename(request.Name);
        preferences.Update(request.Theme);
        await db.SaveChangesAsync(cancellationToken);
        return TypedResults.Ok(ProfileResponse.From(user, preferences));
    }

    private static async Task<IResult> ChangePasswordAsync(
        PasswordRequest request,
        FinflowDbContext db,
        PasswordHasher passwords,
        IBreachedPasswords breached,
        LoginThrottle throttle,
        TimeProvider clock,
        HttpContext http,
        CancellationToken cancellationToken)
    {
        var user = await db.CurrentUserAsync(cancellationToken);
        await RequireOwnPasswordAsync(passwords, throttle, request.CurrentPassword, user, http, cancellationToken);
        await RequireStrongPasswordAsync(request.NewPassword, user.Email, breached, cancellationToken);
        var newHash = await passwords.HashAsync(request.NewPassword, cancellationToken);

        return await db.ChangeAccountAsync<IResult>(async () =>
        {
            user.SetPasswordHash(newHash);
            await EndAllSessionsAsync(db, cancellationToken);
            db.Sessions.Add(Session.Start(user.Id, SessionToken.Issue(http.Response), clock.GetUtcNow()));
            return TypedResults.NoContent();
        }, cancellationToken);
    }

    private static async Task<IResult> DeleteAsync(
        ConfirmPasswordRequest request,
        FinflowDbContext db,
        PasswordHasher passwords,
        LoginThrottle throttle,
        HttpContext http,
        CancellationToken cancellationToken)
    {
        var user = await db.CurrentUserAsync(cancellationToken);
        await RequireOwnPasswordAsync(passwords, throttle, request.Password, user, http, cancellationToken);
        await db.Users.Where(row => row.Id == user.Id).ExecuteDeleteAsync(cancellationToken);
        SessionToken.Clear(http.Response);
        return TypedResults.NoContent();
    }

    private static Task<int> EndAllSessionsAsync(FinflowDbContext db, CancellationToken cancellationToken)
    {
        var userId = db.CurrentUserId();
        return db.Sessions.Where(session => session.UserId == userId).ExecuteDeleteAsync(cancellationToken);
    }

    /// <summary>Guarda o resumo de um codigo novo, que passa a valer no lugar do anterior, e devolve o codigo.</summary>
    private static async Task<string> RenewRecoveryCodeAsync(User user, PasswordHasher passwords, CancellationToken cancellationToken)
    {
        var code = RecoveryCode.Create();
        user.SetRecoveryHash(await passwords.HashAsync(RecoveryCode.Read(code)!, cancellationToken));
        return code;
    }

    private static DomainException RecoveryFailed() =>
        new("recovery_failed", "E-mail ou código de recuperação incorretos. Confira os dois e tente de novo.");

    private static async Task RequireStrongPasswordAsync(
        string password,
        string email,
        IBreachedPasswords breached,
        CancellationToken cancellationToken)
    {
        PasswordRules.Require(password, email);
        if (await breached.ContainsAsync(password, cancellationToken))
        {
            throw new DomainException(
                "password_breached",
                "Esta senha já apareceu em vazamentos de outros sites. Escolha outra.");
        }
    }

    private static async Task RequireOwnPasswordAsync(
        PasswordHasher passwords,
        LoginThrottle throttle,
        string password,
        User user,
        HttpContext http,
        CancellationToken cancellationToken)
    {
        throttle.Register(user.EmailHash, http);
        if (!await IsPasswordAsync(passwords, password, user, cancellationToken))
        {
            throw new DomainException("password_wrong", "A senha atual está incorreta.");
        }
    }

    private static async Task<bool> IsPasswordAsync(
        PasswordHasher passwords,
        string password,
        User? user,
        CancellationToken cancellationToken) =>
        password.Length <= PasswordRules.MaxLength
        && await passwords.VerifyAsync(password, user?.PasswordHash, cancellationToken);
}
