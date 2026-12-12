namespace GestionCafeteriaEscolar.Application.Dtos;

public class MovimientoResponseDto
{
    public int Id { get; set; }
    public int EstudianteId { get; set; }
    public string Tipo { get; set; } = string.Empty;
    public decimal Monto { get; set; }
    public DateTime Fecha { get; set; }
    public int? VentaId { get; set; }
    public string Nota { get; set; } = string.Empty;
}
