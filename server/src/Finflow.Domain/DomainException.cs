namespace Finflow.Domain;

public enum DomainErrorKind
{
    /// <summary>O que foi enviado nao respeita uma regra.</summary>
    Invalid,

    /// <summary>O pedido e valido, mas o estado atual dos dados o impede.</summary>
    Conflict,

    /// <summary>O registro nao existe ou pertence a outra pessoa. A resposta e a mesma nos dois casos.</summary>
    NotFound,

    /// <summary>Tentativas demais em pouco tempo.</summary>
    TooMany,

    /// <summary>Um recurso necessario esta fora do ar ou ocupado. Vale tentar de novo.</summary>
    Unavailable
}

/// <summary>Regra de negocio violada. A mensagem e escrita para a pessoa ler na tela.</summary>
public sealed class DomainException(string code, string message, DomainErrorKind kind = DomainErrorKind.Invalid)
    : Exception(message)
{
    public string Code { get; } = code;

    public DomainErrorKind Kind { get; } = kind;

    public static DomainException NotFound() =>
        new("not_found", "Este registro não existe mais. Atualize a página.", DomainErrorKind.NotFound);
}
