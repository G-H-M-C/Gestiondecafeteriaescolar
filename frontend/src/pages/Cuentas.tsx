import { useState, type FormEvent } from 'react'
import type { Estudiante, Movimiento, TipoMovimiento } from '../types'
import { estudianteService } from '../services/estudianteService'
import { movimientoService } from '../services/movimientoService'
import { mensajeDeError, useLista } from '../hooks/useLista'
import { calcularCuenta, fechaHoraCorta, moneda, NOMBRE_MOVIMIENTO } from '../utils'
import Confirmar from '../components/Confirmar'
import Estado from '../components/Estado'
import Icon from '../components/Icon'
import Modal from '../components/Modal'
import { useToast } from '../components/Toast'

type Filtro = 'todos' | 'deuda' | 'fondos'

interface Accion {
  estudiante: Estudiante
  tipo: TipoMovimiento
}

const textoAccion: Record<string, { titulo: string; ayuda: string; boton: string }> = {
  Fiado: {
    titulo: 'Registrar compra fiada',
    ayuda: 'El estudiante se lleva productos ahora y los paga después. Se suma a su deuda.',
    boton: 'Registrar fiado',
  },
  Abono: {
    titulo: 'Abonar a la deuda',
    ayuda: 'El estudiante paga una parte o toda su deuda. No puede abonar más de lo que debe.',
    boton: 'Registrar abono',
  },
  Deposito: {
    titulo: 'Depositar fondos',
    ayuda: 'El estudiante deja dinero guardado para consumir en la cafetería.',
    boton: 'Depositar',
  },
  Consumo: {
    titulo: 'Cobrar con fondos',
    ayuda: 'Se descuenta de los fondos guardados. No puede superar el saldo disponible.',
    boton: 'Cobrar',
  },
}

