import { useState, type FormEvent } from 'react'
import type { DetalleVenta, DetalleVentaInput, Producto, Venta } from '../types'
import { moneda } from '../utils'

interface FormularioDetalleProps {
  ventas: Venta[]
  productos: Producto[]
  etiquetaVenta: (venta: Venta) => string
  ventaFija?: number
  editando: DetalleVenta | null
  guardando: boolean
  error: string
  onGuardar: (datos: DetalleVentaInput) => void
  onCancelar?: () => void
}

// Formulario para agregar o editar una línea de venta (detalle).
// Se usa dentro del detalle de una venta y en la pantalla de Detalles de venta.
function categoriasDe(productos: { categoria: string }[]): string[] {
  return Array.from(new Set(productos.map((p) => p.categoria))).sort()
}

export default function FormularioDetalle({
  ventas,
  productos,
  etiquetaVenta,
  ventaFija,
  editando,
  guardando,
  error,
  onGuardar,
  onCancelar,
}: FormularioDetalleProps) {
  const [ventaId, setVentaId] = useState(
    String(ventaFija ?? editando?.ventaId ?? ventas[0]?.id ?? ''),
  )
  const [productoId, setProductoId] = useState(String(editando?.productoId ?? productos[0]?.id ?? ''))
  const [cantidad, setCantidad] = useState(String(editando?.cantidad ?? 1))
  const [errorLocal, setErrorLocal] = useState('')

  const producto = productos.find((p) => p.id === Number(productoId))
  const cantidadNumero = Number(cantidad)
  const subtotal = producto && cantidadNumero > 0 ? producto.precio * cantidadNumero : 0

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (ventaId === '') {
      setErrorLocal('Selecciona una venta.')
      return
    }
    if (productoId === '') {
      setErrorLocal('Selecciona un producto.')
      return
    }
    if (!Number.isInteger(cantidadNumero) || cantidadNumero < 1 || cantidadNumero > 1000) {
      setErrorLocal('La cantidad debe ser un número entero entre 1 y 1000.')
      return
    }
    setErrorLocal('')
    onGuardar({
      ventaId: Number(ventaId),
      productoId: Number(productoId),
      cantidad: cantidadNumero,
    })
  }

  return (
    <form onSubmit={enviar} className="formulario-detalle">
      {ventaFija === undefined && (
        <label>
          Venta
          <select value={ventaId} onChange={(e) => setVentaId(e.target.value)}>
            {ventas.map((v) => (
              <option key={v.id} value={v.id}>
                {etiquetaVenta(v)}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="fila">
        <label>
          Producto
          <select value={productoId} onChange={(e) => setProductoId(e.target.value)}>
            {categoriasDe(productos).map((cat) => (
              <optgroup key={cat} label={cat}>
                {productos
                  .filter((p) => p.categoria === cat)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre} - {moneda(p.precio)} (stock: {p.stock})
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="campo-corto">
          Cantidad
          <input
            type="number"
            min={1}
            max={1000}
            value={cantidad}
            onChange={(e) => setCantidad(e.target.value)}
          />
        </label>
      </div>

      <p className="subtotal-previo">
        Subtotal: <strong>{moneda(subtotal)}</strong>
      </p>

      {(errorLocal || error) && <p className="mensaje-error">{errorLocal || error}</p>}

      <div className="pie-modal">
        {onCancelar && (
          <button type="button" className="boton secundario" onClick={onCancelar}>
            Cancelar
          </button>
        )}
        <button type="submit" className="boton" disabled={guardando}>
          {guardando ? 'Guardando...' : editando ? 'Guardar cambios' : 'Agregar'}
        </button>
      </div>
    </form>
  )
}
