namespace SistemaDePagamentos.Api.Models;

public class StatusContrato
{
    public int IdContrato {get; set;}
    public string Status {get; set;} = String.Empty;
    public DateTime DataCriacao {get; set;}
    public float ValorTotal {get; set;}
    public DateTime DataUltimaAtualizacao {get; set;}
}