export default function Cuentas() {
  const estudiantes = useLista(estudianteService.listar)
  const movimientos = useLista(movimientoService.listar)
  const { mostrar } = useToast()

  const [busqueda, setBusqueda] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [accion, setAccion] = useState<Accion | null>(null)
  const [monto, setMonto] = useState('')
  const [nota, setNota] = useState('')
  const [errorForm, setErrorForm] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [historialDe, setHistorialDe] = useState<Estudiante | null>(null)
  const [porEliminar, setPorEliminar] = useState<Movimiento | null>(null)

  const cargando = estudiantes.cargando || movimientos.cargando
  const error = estudiantes.error || movimientos.error
  const reintentar = () => {
    estudiantes.recargar()
    movimientos.recargar()
  }

  const movimientosDe = (id: number) => movimientos.datos.filter((m) => m.estudianteId === id)

  const filas = estudiantes.datos
    .map((e) => ({ estudiante: e, cuenta: calcularCuenta(movimientosDe(e.id)) }))
    .filter(({ estudiante, cuenta }) => {
      const texto = `${estudiante.nombre} ${estudiante.matricula}`.toLowerCase()
      if (!texto.includes(busqueda.toLowerCase())) return false
      if (filtro === 'deuda') return cuenta.deuda > 0
      if (filtro === 'fondos') return cuenta.fondos > 0
      return true
    })

  const deudaTotal = estudiantes.datos.reduce((s, e) => s + calcularCuenta(movimientosDe(e.id)).deuda, 0)
  const fondosTotal = estudiantes.datos.reduce((s, e) => s + calcularCuenta(movimientosDe(e.id)).fondos, 0)
  const conDeuda = estudiantes.datos.filter((e) => calcularCuenta(movimientosDe(e.id)).deuda > 0).length

  const abrirAccion = (estudiante: Estudiante, tipo: TipoMovimiento) => {
    setAccion({ estudiante, tipo })
    setMonto('')
    setNota('')
    setErrorForm('')
  }

  const guardar = async (e: FormEvent) => {
    e.preventDefault()
    if (!accion) return
    const valor = Number(monto)
    if (monto.trim() === '' || Number.isNaN(valor) || valor < 0.01 || valor > 100000) {
      setErrorForm('El monto debe estar entre 0.01 y 100000.')
      return
    }
    setGuardando(true)
    setErrorForm('')
    try {
      await movimientoService.crear({
        estudianteId: accion.estudiante.id,
        tipo: accion.tipo,
        monto: valor,
        nota: nota.trim(),
      })
      mostrar('Movimiento registrado')
      setAccion(null)
      await movimientos.recargar()
    } catch (err) {
      setErrorForm(mensajeDeError(err))
    } finally {
      setGuardando(false)
    }
  }

  const eliminar = async () => {
    if (!porEliminar) return
    try {
      await movimientoService.eliminar(porEliminar.id)
      mostrar('Movimiento eliminado')
      await movimientos.recargar()
    } catch (err) {
      mostrar(mensajeDeError(err), 'error')
    }
    setPorEliminar(null)
  }

  const cuentaAccion = accion ? calcularCuenta(movimientosDe(accion.estudiante.id)) : null

  return (
    <section>
      <header className="encabezado">
        <div>
          <h2>Fiado y fondos</h2>
          <p className="descripcion">Deudas de los estudiantes y dinero que dejan guardado para consumir.</p>
        </div>
      </header>

      <div className="rejilla-datos">
        <div className="tarjeta-dato">
          <div className="icono-circulo">
            <Icon nombre="libro" tamano={20} />
          </div>
          <div>
            <span className="etiqueta-pequena">Deuda total</span>
            <strong className="valor">{moneda(deudaTotal)}</strong>
            <span className="nota-dato">{conDeuda} estudiantes con deuda</span>
          </div>
        </div>
        <div className="tarjeta-dato">
          <div className="icono-circulo">
            <Icon nombre="billetera" tamano={20} />
          </div>
          <div>
            <span className="etiqueta-pequena">Fondos guardados</span>
            <strong className="valor">{moneda(fondosTotal)}</strong>
            <span className="nota-dato">disponibles para consumir</span>
          </div>
        </div>
        <div className="tarjeta-dato">
          <div className="icono-circulo">
            <Icon nombre="estudiantes" tamano={20} />
          </div>
          <div>
            <span className="etiqueta-pequena">Estudiantes</span>
            <strong className="valor">{estudiantes.datos.length}</strong>
            <span className="nota-dato">con cuenta en la cafetería</span>
          </div>
        </div>
        <div className="tarjeta-dato">
          <div className="icono-circulo">
            <Icon nombre="detalles" tamano={20} />
          </div>
          <div>
            <span className="etiqueta-pequena">Movimientos</span>
            <strong className="valor">{movimientos.datos.length}</strong>
            <span className="nota-dato">registrados en total</span>
          </div>
        </div>
      </div>

      <div className="barra-filtros separada">
        <div className="buscador">
          <Icon nombre="buscar" />
          <input
            placeholder="Buscar estudiante o matrícula"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
        <select value={filtro} onChange={(e) => setFiltro(e.target.value as Filtro)}>
          <option value="todos">Todos los estudiantes</option>
          <option value="deuda">Con deuda</option>
          <option value="fondos">Con fondos</option>
        </select>
      </div>

      <Estado
        cargando={cargando}
        error={error}
        vacio={filas.length === 0}
        mensajeVacio={
          estudiantes.datos.length === 0
            ? 'Primero registra estudiantes para manejar sus cuentas.'
            : 'Ningún estudiante coincide con la búsqueda.'
        }
        onReintentar={reintentar}
      />

      {!cargando && !error && filas.length > 0 && (
        <div className="cuentas">
          {filas.map(({ estudiante, cuenta }) => (
            <article key={estudiante.id} className="cuenta-tarjeta">
              <header>
                <span className="avatar">{estudiante.nombre.charAt(0)}</span>
                <div>
                  <strong>{estudiante.nombre}</strong>
                  <span className="nota-dato">
                    {estudiante.matricula} · {estudiante.grado}
                  </span>
                </div>
              </header>
              <div className="cuenta-saldos">
                <div>
                  <span className="etiqueta-pequena">Debe</span>
                  <strong className={cuenta.deuda > 0 ? 'monto-deuda' : 'monto-cero'}>{moneda(cuenta.deuda)}</strong>
                </div>
                <div>
                  <span className="etiqueta-pequena">Fondos</span>
                  <strong className={cuenta.fondos > 0 ? 'monto-fondos' : 'monto-cero'}>{moneda(cuenta.fondos)}</strong>
                </div>
              </div>
              <div className="cuenta-botones">
                <button type="button" className="boton chico" onClick={() => abrirAccion(estudiante, 'Deposito')}>
                  Depositar
                </button>
                <button type="button" className="boton chico secundario" onClick={() => abrirAccion(estudiante, 'Fiado')}>
                  Fiar
                </button>
                <button
                  type="button"
                  className="boton chico secundario"
                  disabled={cuenta.deuda <= 0}
                  onClick={() => abrirAccion(estudiante, 'Abono')}
                >
                  Abonar
                </button>
                <button
                  type="button"
                  className="boton chico secundario"
                  disabled={cuenta.fondos <= 0}
                  onClick={() => abrirAccion(estudiante, 'Consumo')}
                >
                  Usar fondos
                </button>
              </div>
              <button type="button" className="enlace-historial" onClick={() => setHistorialDe(estudiante)}>
                <Icon nombre="ojo" tamano={15} /> Ver historial ({movimientosDe(estudiante.id).length})
              </button>
            </article>
          ))}
        </div>
      )}

      {accion && cuentaAccion && (
        <Modal titulo={`${textoAccion[accion.tipo].titulo}`} onCerrar={() => setAccion(null)}>
          <form onSubmit={guardar}>
            <p className="nota">
              <strong>{accion.estudiante.nombre}</strong> · Debe {moneda(cuentaAccion.deuda)} · Fondos{' '}
              {moneda(cuentaAccion.fondos)}
            </p>
            <p className="nota">{textoAccion[accion.tipo].ayuda}</p>
            <label>
              Monto
              <input
                type="number"
                step="0.01"
                min="0"
                value={monto}
                onChange={(e) => setMonto(e.target.value)}
                autoFocus
              />
            </label>
            <label>
              Nota (opcional)
              <input
                value={nota}
                maxLength={200}
                placeholder="Ejemplo: almuerzo del lunes"
                onChange={(e) => setNota(e.target.value)}
              />
            </label>
            {errorForm && <p className="mensaje-error">{errorForm}</p>}
            <div className="pie-modal">
              <button type="button" className="boton secundario" onClick={() => setAccion(null)}>
                Cancelar
              </button>
              <button type="submit" className="boton" disabled={guardando}>
                {guardando ? 'Guardando...' : textoAccion[accion.tipo].boton}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {historialDe && (
        <Modal titulo={`Historial de ${historialDe.nombre}`} ancho="ancho" onCerrar={() => setHistorialDe(null)}>
          {movimientosDe(historialDe.id).length === 0 ? (
            <p className="estado-caja">Este estudiante todavía no tiene movimientos.</p>
          ) : (
            <div className="tabla-contenedor">
              <table>
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Movimiento</th>
                    <th>Nota</th>
                    <th className="derecha">Monto</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {[...movimientosDe(historialDe.id)].reverse().map((m) => (
                    <tr key={m.id}>
                      <td>{fechaHoraCorta(m.fecha)}</td>
                      <td>
                        {NOMBRE_MOVIMIENTO[m.tipo] ?? m.tipo}
                        {m.ventaId !== null && ` (venta #${m.ventaId})`}
                      </td>
                      <td>{m.nota || '-'}</td>
                      <td className="derecha destacado">{moneda(m.monto)}</td>
                      <td className="acciones">
                        <button
                          type="button"
                          className="boton-icono peligro"
                          onClick={() => setPorEliminar(m)}
                          aria-label="Eliminar movimiento"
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
        </Modal>
      )}

      {porEliminar && (
        <Confirmar
          titulo="Eliminar movimiento"
          mensaje={`¿Eliminar este movimiento de ${moneda(porEliminar.monto)}? Cambiará el saldo del estudiante.`}
          onConfirmar={eliminar}
          onCancelar={() => setPorEliminar(null)}
        />
      )}
    </section>
  )
}
