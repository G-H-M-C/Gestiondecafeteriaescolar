import type { DetalleVenta, DetalleVentaInput } from '../types'
import { crearServicio } from './api'

export const detalleVentaService = crearServicio<DetalleVenta, DetalleVentaInput>('DetallesVenta')
