using GestionCafeteriaEscolar.Domain.Core;

namespace GestionCafeteriaEscolar.Domain.Entities;

public class Producto : BaseEntity
{
    public string Nombre { get; set; } = string.Empty;
    public string Categoria { get; set; } = "General";
    public decimal Precio { get; set; }
    public int Stock { get; set; }
}
