using System.ComponentModel.DataAnnotations;

namespace SistemaDePagamentos.Api.DTOs;


public class TransacaoDTO
{
    public int IdTransacao { get; set; }
    public int IdContrato { get; set; }
    public float Valor { get; set; }
    public DateTime DataPagamento { get; set; } = DateTime.UtcNow;
    public string Status { get; set; }
}