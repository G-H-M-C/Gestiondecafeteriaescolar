using GestionCafeteriaEscolar.Application.Core;
using GestionCafeteriaEscolar.Application.Dtos;
using GestionCafeteriaEscolar.Domain.Entities;
using GestionCafeteriaEscolar.Infrastructure.Repositories;

namespace GestionCafeteriaEscolar.Application.Services;

public class MovimientoService
{
    private readonly MovimientoRepository _movimientoRepository;
    private readonly EstudianteRepository _estudianteRepository;

    public MovimientoService(
        MovimientoRepository movimientoRepository,
        EstudianteRepository estudianteRepository)
    {
        _movimientoRepository = movimientoRepository;
        _estudianteRepository = estudianteRepository;
    }

    public async Task<ServiceResult<IEnumerable<MovimientoResponseDto>>> GetAllAsync()
    {
        var movimientos = await _movimientoRepository.GetAllAsync();

        return ServiceResult<IEnumerable<MovimientoResponseDto>>.Ok(movimientos.Select(ToResponse));
    }

    public async Task<ServiceResult<MovimientoResponseDto>> GetByIdAsync(int id)
    {
        var movimiento = await _movimientoRepository.GetByIdAsync(id);
        if (movimiento is null)
        {
            return ServiceResult<MovimientoResponseDto>.NotFound();
        }

        return ServiceResult<MovimientoResponseDto>.Ok(ToResponse(movimiento));
    }

    public async Task<ServiceResult<MovimientoResponseDto>> CreateAsync(MovimientoCreateDto dto)
    {
        if (!TiposMovimiento.Todos.Contains(dto.Tipo))
        {
            return ServiceResult<MovimientoResponseDto>.Invalid(
                "El tipo debe ser Fiado, Abono, Deposito o Consumo.");
        }

        if (dto.Monto <= 0 || dto.Monto > 100000)
        {
            return ServiceResult<MovimientoResponseDto>.Invalid("El monto debe estar entre 0.01 y 100000.");
        }

        var estudiante = await _estudianteRepository.GetByIdAsync(dto.EstudianteId);
        if (estudiante is null)
        {
            return ServiceResult<MovimientoResponseDto>.Invalid("El estudiante indicado no existe.");
        }

        var anteriores = await _movimientoRepository.GetByEstudianteAsync(dto.EstudianteId);
        var (deuda, fondos) = Calcular(anteriores);

        if (dto.Tipo == TiposMovimiento.Abono && dto.Monto > deuda)
        {
            return ServiceResult<MovimientoResponseDto>.Invalid(
                $"El abono no puede ser mayor que la deuda actual ({deuda:0.00}).");
        }

        if (dto.Tipo == TiposMovimiento.Consumo && dto.Monto > fondos)
        {
            return ServiceResult<MovimientoResponseDto>.Invalid(
                $"Los fondos disponibles no alcanzan ({fondos:0.00}).");
        }

        var movimiento = new Movimiento
        {
            EstudianteId = dto.EstudianteId,
            Tipo = dto.Tipo,
            Monto = dto.Monto,
            Fecha = DateTime.Now,
            VentaId = dto.VentaId,
            Nota = (dto.Nota ?? string.Empty).Trim()
        };

        await _movimientoRepository.AddAsync(movimiento);

        return ServiceResult<MovimientoResponseDto>.Created(ToResponse(movimiento));
    }

    public async Task<ServiceResult<bool>> DeleteAsync(int id)
    {
        var movimiento = await _movimientoRepository.GetByIdAsync(id);
        if (movimiento is null)
        {
            return ServiceResult<bool>.NotFound();
        }

        // Al borrar un movimiento, la cuenta del estudiante no puede quedar en negativo.
        var restantes = (await _movimientoRepository.GetByEstudianteAsync(movimiento.EstudianteId))
            .Where(m => m.Id != id)
            .ToList();
        var (deuda, fondos) = Calcular(restantes);
        if (deuda < 0 || fondos < 0)
        {
            return ServiceResult<bool>.Invalid(
                "No se puede eliminar este movimiento porque dejaría la cuenta del estudiante en negativo.");
        }

        await _movimientoRepository.DeleteAsync(movimiento);

        return ServiceResult<bool>.NoContent();
    }

    // Deuda = fiado - abonos. Fondos = depósitos - consumos.
    private static (decimal Deuda, decimal Fondos) Calcular(IEnumerable<Movimiento> movimientos)
    {
        decimal deuda = 0;
        decimal fondos = 0;

        foreach (var m in movimientos.OrderBy(m => m.Id))
        {
            switch (m.Tipo)
            {
                case TiposMovimiento.Fiado:
                    deuda += m.Monto;
                    break;
                case TiposMovimiento.Abono:
                    deuda -= m.Monto;
                    break;
                case TiposMovimiento.Deposito:
                    fondos += m.Monto;
                    break;
                case TiposMovimiento.Consumo:
                    fondos -= m.Monto;
                    break;
            }
        }

        return (deuda, fondos);
    }

    private static MovimientoResponseDto ToResponse(Movimiento movimiento)
    {
        return new MovimientoResponseDto
        {
            Id = movimiento.Id,
            EstudianteId = movimiento.EstudianteId,
            Tipo = movimiento.Tipo,
            Monto = movimiento.Monto,
            Fecha = movimiento.Fecha,
            VentaId = movimiento.VentaId,
            Nota = movimiento.Nota
        };
    }
}
