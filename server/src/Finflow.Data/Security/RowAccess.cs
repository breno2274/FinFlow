namespace Finflow.Data.Security;

/// <summary>
/// Diz ao PostgreSQL quais linhas o pedido atual pode ver. Sem nada preenchido, nenhuma linha aparece.
/// </summary>
public sealed class RowAccess
{
    /// <summary>Dono dos dados do pedido, conhecido depois que a sessao e conferida.</summary>
    public Guid? UserId { get; private set; }

    /// <summary>
    /// Resumo do e-mail ou do codigo de sessao. Permite achar uma unica linha antes de saber quem e a pessoa:
    /// so quem ja tem o valor exato encontra o registro.
    /// </summary>
    public byte[]? LookupKey { get; private set; }

    public void LookUp(byte[] key)
    {
        UserId = null;
        LookupKey = key;
    }

    public void ActAs(Guid userId)
    {
        UserId = userId;
        LookupKey = null;
    }
}
