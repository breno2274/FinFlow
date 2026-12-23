using Finflow.Api.Contracts;
using Finflow.Data;
using Finflow.Domain;
using Finflow.Domain.Finance;
using Microsoft.EntityFrameworkCore;

namespace Finflow.Api.Endpoints;

internal static class GoalEndpoints
{
    public static void MapGoals(this IEndpointRouteBuilder api)
    {
        var goals = api.MapGroup("/goals");
        goals.MapPost("", CreateAsync);
        goals.MapPut("/{id:guid}", UpdateAsync);
        goals.MapDelete("/{id:guid}", DeleteAsync);
        goals.MapPost("/{id:guid}/contributions", ContributeAsync);
    }

    private static Task<IResult> CreateAsync(
        GoalRequest request,
        FinflowDbContext db,
        CancellationToken cancellationToken) =>
        db.ChangeAccountAsync<IResult>(async () =>
        {
            var count = await db.Goals.CountAsync(cancellationToken);
            AccountLimits.Require(count + 1, AccountLimits.Goals, "metas");

            var goal = Goal.Create(db.CurrentUserId(), request.ToDetails());
            db.Goals.Add(goal);
            return TypedResults.Ok(GoalResponse.From(goal));
        }, cancellationToken);

    private static Task<IResult> UpdateAsync(
        Guid id,
        GoalRequest request,
        FinflowDbContext db,
        CancellationToken cancellationToken) =>
        ChangeGoalAsync(id, goal => goal.Update(request.ToDetails()), db, cancellationToken);

    /// <summary>Com a conta travada, dois aportes simultaneos sao somados em vez de um apagar o outro.</summary>
    private static Task<IResult> ContributeAsync(
        Guid id,
        ContributionRequest request,
        FinflowDbContext db,
        CancellationToken cancellationToken) =>
        ChangeGoalAsync(id, goal => goal.Contribute(request.AmountCents), db, cancellationToken);

    private static Task<IResult> DeleteAsync(Guid id, FinflowDbContext db, CancellationToken cancellationToken) =>
        db.ChangeAccountAsync<IResult>(async () =>
        {
            db.Goals.Remove(await FindAsync(db, id, cancellationToken));
            return TypedResults.NoContent();
        }, cancellationToken);

    private static Task<IResult> ChangeGoalAsync(
        Guid id,
        Action<Goal> change,
        FinflowDbContext db,
        CancellationToken cancellationToken) =>
        db.ChangeAccountAsync<IResult>(async () =>
        {
            var goal = await FindAsync(db, id, cancellationToken);
            change(goal);
            return TypedResults.Ok(GoalResponse.From(goal));
        }, cancellationToken);

    private static async Task<Goal> FindAsync(FinflowDbContext db, Guid id, CancellationToken cancellationToken) =>
        await db.Goals.SingleOrDefaultAsync(goal => goal.Id == id, cancellationToken)
        ?? throw DomainException.NotFound();
}
