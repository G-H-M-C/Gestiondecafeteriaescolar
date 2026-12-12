using GestionCafeteriaEscolar.Domain.Entities;
using GestionCafeteriaEscolar.Infrastructure.Context;
using GestionCafeteriaEscolar.Infrastructure.Core;
using Microsoft.EntityFrameworkCore;

namespace GestionCafeteriaEscolar.Infrastructure.Repositories;

public class MovimientoRepository : GenericRepository<Movimiento>
{
    public MovimientoRepository(ApplicationDbContext context) : base(context)
    {
    }

    public async Task<List<Movimiento>> GetByEstudianteAsync(int estudianteId)
    {
        return await _dbSet.AsNoTracking()
            .Where(m => m.EstudianteId == estudianteId)
            .OrderBy(m => m.Id)
            .ToListAsync();
    }
}
