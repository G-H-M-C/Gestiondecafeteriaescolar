import { useState, type FormEvent } from 'react'
import type { Producto } from '../types'
import { productoService } from '../services/productoService'
import { mensajeDeError, useLista } from '../hooks/useLista'
import { usePaginacion } from '../hooks/usePaginacion'
import { CATEGORIAS_BASE, emojiDeCategoria, emojiProducto, moneda, STOCK_BAJO } from '../utils'
import Confirmar from '../components/Confirmar'
import Estado from '../components/Estado'
import Icon from '../components/Icon'
import Modal from '../components/Modal'
import Paginacion from '../components/Paginacion'
import { useToast } from '../components/Toast'

interface FormProducto {
  nombre: string
  categoria: string
  precio: string
  stock: string
}

const formVacio: FormProducto = { nombre: '', categoria: 'Comidas', precio: '', stock: '' }

type FiltroStock = 'todos' | 'bajo' | 'agotado'

function validar(f: FormProducto): string {
  const nombre = f.nombre.trim()
  if (nombre.length < 2 || nombre.length > 100) {
    return 'El nombre debe tener entre 2 y 100 caracteres.'
  }
  if (f.categoria.trim() === '' || f.categoria.trim().length > 40) {
    return 'La categoría es obligatoria (máximo 40 caracteres).'
  }
  const precio = Number(f.precio)
  if (f.precio.trim() === '' || Number.isNaN(precio) || precio < 0.01 || precio > 100000) {
    return 'El precio debe estar entre 0.01 y 100000.'
  }
  const stock = Number(f.stock)
  if (f.stock.trim() === '' || !Number.isInteger(stock) || stock < 0) {
    return 'El stock debe ser un número entero de 0 en adelante.'
  }
  return ''
}

function etiquetaStock(stock: number) {
  if (stock === 0) return <span className="etiqueta agotado">Agotado</span>
  if (stock <= STOCK_BAJO) return <span className="etiqueta bajo">Stock bajo</span>
  return <span className="etiqueta ok">Disponible</span>
}

