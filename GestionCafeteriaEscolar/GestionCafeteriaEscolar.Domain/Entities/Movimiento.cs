using GestionCafeteriaEscolar.Domain.Core;

namespace GestionCafeteriaEscolar.Domain.Entities;

// Un movimiento es un registro en la cuenta de un estudiante:
// Fiado (compra a crédito), Abono (pago de deuda), Deposito (fondos guardados)
// o Consumo (compra pagada con los fondos guardados).
public class Movimiento : BaseEntity
{
    public int EstudianteId { get; set; }
    public string Tipo { get; set; } = string.Empty;
    public decimal Monto { get; set; }
    public DateTime Fecha { get; set; }
    public int? VentaId { get; set; }
    public string Nota { get; set; } = string.Empty;
}

public static class TiposMovimiento
{
    public const string Fiado = "Fiado";
    public const string Abono = "Abono";
    public const string Deposito = "Deposito";
    public const string Consumo = "Consumo";

    public static readonly string[] Todos = { Fiado, Abono, Deposito, Consumo };
}
