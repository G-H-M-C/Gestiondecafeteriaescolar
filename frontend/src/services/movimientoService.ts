import type { Movimiento, MovimientoInput } from '../types'
import { request } from './api'

export const movimientoService = {
  listar: () => request<Movimiento[]>('Movimientos'),
  crear: (datos: MovimientoInput) =>
    request<Movimiento>('Movimientos', { method: 'POST', body: JSON.stringify(datos) }),
  eliminar: (id: number) => request<void>(`Movimientos/${id}`, { method: 'DELETE' }),
}
