// Estos tipos reflejan los DTOs de respuesta y de entrada de la API (ver Swagger).

export interface Producto {
  id: number
  nombre: string
  categoria: string
  precio: number
  stock: number
}
export type ProductoInput = Omit<Producto, 'id'>

export interface Estudiante {
  id: number
  nombre: string
  matricula: string
  grado: string
}
export type EstudianteInput = Omit<Estudiante, 'id'>

export interface Venta {
  id: number
  estudianteId: number
  fecha: string
  total: number
}
export interface VentaInput {
  estudianteId: number
}

export interface DetalleVenta {
  id: number
  ventaId: number
  productoId: number
  cantidad: number
  precioUnitario: number
  subtotal: number
}
export interface DetalleVentaInput {
  ventaId: number
  productoId: number
  cantidad: number
}

export type TipoMovimiento = 'Fiado' | 'Abono' | 'Deposito' | 'Consumo'

export interface Movimiento {
  id: number
  estudianteId: number
  tipo: TipoMovimiento
  monto: number
  fecha: string
  ventaId: number | null
  nota: string
}
export interface MovimientoInput {
  estudianteId: number
  tipo: TipoMovimiento
  monto: number
  ventaId?: number | null
  nota: string
}