export default function Productos() {
  const { datos, cargando, error, recargar } = useLista(productoService.listar)
  const { mostrar } = useToast()
  const [busqueda, setBusqueda] = useState('')
  const [filtro, setFiltro] = useState<FiltroStock>('todos')
  const [categoriaSel, setCategoriaSel] = useState('Todas')
  const [vista, setVista] = useState<'catalogo' | 'tabla'>('catalogo')
  const [abierto, setAbierto] = useState(false)
  const [editando, setEditando] = useState<Producto | null>(null)
  const [form, setForm] = useState<FormProducto>(formVacio)
  const [errorForm, setErrorForm] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [porEliminar, setPorEliminar] = useState<Producto | null>(null)

  const filtrados = datos.filter((p) => {
    const coincide =
      p.nombre.toLowerCase().includes(busqueda.toLowerCase()) &&
      (categoriaSel === 'Todas' || p.categoria === categoriaSel)
    if (filtro === 'bajo') return coincide && p.stock > 0 && p.stock <= STOCK_BAJO
    if (filtro === 'agotado') return coincide && p.stock === 0
    return coincide
  })
  const { pagina, totalPaginas, visibles, irA } = usePaginacion(filtrados, vista === 'catalogo' ? 18 : 10)

  const categorias = Array.from(new Set([...CATEGORIAS_BASE, ...datos.map((p) => p.categoria)]))
  const cuantos = (cat: string) => datos.filter((p) => p.categoria === cat).length

  const cambiar = (campo: keyof FormProducto, valor: string) => {
    setForm({ ...form, [campo]: valor })
  }

  const abrirNuevo = () => {
    setEditando(null)
    setForm(formVacio)
    setErrorForm('')
    setAbierto(true)
  }

  const abrirEdicion = (p: Producto) => {
    setEditando(p)
    setForm({ nombre: p.nombre, categoria: p.categoria, precio: String(p.precio), stock: String(p.stock) })
    setErrorForm('')
    setAbierto(true)
  }

  const guardar = async (e: FormEvent) => {
    e.preventDefault()
    const problema = validar(form)
    if (problema) {
      setErrorForm(problema)
      return
    }
    setGuardando(true)
    setErrorForm('')
    const datosEnvio = {
      nombre: form.nombre.trim(),
      categoria: form.categoria.trim(),
      precio: Number(form.precio),
      stock: Number(form.stock),
    }
    try {
      if (editando) {
        await productoService.actualizar(editando.id, datosEnvio)
        mostrar('Producto actualizado')
      } else {
        await productoService.crear(datosEnvio)
        mostrar('Producto creado')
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
      await productoService.eliminar(porEliminar.id)
      mostrar('Producto eliminado')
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
          <h2>Productos</h2>
          <p className="descripcion">Inventario y precios de la cafetería.</p>
        </div>
        <button type="button" className="boton" onClick={abrirNuevo}>
          <Icon nombre="mas" /> Nuevo producto
        </button>
      </header>

      <div className="barra-filtros">
        <div className="buscador">
          <Icon nombre="buscar" />
          <input
            placeholder="Buscar producto"
            value={busqueda}
            onChange={(e) => {
              setBusqueda(e.target.value)
              irA(1)
            }}
          />
        </div>
        <select
          value={filtro}
          onChange={(e) => {
            setFiltro(e.target.value as FiltroStock)
            irA(1)
          }}
        >
          <option value="todos">Todo el inventario</option>
          <option value="bajo">Stock bajo</option>
          <option value="agotado">Agotados</option>
        </select>
        <div className="selector-vista">
          <button
            type="button"
            className={vista === 'catalogo' ? 'activo' : ''}
            onClick={() => {
              setVista('catalogo')
              irA(1)
            }}
          >
            Catálogo
          </button>
          <button
            type="button"
            className={vista === 'tabla' ? 'activo' : ''}
            onClick={() => {
              setVista('tabla')
              irA(1)
            }}
          >
            Tabla
          </button>
        </div>
      </div>

      <div className="chips">
        {['Todas', ...categorias].map((cat) => (
          <button
            key={cat}
            type="button"
            className={cat === categoriaSel ? 'chip activo' : 'chip'}
            onClick={() => {
              setCategoriaSel(cat)
              irA(1)
            }}
          >
            {cat !== 'Todas' && <span>{emojiDeCategoria(cat)}</span>}
            {cat}
            <small>{cat === 'Todas' ? datos.length : cuantos(cat)}</small>
          </button>
        ))}
      </div>

      <Estado
        cargando={cargando}
        error={error}
        vacio={filtrados.length === 0}
        mensajeVacio={
          datos.length === 0
            ? 'Todavía no hay productos. Crea el primero con "Nuevo producto".'
            : 'Ningún producto coincide con la búsqueda.'
        }
        onReintentar={recargar}
      />

      {!cargando && !error && filtrados.length > 0 && vista === 'catalogo' && (
        <>
          <div className="catalogo">
            {visibles.map((p) => (
              <article key={p.id} className="producto-tarjeta">
                <div className="producto-emoji">{emojiProducto(p.nombre, p.categoria)}</div>
                <span className="producto-categoria">{p.categoria}</span>
                <h3>{p.nombre}</h3>
                <div className="producto-fila">
                  <strong className="producto-precio">{moneda(p.precio)}</strong>
                  {etiquetaStock(p.stock)}
                </div>
                <span className="nota-dato">{p.stock} en inventario</span>
                <div className="producto-acciones">
                  <button
                    type="button"
                    className="boton-icono"
                    onClick={() => abrirEdicion(p)}
                    aria-label="Editar"
                  >
                    <Icon nombre="editar" />
                  </button>
                  <button
                    type="button"
                    className="boton-icono peligro"
                    onClick={() => setPorEliminar(p)}
                    aria-label="Eliminar"
                  >
                    <Icon nombre="papelera" />
                  </button>
                </div>
              </article>
            ))}
          </div>
          <div className="tarjeta-tabla">
            <Paginacion pagina={pagina} totalPaginas={totalPaginas} onCambiar={irA} />
          </div>
        </>
      )}

      {!cargando && !error && filtrados.length > 0 && vista === 'tabla' && (
        <div className="tarjeta-tabla">
          <div className="tabla-contenedor">
            <table>
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Categoría</th>
                  <th className="derecha">Precio</th>
                  <th className="derecha">Stock</th>
                  <th>Estado</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {visibles.map((p) => (
                  <tr key={p.id}>
                    <td className="destacado">
                      {emojiProducto(p.nombre, p.categoria)} {p.nombre}
                    </td>
                    <td>{p.categoria}</td>
                    <td className="derecha">{moneda(p.precio)}</td>
                    <td className="derecha">{p.stock}</td>
                    <td>{etiquetaStock(p.stock)}</td>
                    <td className="acciones">
                      <button
                        type="button"
                        className="boton-icono"
                        onClick={() => abrirEdicion(p)}
                        aria-label="Editar"
                      >
                        <Icon nombre="editar" />
                      </button>
                      <button
                        type="button"
                        className="boton-icono peligro"
                        onClick={() => setPorEliminar(p)}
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
        <Modal titulo={editando ? 'Editar producto' : 'Nuevo producto'} onCerrar={() => setAbierto(false)}>
          <form onSubmit={guardar}>
            <label>
              Nombre
              <input value={form.nombre} onChange={(e) => cambiar('nombre', e.target.value)} />
            </label>
            <label>
              Categoría
              <input
                list="lista-categorias"
                value={form.categoria}
                onChange={(e) => cambiar('categoria', e.target.value)}
              />
              <datalist id="lista-categorias">
                {categorias.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </label>
            <div className="fila">
              <label>
                Precio
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.precio}
                  onChange={(e) => cambiar('precio', e.target.value)}
                />
              </label>
              <label>
                Stock
                <input
                  type="number"
                  min="0"
                  value={form.stock}
                  onChange={(e) => cambiar('stock', e.target.value)}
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
          titulo="Eliminar producto"
          mensaje={`¿Eliminar el producto "${porEliminar.nombre}"? Esta acción no se puede deshacer.`}
          onConfirmar={eliminar}
          onCancelar={() => setPorEliminar(null)}
        />
      )}
    </section>
  )
}
