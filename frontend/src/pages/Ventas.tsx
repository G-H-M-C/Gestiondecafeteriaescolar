import { useState, type FormEvent } from 'react'
import type { Movimiento, Venta } from '../types'
import { detalleVentaService } from '../services/detalleVentaService'
import { estudianteService } from '../services/estudianteService'
import { movimientoService } from '../services/movimientoService'
import { productoService } from '../services/productoService'
import { ventaService } from '../services/ventaService'
import { mensajeDeError, useLista } from '../hooks/useLista'
import { usePaginacion } from '../hooks/usePaginacion'
import { calcularCuenta, claveDia, fechaHoraCorta, moneda } from '../utils'
import Confirmar from '../components/Confirmar'
import Estado from '../components/Estado'
import Icon from '../components/Icon'
import Modal from '../components/Modal'
import Paginacion from '../components/Paginacion'
import { useToast } from '../components/Toast'
import VentaDetalle from '../components/VentaDetalle'

export default function Ventas() {
  const ventas = useLista(ventaService.listar)
  const estudiantes = useLista(estudianteService.listar)
  const detalles = useLista(detalleVentaService.listar)
  const productos = useLista(productoService.listar)
  const movimientos = useLista(movimientoService.listar)
  const { mostrar } = useToast()

  const [busqueda, setBusqueda] = useState('')
  const [fecha, setFecha] = useState('')
  // 'nueva' abre el formulario para crear; una Venta abre el formulario para editarla.
  const [formularioVenta, setFormularioVenta] = useState<'nueva' | Venta | null>(null)
  const [estudianteId, setEstudianteId] = useState('')
  const [errorForm, setErrorForm] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [detalleId, setDetalleId] = useState<number | null>(null)
  const [porEliminar, setPorEliminar] = useState<Venta | null>(null)
  const [cobro, setCobro] = useState<{ venta: Venta; tipo: 'Fiado' | 'Consumo' } | null>(null)

  const cargando = ventas.cargando || estudiantes.cargando || detalles.cargando || productos.cargando
  const error = ventas.error || estudiantes.error || detalles.error || productos.error

  const reintentar = () => {
    ventas.recargar()
    estudiantes.recargar()
    detalles.recargar()
    productos.recargar()
  }

  // Cuando cambia un detalle, el total de la venta cambia en la API, así que se recargan ambos.
  const recargarVentasYDetalles = async () => {
    await Promise.all([ventas.recargar(), detalles.recargar()])
  }

  const nombreEstudiante = (id: number) => {
    const e = estudiantes.datos.find((x) => x.id === id)
    return e ? `${e.nombre} (${e.matricula})` : `Estudiante #${id}`
  }

  const pagoDe = (ventaId: number): Movimiento | undefined =>
    movimientos.datos.find((m) => m.ventaId === ventaId && (m.tipo === 'Fiado' || m.tipo === 'Consumo'))

  const cobrar = async () => {
    if (!cobro) return
    try {
      await movimientoService.crear({
        estudianteId: cobro.venta.estudianteId,
        tipo: cobro.tipo,
        monto: cobro.venta.total,
        ventaId: cobro.venta.id,
        nota: `Venta #${cobro.venta.id}`,
      })
      mostrar(cobro.tipo === 'Fiado' ? 'Venta fiada a la cuenta del estudiante' : 'Venta pagada con fondos')
      await movimientos.recargar()
    } catch (err) {
      mostrar(mensajeDeError(err), 'error')
    }
    setCobro(null)
  }

  const cantidadProductos = (ventaId: number) =>
    detalles.datos
      .filter((d) => d.ventaId === ventaId)
      .reduce((suma, d) => suma + d.cantidad, 0)

  const ordenadas = [...ventas.datos].sort((a, b) => b.fecha.localeCompare(a.fecha))
  const filtradas = ordenadas.filter((v) => {
    const coincide = nombreEstudiante(v.estudianteId).toLowerCase().includes(busqueda.toLowerCase())
    return coincide && (fecha === '' || claveDia(v.fecha) === fecha)
  })
  const { pagina, totalPaginas, visibles, irA } = usePaginacion(filtradas)

  const abrirNueva = () => {
    setEstudianteId(String(estudiantes.datos[0]?.id ?? ''))
    setErrorForm('')
    setFormularioVenta('nueva')
  }

  const abrirEdicion = (v: Venta) => {
    setEstudianteId(String(v.estudianteId))
    setErrorForm('')
    setFormularioVenta(v)
  }

  const guardar = async (e: FormEvent) => {
    e.preventDefault()
    if (estudianteId === '') {
      setErrorForm('Selecciona un estudiante.')
      return
    }
    setGuardando(true)
    setErrorForm('')
    try {
      if (formularioVenta !== null && formularioVenta !== 'nueva') {
        await ventaService.actualizar(formularioVenta.id, { estudianteId: Number(estudianteId) })
        mostrar('Venta actualizada')
        setFormularioVenta(null)
        await ventas.recargar()
      } else {
        const nueva = await ventaService.crear({ estudianteId: Number(estudianteId) })
        mostrar('Venta creada. Agrega los productos.')
        setFormularioVenta(null)
        await ventas.recargar()
        setDetalleId(nueva.id)
      }
    } catch (err) {
      setErrorForm(mensajeDeError(err))
    } finally {
      setGuardando(false)
    }
  }

  const eliminar = async () => {
    if (!porEliminar) return
    try {
      await ventaService.eliminar(porEliminar.id)
      mostrar('Venta eliminada')
      await recargarVentasYDetalles()
    } catch (err) {
      mostrar(mensajeDeError(err), 'error')
    }
    setPorEliminar(null)
  }

  const ventaAbierta = detalleId !== null ? ventas.datos.find((v) => v.id === detalleId) : undefined

  return (
    <section>
      <header className="encabezado">
        <div>
          <h2>Ventas</h2>
          <p className="descripcion">Registro de las ventas diarias y su consumo.</p>
        </div>
        <button
          type="button"
          className="boton"
          onClick={abrirNueva}
          disabled={estudiantes.datos.length === 0}
          title={estudiantes.datos.length === 0 ? 'Primero registra un estudiante' : undefined}
        >
          <Icon nombre="mas" /> Nueva venta
        </button>
      </header>

      <div className="barra-filtros">
        <div className="buscador">
          <Icon nombre="buscar" />
          <input
            placeholder="Buscar por estudiante"
            value={busqueda}
            onChange={(e) => {
              setBusqueda(e.target.value)
              irA(1)
            }}
          />
        </div>
        <input
          type="date"
          value={fecha}
          onChange={(e) => {
            setFecha(e.target.value)
            irA(1)
          }}
          aria-label="Filtrar por fecha"
        />
        {fecha !== '' && (
          <button type="button" className="boton secundario" onClick={() => setFecha('')}>
            Quitar fecha
          </button>
        )}
      </div>

      <Estado
        cargando={cargando}
        error={error}
        vacio={filtradas.length === 0}
        mensajeVacio={
          ventas.datos.length === 0
            ? 'Todavía no hay ventas. Registra la primera con "Nueva venta".'
            : 'Ninguna venta coincide con los filtros.'
        }
        onReintentar={reintentar}
      />

      {!cargando && !error && filtradas.length > 0 && (
        <div className="tarjeta-tabla">
          <div className="tabla-contenedor">
            <table>
              <thead>
                <tr>
                  <th>Venta</th>
                  <th>Fecha</th>
                  <th>Estudiante</th>
                  <th className="derecha">Productos</th>
                  <th className="derecha">Total</th>
                  <th>Pago</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {visibles.map((v) => (
                  <tr key={v.id}>
                    <td>#{v.id}</td>
                    <td>{fechaHoraCorta(v.fecha)}</td>
                    <td className="destacado">{nombreEstudiante(v.estudianteId)}</td>
                    <td className="derecha">{cantidadProductos(v.id)}</td>
                    <td className="derecha destacado">{moneda(v.total)}</td>
                    <td>
                      {(() => {
                        const pago = pagoDe(v.id)
                        if (pago) {
                          return (
                            <span className={pago.tipo === 'Fiado' ? 'etiqueta bajo' : 'etiqueta ok'}>
                              {pago.tipo === 'Fiado' ? 'Fiado' : 'Con fondos'}
                            </span>
                          )
                        }
                        return <span className="etiqueta neutra">Pagada en caja</span>
                      })()}
                    </td>
                    <td className="acciones">
                      <button
                        type="button"
                        className="boton-icono"
                        onClick={() => setDetalleId(v.id)}
                        aria-label="Ver detalle"
                        title="Ver detalle"
                      >
                        <Icon nombre="ojo" />
                      </button>
                      {v.total > 0 && !pagoDe(v.id) && (
                        <>
                          <button
                            type="button"
                            className="boton-icono"
                            onClick={() => setCobro({ venta: v, tipo: 'Fiado' })}
                            aria-label="Fiar venta"
                            title="Fiar esta venta"
                          >
                            <Icon nombre="libro" />
                          </button>
                          <button
                            type="button"
                            className="boton-icono"
                            onClick={() => setCobro({ venta: v, tipo: 'Consumo' })}
                            aria-label="Pagar con fondos"
                            title="Pagar con fondos guardados"
                          >
                            <Icon nombre="billetera" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        className="boton-icono"
                        onClick={() => abrirEdicion(v)}
                        aria-label="Cambiar estudiante"
                        title="Cambiar estudiante"
                      >
                        <Icon nombre="editar" />
                      </button>
                      <button
                        type="button"
                        className="boton-icono peligro"
                        onClick={() => setPorEliminar(v)}
                        aria-label="Eliminar"
                        title="Eliminar"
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

      {formularioVenta !== null && (
        <Modal
          titulo={formularioVenta === 'nueva' ? 'Nueva venta' : `Cambiar estudiante de la venta #${formularioVenta.id}`}
          onCerrar={() => setFormularioVenta(null)}
        >
          <form onSubmit={guardar}>
            <label>
              Estudiante
              <select value={estudianteId} onChange={(e) => setEstudianteId(e.target.value)}>
                {estudiantes.datos.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nombre} ({e.matricula}) - {e.grado}
                  </option>
                ))}
              </select>
            </label>
            {formularioVenta === 'nueva' && (
              <p className="nota">La venta se crea vacía. Después podrás agregar los productos.</p>
            )}

            {errorForm && <p className="mensaje-error">{errorForm}</p>}

            <div className="pie-modal">
              <button type="button" className="boton secundario" onClick={() => setFormularioVenta(null)}>
                Cancelar
              </button>
              <button type="submit" className="boton" disabled={guardando}>
                {guardando ? 'Guardando...' : formularioVenta === 'nueva' ? 'Crear venta' : 'Guardar'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {ventaAbierta && (
        <VentaDetalle
          venta={ventaAbierta}
          estudiante={nombreEstudiante(ventaAbierta.estudianteId)}
          detalles={detalles.datos.filter((d) => d.ventaId === ventaAbierta.id)}
          productos={productos.datos}
          onCambio={recargarVentasYDetalles}
          onCerrar={() => setDetalleId(null)}
        />
      )}

      {cobro && (
        <Confirmar
          titulo={cobro.tipo === 'Fiado' ? 'Fiar venta' : 'Pagar con fondos'}
          mensaje={
            cobro.tipo === 'Fiado'
              ? `¿Fiar la venta #${cobro.venta.id} (${moneda(cobro.venta.total)}) a ${nombreEstudiante(cobro.venta.estudianteId)}? Se sumará a su deuda.`
              : `¿Pagar la venta #${cobro.venta.id} (${moneda(cobro.venta.total)}) con los fondos de ${nombreEstudiante(cobro.venta.estudianteId)}? Saldo disponible: ${moneda(calcularCuenta(movimientos.datos.filter((m) => m.estudianteId === cobro.venta.estudianteId)).fondos)}.`
          }
          textoBoton="Confirmar"
          textoProcesando="Guardando..."
          tono="normal"
          onConfirmar={cobrar}
          onCancelar={() => setCobro(null)}
        />
      )}

      {porEliminar && (
        <Confirmar
          titulo="Eliminar venta"
          mensaje={`¿Eliminar la venta #${porEliminar.id}? También se eliminarán sus productos registrados.`}
          onConfirmar={eliminar}
          onCancelar={() => setPorEliminar(null)}
        />
      )}
    </section>
  )
}
