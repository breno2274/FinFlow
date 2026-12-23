using System.Text.Json.Serialization;

namespace Finflow.Domain.Finance;

public enum TransactionType
{
    [JsonStringEnumMemberName("receita")]
    Income,

    [JsonStringEnumMemberName("despesa")]
    Expense
}
