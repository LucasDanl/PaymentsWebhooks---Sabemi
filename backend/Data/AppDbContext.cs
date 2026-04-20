using SistemaDePagamentos.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace SistemaDePagamentos.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<LogEventosBrutos> LogEventosBrutos { get; set; }
    public DbSet<StatusContrato> StatusContrato { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<LogEventosBrutos>().ToTable("log_eventos_brutos");
        modelBuilder.Entity<StatusContrato>().ToTable("status_contrato");

        modelBuilder.Entity<StatusContrato>()
            .HasKey(s => s.IdContrato);

    }
}