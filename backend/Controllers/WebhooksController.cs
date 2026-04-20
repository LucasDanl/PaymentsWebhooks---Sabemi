using System.Text.Json;
using SistemaDePagamentos.Api.Data;
using SistemaDePagamentos.Api.DTOs;
using SistemaDePagamentos.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Transactions;
using System.Runtime.CompilerServices;

namespace SistemaDePagamentos.Api.Controllers;

[ApiController]
[Route("webhooks")]
public class WebhooksController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IConfiguration _config;
    private readonly ILogger<WebhooksController> _logger;
    private readonly IServiceProvider _services;

    public WebhooksController(AppDbContext db, IConfiguration config, ILogger<WebhooksController> logger, IServiceProvider services)
    {
        _db = db;
        _config = config;
        _logger = logger;
        _services = services;
        
    }

    [HttpPost("pagamento")]
    public async Task<IActionResult> ReceberPagamento([FromBody] TransacaoDTO dto)
    {
        var apiKeyHeader = Request.Headers["X-Api-Key"].FirstOrDefault();
        var apiKeyEsperada = _config["ApiKey"];

        if (string.IsNullOrEmpty(apiKeyHeader) || apiKeyHeader != apiKeyEsperada)
        {
            return Unauthorized(new { erro = "ApiKey inválida ou ausente." });
        }

        var jaExiste = await _db.LogEventosBrutos
                .AnyAsync(l => l.IdTransacao == dto.IdTransacao && l.Status == "SUCESSO");

        var payloadJson = JsonSerializer.Serialize(dto);

        var contrato =  await _db.StatusContrato
                .FirstOrDefaultAsync(s => s.IdContrato == dto.IdContrato);
        
        try
        {
            if (jaExiste)
            {
                await RegistraLog(dto, "DUPLICADO", contrato != null ? contrato.Status : "");
                return Ok(new { mensagem = "Evento duplicado. Já processado anteriormente.", status = "DUPLICADO" });
            }
        }
        catch(Exception e)
        {
            await RegistraLog(dto, "ERRO", contrato != null ? contrato.Status : "");
            _logger.LogError(e, "Erro ao processar transação {Id}.", dto.IdTransacao);
        }

        await ProcessarEmBackground(dto);

        return Accepted(new { mensagem = "Webhook recebido. Processando em background.", idTransacao = dto.IdTransacao });
    }

    [HttpGet("pagamentos")]
    public async Task<IActionResult> ListarPagamentos(
        [FromQuery] string? status,
        [FromQuery] int? idContrato)
    {
        var apiKeyHeader = Request.Headers["X-Api-Key"].FirstOrDefault();
        if (apiKeyHeader != _config["ApiKey"])
            return Unauthorized(new { erro = "ApiKey inválida ou ausente." });

        var query = _db.StatusContrato.AsQueryable();

        if (!string.IsNullOrEmpty(status))
            query = query.Where(s => s.Status.ToUpper().Equals(status.ToUpper()));

        if (idContrato != null && idContrato != 0)
            query = query.Where(s => s.IdContrato.ToString().Contains(idContrato.ToString()));

        var resultado = await query
            .OrderByDescending(s => s.DataCriacao)
            .ToListAsync();

        return Ok(resultado);
    }

    [HttpGet("logs")]
    public async Task<IActionResult> ListarLogs(
        [FromQuery] string? status,
        [FromQuery] int? idContrato)
    {
        var apiKeyHeader = Request.Headers["X-Api-Key"].FirstOrDefault();
        if (apiKeyHeader != _config["ApiKey"])
            return Unauthorized(new { erro = "ApiKey inválida ou ausente." });

        var query = _db.LogEventosBrutos.AsQueryable();

        if (!string.IsNullOrEmpty(status))
        {
            if (status.ToUpper().Equals("ERRO"))
                query = query.Where(l => l.Status.ToUpper().Equals("ERRO") || l.Status.ToUpper().Equals("DUPLICADO"));
            else
                query = query.Where(l => l.Status.ToUpper().Equals(status.ToUpper()));
        }

        if (idContrato != null && idContrato != 0)
            query = query.Where(s => s.IdContrato.ToString().Contains(idContrato.ToString()));

        var resultado = await query
            .OrderByDescending(l => l.DataRegistro)
            .ToListAsync();

        return Ok(resultado);
    }

    private async Task ProcessarEmBackground(TransacaoDTO dto)
    {
        using var scope = _services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        // Simula processamento pesado
        await Task.Delay(2000);

        var contrato = await db.StatusContrato
            .FirstOrDefaultAsync(s => s.IdContrato == dto.IdContrato);
        
        try
        {
            if (contrato == null)
            {
                db.StatusContrato.Add(new StatusContrato
                {
                    IdContrato = dto.IdContrato,
                    ValorTotal = dto.Valor,
                    Status = dto.Status.ToUpper(),
                    DataCriacao = DateTime.Now,
                    DataUltimaAtualizacao = DateTime.Now
                });
            }
            else
            {
                contrato.ValorTotal += dto.Valor;
                contrato.Status = dto.Status.ToUpper();
                contrato.DataUltimaAtualizacao = DateTime.Now;
            }

            await RegistraLog(dto, "SUCESSO");

            await db.SaveChangesAsync();

            _logger.LogInformation("Transação {Id} processada com sucesso.", dto.IdTransacao);
        }
        catch (Exception ex)
        {
            await RegistraLog(dto, "ERRO", contrato != null ? contrato.Status : "");
            _logger.LogError(ex, "Erro ao processar transação {Id}.", dto.IdTransacao);
        }
    }

    private async Task RegistraLog ( TransacaoDTO dto, string status, string statusContrato = "")
    {
        using var scope = _services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var log = new LogEventosBrutos
        {
            IdTransacao = dto.IdTransacao,
            IdContrato = dto.IdContrato,
            Valor = dto.Valor,
            Status = String.IsNullOrEmpty(status) ? dto.Status : status,
            StatusContrato =String.IsNullOrEmpty(statusContrato) ? dto.Status : statusContrato,
            DataRegistro = DateTime.Now            
        };

        db.LogEventosBrutos.Add(log);
        await db.SaveChangesAsync();
    }
}