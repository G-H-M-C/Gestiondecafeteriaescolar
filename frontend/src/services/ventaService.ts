import type { Venta, VentaInput } from '../types'
import { crearServicio } from './api'

export const ventaService = crearServicio<Venta, VentaInput>('Ventas')
