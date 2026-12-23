using Finflow.Domain;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Finflow.Api.Security;

/// <summary>Transforma qualquer falha em uma resposta curta, com um codigo estavel e sem detalhes internos.</summary>
internal sealed partial class ErrorHandler(ILogger<ErrorHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext,
        Exception exception,
        CancellationToken cancellationToken)
    {
        if (httpContext.RequestAborted.IsCancellationRequested)
        {
            return true;
        }

        var problem = Describe(exception);
        httpContext.Response.StatusCode = problem.Status!.Value;
        await httpContext.Response.WriteAsJsonAsync(
            problem,
            options: null,
            contentType: "application/problem+json",
            cancellationToken);
        return true;
    }

    /// <summary>Texto padrao das recusas que nao nascem de uma regra de negocio.</summary>
    public static (string Code, string Message) ForStatus(int status) => status switch
    {
        StatusCodes.Status401Unauthorized => ("signed_out", "Entre na sua conta para continuar."),
        StatusCodes.Status403Forbidden => ("refused", "Pedido recusado."),
        StatusCodes.Status404NotFound => ("not_found", "Endereço não encontrado."),
        StatusCodes.Status405MethodNotAllowed => ("not_found", "Endereço não encontrado."),
        StatusCodes.Status413PayloadTooLarge => ("too_large", "O envio passa do tamanho aceito."),
        StatusCodes.Status429TooManyRequests => ("too_many_attempts", "Muitos pedidos seguidos. Espere um pouco e tente de novo."),
        StatusCodes.Status503ServiceUnavailable => ("unavailable", "O servidor está indisponível. Tente de novo em instantes."),
        >= 500 => ("unexpected", "Algo deu errado do nosso lado. Tente de novo em instantes."),
        _ => ("request_invalid", "Os dados enviados não estão no formato esperado.")
    };

    private ProblemDetails Describe(Exception exception)
    {
        switch (exception)
        {
            case DomainException rule:
                return Problem(rule.Code, rule.Message, rule.Kind switch
                {
                    DomainErrorKind.Conflict => StatusCodes.Status409Conflict,
                    DomainErrorKind.NotFound => StatusCodes.Status404NotFound,
                    DomainErrorKind.TooMany => StatusCodes.Status429TooManyRequests,
                    DomainErrorKind.Unavailable => StatusCodes.Status503ServiceUnavailable,
                    _ => StatusCodes.Status400BadRequest
                });

            case BadHttpRequestException request:
                return Standard(request.StatusCode);

            // As regras ja foram conferidas; chegar aqui e sinal de duas alteracoes ao mesmo tempo
            case DbUpdateException { InnerException: PostgresException { SqlState: [ '2', '3', ..] } conflict }:
                LogDatabaseFailure(conflict.SqlState);
                return Problem(
                    "conflict",
                    "Os dados mudaram enquanto você salvava. Atualize a página e tente de novo.",
                    StatusCodes.Status409Conflict);
        }

        if (FindDatabaseFailure(exception) is { } database)
        {
            LogDatabaseFailure((database as PostgresException)?.SqlState ?? "sem conexao");
            return Standard(StatusCodes.Status503ServiceUnavailable);
        }

        // A mensagem da excecao pode conter dados digitados, entao ela fica de fora do registro
        LogUnexpected(exception.GetType().FullName, exception.StackTrace);
        return Standard(StatusCodes.Status500InternalServerError);
    }

    private static NpgsqlException? FindDatabaseFailure(Exception? exception)
    {
        for (; exception is not null; exception = exception.InnerException)
        {
            if (exception is NpgsqlException database)
            {
                return database;
            }
        }

        return null;
    }

    private static ProblemDetails Standard(int status)
    {
        var (code, message) = ForStatus(status);
        return Problem(code, message, status);
    }

    private static ProblemDetails Problem(string code, string message, int status) => new()
    {
        Status = status,
        Title = message,
        Extensions = { ["code"] = code }
    };

    [LoggerMessage(Level = LogLevel.Warning, Message = "O banco recusou a operacao: {SqlState}")]
    private partial void LogDatabaseFailure(string sqlState);

    [LoggerMessage(Level = LogLevel.Error, Message = "Falha inesperada: {Type}\n{Stack}")]
    private partial void LogUnexpected(string? type, string? stack);
}
