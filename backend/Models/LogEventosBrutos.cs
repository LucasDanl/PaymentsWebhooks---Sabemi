namespace SistemaDePagamentos.Api.Models;

public class LogEventosBrutos
{
    public int Id { get; set; }
    public int IdTransacao { get; set; } 
    public int IdContrato { get; set; }
    public float Valor { get; set; }
    public string Status { get; set; } =String.Empty;
    public DateTime DataRegistro { get; set; } 
    public string StatusContrato {get; set;} = string.Empty;
}