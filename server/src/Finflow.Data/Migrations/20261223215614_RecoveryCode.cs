using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Finflow.Data.Migrations
{
    /// <inheritdoc />
    public partial class RecoveryCode : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "recovery_hash",
                table: "users",
                type: "text",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "recovery_hash",
                table: "users");
        }
    }
}
