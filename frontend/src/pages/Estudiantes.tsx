import { useState, type FormEvent } from 'react'
import type { Estudiante } from '../types'
import { estudianteService } from '../services/estudianteService'
import { mensajeDeError, useLista } from '../hooks/useLista'
import { usePaginacion } from '../hooks/usePaginacion'
import Confirmar from '../components/Confirmar'
import Estado from '../components/Estado'
import Icon from '../components/Icon'
import Modal from '../components/Modal'
import Paginacion from '../components/Paginacion'
import { useToast } from '../components/Toast'

interface FormEstudiante {
  nombre: string
  matricula: string
  grado: string
}

const formVacio: FormEstudiante = { nombre: '', matricula: '', grado: '' }

function validar(f: FormEstudiante): string {
  const nombre = f.nombre.trim()
  if (nombre.length < 2 || nombre.length > 100) {
    return 'El nombre debe tener entre 2 y 100 caracteres.'
  }
  const matricula = f.matricula.trim()
  if (matricula.length < 3 || matricula.length > 20) {
    return 'La matrícula debe tener entre 3 y 20 caracteres.'
  }
  const grado = f.grado.trim()
  if (grado.length < 1 || grado.length > 30) {
    return 'El grado es obligatorio y no puede superar los 30 caracteres.'
  }
  return ''
}

export default function Estudiantes() {
  const { datos, cargando, error, recargar } = useLista(estudianteService.listar)
  const { mostrar } = useToast()
  const [busqueda, setBusqueda] = useState('')
  const [grado, setGrado] = useState('')
  const [abierto, setAbierto] = useState(false)
  const [editando, setEditando] = useState<Estudiante | null>(null)
  const [form, setForm] = useState<FormEstudiante>(formVacio)
  const [errorForm, setErrorForm] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [porEliminar, setPorEliminar] = useState<Estudiante | null>(null)

  const grados = Array.from(new Set(datos.map((e) => e.grado))).sort()

  const filtrados = datos.filter((e) => {
    const texto = `${e.nombre} ${e.matricula}`.toLowerCase()
    return texto.includes(busqueda.toLowerCase()) && (grado === '' || e.grado === grado)
  })
  const { pagina, totalPaginas, visibles, irA } = usePaginacion(filtrados)

  const cambiar = (campo: keyof FormEstudiante, valor: string) => {
    setForm({ ...form, [campo]: valor })
  }

  const abrirNuevo = () => {
    setEditando(null)
    setForm(formVacio)
    setErrorForm('')
    setAbierto(true)
  }

  const abrirEdicion = (e: Estudiante) => {
    setEditando(e)
    setForm({ nombre: e.nombre, matricula: e.matricula, grado: e.grado })
    setErrorForm('')
    setAbierto(true)
  }

  const guardar = async (ev: FormEvent) => {
    ev.preventDefault()
    const problema = validar(form)
    if (problema) {
      setErrorForm(problema)
      return
    }
    setGuardando(true)
    setErrorForm('')
    const datosEnvio = {
      nombre: form.nombre.trim(),
      matricula: form.matricula.trim(),
      grado: form.grado.trim(),
    }
    try {
      if (editando) {
        await estudianteService.actualizar(editando.id, datosEnvio)
        mostrar('Estudiante actualizado')
      } else {
        await estudianteService.crear(datosEnvio)
        mostrar('Estudiante registrado')
      }
      setAbierto(false)
      await recargar()
    } catch (err) {
      setErrorForm(mensajeDeError(err))
    } finally {
      setGuardando(false)
    }
  }

  const eliminar = async () => {
    if (!porEliminar) return
    try {
      await estudianteService.eliminar(porEliminar.id)
      mostrar('Estudiante eliminado')
      await recargar()
    } catch (err) {
      mostrar(mensajeDeError(err), 'error')
    }
    setPorEliminar(null)
  }

  return (
    <section>
      <header className="encabezado">
        <div>
          <h2>Estudiantes</h2>
          <p className="descripcion">Alumnos que compran en la cafetería.</p>
        </div>
        <button type="button" className="boton" onClick={abrirNuevo}>
          <Icon nombre="mas" /> Nuevo estudiante
        </button>
      </header>

      <div className="barra-filtros">
        <div className="buscador">
          <Icon nombre="buscar" />
          <input
            placeholder="Buscar por nombre o matrícula"
            value={busqueda}
            onChange={(e) => {
              setBusqueda(e.target.value)
              irA(1)
            }}
          />
        </div>
        <select
          value={grado}
          onChange={(e) => {
            setGrado(e.target.value)
            irA(1)
          }}
        >
          <option value="">Todos los grados</option>
          {grados.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </div>

      <Estado
        cargando={cargando}
        error={error}
        vacio={filtrados.length === 0}
        mensajeVacio={
          datos.length === 0
            ? 'Todavía no hay estudiantes. Registra el primero con "Nuevo estudiante".'
            : 'Ningún estudiante coincide con la búsqueda.'
        }
        onReintentar={recargar}
      />

      {!cargando && !error && filtrados.length > 0 && (
        <div className="tarjeta-tabla">
          <div className="tabla-contenedor">
            <table>
              <thead>
                <tr>
                  <th>Matrícula</th>
                  <th>Nombre</th>
                  <th>Grado</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {visibles.map((e) => (
                  <tr key={e.id}>
                    <td>{e.matricula}</td>
                    <td className="destacado">{e.nombre}</td>
                    <td>
                      <span className="etiqueta lila">{e.grado}</span>
                    </td>
                    <td className="acciones">
                      <button
                        type="button"
                        className="boton-icono"
                        onClick={() => abrirEdicion(e)}
                        aria-label="Editar"
                      >
                        <Icon nombre="editar" />
                      </button>
                      <button
                        type="button"
                        className="boton-icono peligro"
                        onClick={() => setPorEliminar(e)}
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
        <Modal titulo={editando ? 'Editar estudiante' : 'Nuevo estudiante'} onCerrar={() => setAbierto(false)}>
          <form onSubmit={guardar}>
            <label>
              Nombre
              <input value={form.nombre} onChange={(e) => cambiar('nombre', e.target.value)} />
            </label>
            <div className="fila">
              <label>
                Matrícula
                <input value={form.matricula} onChange={(e) => cambiar('matricula', e.target.value)} />
              </label>
              <label>
                Grado
                <input
                  placeholder="Ej.: 5to A"
                  value={form.grado}
                  onChange={(e) => cambiar('grado', e.target.value)}
                />
              </label>
            </div>

            {errorForm && <p className="mensaje-error">{errorForm}</p>}

            <div className="pie-modal">
              <button type="button" className="boton secundario" onClick={() => setAbierto(false)}>
                Cancelar
              </button>
              <button type="submit" className="boton" disabled={guardando}>
                {guardando ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {porEliminar && (
        <Confirmar
          titulo="Eliminar estudiante"
          mensaje={`¿Eliminar a ${porEliminar.nombre}? Esta acción no se puede deshacer.`}
          onConfirmar={eliminar}
          onCancelar={() => setPorEliminar(null)}
        />
      )}
    </section>
  )
}
