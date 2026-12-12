import { useState } from 'react'
import type { DetalleVenta, DetalleVentaInput, Producto, Venta } from '../types'
import { detalleVentaService } from '../services/detalleVentaService'
import { mensajeDeError } from '../hooks/useLista'
import { fechaHoraCorta, moneda } from '../utils'
import Confirmar from './Confirmar'
import FormularioDetalle from './FormularioDetalle'
import Icon from './Icon'
import Modal from './Modal'
import { useToast } from './Toast'

interface VentaDetalleProps {
  venta: Venta
  estudiante: string
  detalles: DetalleVenta[]
  productos: Producto[]
  onCambio: () => Promise<void>
  onCerrar: () => void
}

// Detalle de una venta: muestra sus productos y permite agregar, editar o quitar líneas.
// El total de la venta lo recalcula la API cada vez que cambia un detalle.
export default function VentaDetalle({
  venta,
  estudiante,
  detalles,
  productos,
  onCambio,
  onCerrar,
}: VentaDetalleProps) {
  const { mostrar } = useToast()
  const [editando, setEditando] = useState<DetalleVenta | null>(null)
  const [version, setVersion] = useState(0)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [porEliminar, setPorEliminar] = useState<DetalleVenta | null>(null)

  const nombreProducto = (id: number) =>
    productos.find((p) => p.id === id)?.nombre ?? `Producto #${id}`

  const guardar = async (datos: DetalleVentaInput) => {
    setGuardando(true)
    setError('')
    try {
      if (editando) {
        await detalleVentaService.actualizar(editando.id, datos)
        mostrar('Producto de la venta actualizado')
      } else {
        await detalleVentaService.crear(datos)
        mostrar('Producto agregado a la venta')
      }
      setEditando(null)
      setVersion((v) => v + 1)
      await onCambio()
    } catch (e) {
      setError(mensajeDeError(e))
    } finally {
      setGuardando(false)
    }
  }

  const eliminar = async () => {
    if (!porEliminar) return
    try {
      await detalleVentaService.eliminar(porEliminar.id)
      mostrar('Producto quitado de la venta')
      setPorEliminar(null)
      await onCambio()
    } catch (e) {
      mostrar(mensajeDeError(e), 'error')
      setPorEliminar(null)
    }
  }

  return (
    <Modal titulo={`Venta #${venta.id}`} onCerrar={onCerrar} ancho="ancho">
      <div className="resumen-venta">
        <div>
          <span className="etiqueta-pequena">Estudiante</span>
          <strong>{estudiante}</strong>
        </div>
        <div>
          <span className="etiqueta-pequena">Fecha</span>
          <strong>{fechaHoraCorta(venta.fecha)}</strong>
        </div>
        <div>
          <span className="etiqueta-pequena">Total</span>
          <strong className="total-grande">{moneda(venta.total)}</strong>
        </div>
      </div>

      {detalles.length === 0 ? (
        <p className="estado-caja">Esta venta todavía no tiene productos. Agrega el primero abajo.</p>
      ) : (
        <div className="tabla-contenedor">
          <table>
            <thead>
              <tr>
                <th>Producto</th>
                <th className="derecha">Cantidad</th>
                <th className="derecha">Precio</th>
                <th className="derecha">Subtotal</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {detalles.map((d) => (
                <tr key={d.id}>
                  <td>{nombreProducto(d.productoId)}</td>
                  <td className="derecha">{d.cantidad}</td>
                  <td className="derecha">{moneda(d.precioUnitario)}</td>
                  <td className="derecha">{moneda(d.subtotal)}</td>
                  <td className="acciones">
                    <button
                      type="button"
                      className="boton-icono"
                      onClick={() => {
                        setEditando(d)
                        setError('')
                        setVersion((v) => v + 1)
                      }}
                      aria-label="Editar"
                    >
                      <Icon nombre="editar" />
                    </button>
                    <button
                      type="button"
                      className="boton-icono peligro"
                      onClick={() => setPorEliminar(d)}
                      aria-label="Quitar"
                    >
                      <Icon nombre="papelera" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h3 className="subtitulo">{editando ? 'Editar producto de la venta' : 'Agregar producto'}</h3>
      <FormularioDetalle
        key={`${editando?.id ?? 'nuevo'}-${version}`}
        ventas={[venta]}
        productos={productos}
        etiquetaVenta={() => ''}
        ventaFija={venta.id}
        editando={editando}
        guardando={guardando}
        error={error}
        onGuardar={guardar}
        onCancelar={
          editando
            ? () => {
                setEditando(null)
                setError('')
              }
            : undefined
        }
      />

      {porEliminar && (
        <Confirmar
          titulo="Quitar producto"
          mensaje={`¿Quitar ${nombreProducto(porEliminar.productoId)} de esta venta?`}
          textoBoton="Quitar"
          onConfirmar={eliminar}
          onCancelar={() => setPorEliminar(null)}
        />
      )}
    </Modal>
  )
}
