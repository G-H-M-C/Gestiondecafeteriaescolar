import type { Producto, ProductoInput } from '../types'
import { crearServicio } from './api'

export const productoService = crearServicio<Producto, ProductoInput>('Productos')
