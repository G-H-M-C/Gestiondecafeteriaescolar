using System.ComponentModel.DataAnnotations;

namespace GestionCafeteriaEscolar.Application.Dtos;

public class MovimientoCreateDto
{
    public int EstudianteId { get; set; }

    [Required(ErrorMessage = "El tipo de movimiento es obligatorio.")]
    public string Tipo { get; set; } = string.Empty;

    [Range(0.01, 100000, ErrorMessage = "El monto debe ser mayor que 0.")]
    public decimal Monto { get; set; }

    public int? VentaId { get; set; }

    [StringLength(200)]
    public string Nota { get; set; } = string.Empty;
}
