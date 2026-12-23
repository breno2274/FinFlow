using Finflow.Data.Security;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Finflow.Data;

public static class DataServices
{
    public static IServiceCollection AddFinflowData(
        this IServiceCollection services,
        string connectionString,
        FieldCipher cipher,
        EmailIndex emailIndex)
    {
        services.AddSingleton(cipher);
        services.AddSingleton(emailIndex);
        services.AddSingleton<RowAccessInterceptor>();
        services.AddScoped<RowAccess>();
        services.AddDbContext<FinflowDbContext>((provider, options) => options
            .UseNpgsql(connectionString)
            .UseSnakeCaseNamingConvention()
            .AddInterceptors(provider.GetRequiredService<RowAccessInterceptor>()));
        return services;
    }
}
