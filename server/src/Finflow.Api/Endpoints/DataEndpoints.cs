using Finflow.Data;
using Microsoft.EntityFrameworkCore;

namespace Finflow.Api.Endpoints;

internal static class DataEndpoints
{
    public static void MapData(this IEndpointRouteBuilder api)
    {
        var data = api.MapGroup("/data");
        data.MapGet("", async (FinflowDbContext db, CancellationToken cancellationToken) =>
            TypedResults.Ok(await db.ReadAllAsync(cancellationToken)));
        data.MapPost("/clear", ClearAsync);
    }

    /// <summary>Apaga lancamentos, orcamentos e metas. As categorias ficam.</summary>
    private static Task<IResult> ClearAsync(FinflowDbContext db, CancellationToken cancellationToken) =>
        db.ChangeAccountAsync<IResult>(async () =>
        {
            await db.Transactions.ExecuteDeleteAsync(cancellationToken);
            await db.Budgets.ExecuteDeleteAsync(cancellationToken);
            await db.Goals.ExecuteDeleteAsync(cancellationToken);
            return TypedResults.NoContent();
        }, cancellationToken);
}
