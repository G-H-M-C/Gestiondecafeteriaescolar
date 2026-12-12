import { useState } from 'react'
import type { DetalleVenta, DetalleVentaInput, Venta } from '../types'
import { detalleVentaService } from '../services/detalleVentaService'
import { estudianteService } from '../services/estudianteService'
import { productoService } from '../services/productoService'
import { ventaService } from '../services/ventaService'
import { mensajeDeError, useLista } from '../hooks/useLista'
import { usePaginacion } from '../hooks/usePaginacion'
import { fechaHoraCorta, moneda } from '../utils'
import Confirmar from '../components/Confirmar'
import Estado from '../components/Estado'
import FormularioDetalle from '../components/FormularioDetalle'
import Icon from '../components/Icon'
import Modal from '../components/Modal'
import Paginacion from '../components/Paginacion'
import { useToast } from '../components/Toast'

export default function Detalles() {
  const detalles = useLista(detalleVentaService.listar)
  const ventas = useLista(ventaService.listar)
  const productos = useLista(productoService.listar)
  const estudiantes = useLista(estudianteService.listar)
  const { mostrar } = useToast()

  const [busqueda, setBusqueda] = useState('')
  const [ventaFiltro, setVentaFiltro] = useState('')
  const [abierto, setAbierto] = useState(false)
  const [editando, setEditando] = useState<DetalleVenta | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [errorForm, setErrorForm] = useState('')
  const [porEliminar, setPorEliminar] = useState<DetalleVenta | null>(null)

  const cargando = detalles.cargando || ventas.cargando || productos.cargando || estudiantes.cargando
  const error = detalles.error || ventas.error || productos.error || estudiantes.error

  const reintentar = () => {
    detalles.recargar()
    ventas.recargar()
    productos.recargar()
    estudiantes.recargar()
  }

  const nombreEstudiante = (id: number) =>
    estudiantes.datos.find((e) => e.id === id)?.nombre ?? `Estudiante #${id}`
  const nombreProducto = (id: number) =>
    productos.datos.find((p) => p.id === id)?.nombre ?? `Producto #${id}`
  const etiquetaVenta = (v: Venta) =>
    `#${v.id} · ${nombreEstudiante(v.estudianteId)} · ${fechaHoraCorta(v.fecha)}`
  const estudianteDeVenta = (ventaId: number) => {
    const v = ventas.datos.find((x) => x.id === ventaId)
    return v ? nombreEstudiante(v.estudianteId) : '-'
  }

  const ventasOrdenadas = [...ventas.datos].sort((a, b) => b.fecha.localeCompare(a.fecha))
  const ordenados = [...detalles.datos].sort((a, b) => b.id - a.id)
  const filtrados = ordenados.filter((d) => {
    const coincide = nombreProducto(d.productoId).toLowerCase().includes(busqueda.toLowerCase())
    return coincide && (ventaFiltro === '' || d.ventaId === Number(ventaFiltro))
  })
  const { pagina, totalPaginas, visibles, irA } = usePaginacion(filtrados)

  const abrirNuevo = () => {
    setEditando(null)
    setErrorForm('')
    setAbierto(true)
  }

  const abrirEdicion = (d: DetalleVenta) => {
    setEditando(d)
    setErrorForm('')
    setAbierto(true)
  }

  // Al guardar un detalle la API recalcula el total de la venta, por eso se recarga también.
  const recargarTodo = async () => {
    await Promise.all([detalles.recargar(), ventas.recargar()])
  }

  const guardar = async (datos: DetalleVentaInput) => {
    setGuardando(true)
    setErrorForm('')
    try {
      if (editando) {
        await detalleVentaService.actualizar(editando.id, datos)
        mostrar('Detalle actualizado')
      } else {
        await detalleVentaService.crear(datos)
        mostrar('Detalle registrado')
      }
      setAbierto(false)
      await recargarTodo()
    } catch (err) {
      setErrorForm(mensajeDeError(err))
    } finally {
      setGuardando(false)
    }
  }

  const eliminar = async () => {
    if (!porEliminar) return
    try {
      await detalleVentaService.eliminar(porEliminar.id)
      mostrar('Detalle eliminado')
      await recargarTodo()
    } catch (err) {
      mostrar(mensajeDeError(err), 'error')
    }
    setPorEliminar(null)
  }

  const sinDatosBase = ventas.datos.length === 0 || productos.datos.length === 0

  return (
    <section>
      <header className="encabezado">
        <div>
          <h2>Detalles de venta</h2>
          <p className="descripcion">Productos vendidos en cada venta, con su precio y subtotal.</p>
        </div>
        <button
          type="button"
          className="boton"
          onClick={abrirNuevo}
          disabled={sinDatosBase}
          title={sinDatosBase ? 'Necesitas al menos una venta y un producto' : undefined}
        >
          <Icon nombre="mas" /> Nuevo detalle
        </button>
      </header>

      <div className="barra-filtros">
        <div className="buscador">
          <Icon nombre="buscar" />
          <input
            placeholder="Buscar por producto"
            value={busqueda}
            onChange={(e) => {
              setBusqueda(e.target.value)
              irA(1)
            }}
          />
        </div>
        <select
          value={ventaFiltro}
          onChange={(e) => {
            setVentaFiltro(e.target.value)
            irA(1)
          }}
        >
          <option value="">Todas las ventas</option>
          {ventasOrdenadas.map((v) => (
            <option key={v.id} value={v.id}>
              {etiquetaVenta(v)}
            </option>
          ))}
        </select>
      </div>

      <Estado
        cargando={cargando}
        error={error}
        vacio={filtrados.length === 0}
        mensajeVacio={
          detalles.datos.length === 0
            ? 'Todavía no hay detalles. Agrégalos desde una venta o con "Nuevo detalle".'
            : 'Ningún detalle coincide con los filtros.'
        }
        onReintentar={reintentar}
      />

      {!cargando && !error && filtrados.length > 0 && (
        <div className="tarjeta-tabla">
          <div className="tabla-contenedor">
            <table>
              <thead>
                <tr>
                  <th>Venta</th>
                  <th>Producto</th>
                  <th className="derecha">Cantidad</th>
                  <th className="derecha">Precio</th>
                  <th className="derecha">Subtotal</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {visibles.map((d) => (
                  <tr key={d.id}>
                    <td>
                      #{d.ventaId} · {estudianteDeVenta(d.ventaId)}
                    </td>
                    <td className="destacado">{nombreProducto(d.productoId)}</td>
                    <td className="derecha">{d.cantidad}</td>
                    <td className="derecha">{moneda(d.precioUnitario)}</td>
                    <td className="derecha destacado">{moneda(d.subtotal)}</td>
                    <td className="acciones">
                      <button
                        type="button"
                        className="boton-icono"
                        onClick={() => abrirEdicion(d)}
                        aria-label="Editar"
                      >
                        <Icon nombre="editar" />
                      </button>
                      <button
                        type="button"
                        className="boton-icono peligro"
                        onClick={() => setPorEliminar(d)}
                        aria-label="Eliminar"
                      >
                        <Icon nombre="papelera" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Paginacion pagina={pagina} totalPaginas={totalPaginas} onCambiar={irA} />
        </div>
      )}

      {abierto && (
        <Modal titulo={editando ? 'Editar detalle' : 'Nuevo detalle'} onCerrar={() => setAbierto(false)}>
          <FormularioDetalle
            ventas={ventasOrdenadas}
            productos={productos.datos}
            etiquetaVenta={etiquetaVenta}
            editando={editando}
            guardando={guardando}
            error={errorForm}
            onGuardar={guardar}
            onCancelar={() => setAbierto(false)}
          />
        </Modal>
      )}

      {porEliminar && (
        <Confirmar
          titulo="Eliminar detalle"
          mensaje={`¿Eliminar ${nombreProducto(porEliminar.productoId)} de la venta #${porEliminar.ventaId}?`}
          onConfirmar={eliminar}
          onCancelar={() => setPorEliminar(null)}
        />
      )}
    </section>
  )
}
