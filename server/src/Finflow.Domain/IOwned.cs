namespace Finflow.Domain;

/// <summary>Registro que pertence a uma pessoa e nunca pode ser visto por outra.</summary>
public interface IOwned
{
    Guid UserId { get; }
}
