using Finflow.Data.Security;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace Finflow.Data;

/// <summary>Usada so pelo comando dotnet ef para gerar migracoes. Nao se conecta a banco nenhum.</summary>
internal sealed class DesignTimeFactory : IDesignTimeDbContextFactory<FinflowDbContext>
{
    public FinflowDbContext CreateDbContext(string[] args)
    {
        var options = new DbContextOptionsBuilder<FinflowDbContext>()
            .UseNpgsql("Host=localhost;Database=design")
            .UseSnakeCaseNamingConvention()
            .Options;
        var cipher = new FieldCipher(new Dictionary<byte, byte[]> { [1] = new byte[32] }, 1);
        return new FinflowDbContext(options, new RowAccess(), cipher);
    }
}
