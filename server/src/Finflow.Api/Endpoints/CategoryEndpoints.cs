using Finflow.Api.Contracts;
using Finflow.Data;
using Finflow.Domain;
using Finflow.Domain.Finance;
using Microsoft.EntityFrameworkCore;

namespace Finflow.Api.Endpoints;

internal static class CategoryEndpoints
{
    public static void MapCategories(this IEndpointRouteBuilder api)
    {
        var categories = api.MapGroup("/categories");
        categories.MapPost("", CreateAsync);
        categories.MapPut("/{id:guid}", UpdateAsync);
        categories.MapDelete("/{id:guid}", DeleteAsync);
    }

    /// <summary>Categoria da propria pessoa. A de outra conta se comporta como inexistente.</summary>
    public static async Task<Category> FindCategoryAsync(
        this FinflowDbContext db,
        Guid id,
        CancellationToken cancellationToken) =>
        await db.Categories.SingleOrDefaultAsync(category => category.Id == id, cancellationToken)
        ?? throw DomainException.NotFound();

    private static Task<IResult> CreateAsync(
        CategoryRequest request,
        FinflowDbContext db,
        CancellationToken cancellationToken) =>
        db.ChangeAccountAsync<IResult>(async () =>
        {
            var others = await db.Categories.AsNoTracking().ToListAsync(cancellationToken);
            AccountLimits.Require(others.Count + 1, AccountLimits.Categories, "categorias");
            RequireUniqueName(others, request);

            var category = Category.Create(db.CurrentUserId(), request.Name, request.Type, request.Color);
            db.Categories.Add(category);
            return TypedResults.Ok(CategoryResponse.From(category));
        }, cancellationToken);

    private static Task<IResult> UpdateAsync(
        Guid id,
        CategoryRequest request,
        FinflowDbContext db,
        CancellationToken cancellationToken) =>
        db.ChangeAccountAsync<IResult>(async () =>
        {
            var category = await db.FindCategoryAsync(id, cancellationToken);
            var others = await db.Categories.AsNoTracking().Where(row => row.Id != id).ToListAsync(cancellationToken);
            RequireUniqueName(others, request);

            var isInUse = await HasTransactionsAsync(db, id, cancellationToken)
                || await db.Budgets.AnyAsync(budget => budget.CategoryId == id, cancellationToken);
            category.Update(request.Name, request.Type, request.Color, isInUse);
            return TypedResults.Ok(CategoryResponse.From(category));
        }, cancellationToken);

    /// <summary>Os orcamentos da categoria saem junto com ela.</summary>
    private static Task<IResult> DeleteAsync(Guid id, FinflowDbContext db, CancellationToken cancellationToken) =>
        db.ChangeAccountAsync<IResult>(async () =>
        {
            var category = await db.FindCategoryAsync(id, cancellationToken);
            if (await HasTransactionsAsync(db, id, cancellationToken))
            {
                throw new DomainException(
                    "category_in_use",
                    "Esta categoria tem movimentações. Mude a categoria delas antes de excluir.",
                    DomainErrorKind.Conflict);
            }

            db.Categories.Remove(category);
            return TypedResults.NoContent();
        }, cancellationToken);

    private static Task<bool> HasTransactionsAsync(FinflowDbContext db, Guid id, CancellationToken cancellationToken) =>
        db.Transactions.AnyAsync(transaction => transaction.CategoryId == id, cancellationToken);

    private static void RequireUniqueName(IEnumerable<Category> others, CategoryRequest request)
    {
        if (others.Any(category => category.HasSameNameAs(request.Name, request.Type)))
        {
            throw new DomainException(
                "category_repeated",
                "Já existe uma categoria com este nome.",
                DomainErrorKind.Conflict);
        }
    }
}
