using System.Security.Claims;
using System.Text.Encodings.Web;
using Finflow.Data;
using Microsoft.AspNetCore.Authentication;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Finflow.Api.Security;

/// <summary>Reconhece a pessoa pelo cookie e, a partir dai, limita o banco aos dados dela.</summary>
internal sealed class SessionAuthentication(
    IOptionsMonitor<AuthenticationSchemeOptions> options,
    ILoggerFactory logger,
    UrlEncoder encoder,
    FinflowDbContext db,
    TimeProvider clock) : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
{
    public const string SchemeName = "Session";

    protected override async Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        if (SessionToken.ReadHash(Request) is not { } tokenHash)
        {
            return AuthenticateResult.NoResult();
        }

        db.Access.LookUp(tokenHash);
        var session = await db.Sessions.SingleOrDefaultAsync(row => row.TokenHash == tokenHash, Context.RequestAborted);
        var now = clock.GetUtcNow();
        if (session is null || !session.IsActive(now))
        {
            return AuthenticateResult.Fail("Sessao encerrada.");
        }

        db.Access.ActAs(session.UserId);
        if (session.Touch(now))
        {
            await db.SaveChangesAsync(Context.RequestAborted);
        }

        var identity = new ClaimsIdentity(
            [new Claim(ClaimTypes.NameIdentifier, session.UserId.ToString())],
            SchemeName);
        return AuthenticateResult.Success(new AuthenticationTicket(new ClaimsPrincipal(identity), SchemeName));
    }

    protected override Task HandleChallengeAsync(AuthenticationProperties properties)
    {
        Response.StatusCode = StatusCodes.Status401Unauthorized;
        return Task.CompletedTask;
    }
}
