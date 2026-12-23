using System.Text.Json.Serialization;

namespace Finflow.Domain.Accounts;

public enum Theme
{
    [JsonStringEnumMemberName("light")]
    Light,

    [JsonStringEnumMemberName("dark")]
    Dark
}

public sealed class Preferences : IOwned
{
    private Preferences()
    {
    }

    public Guid UserId { get; private set; }

    public Theme Theme { get; private set; }

    public static Preferences Create(Guid userId, Theme theme) => new() { UserId = userId, Theme = theme };

    public void Update(Theme theme) => Theme = theme;
}
