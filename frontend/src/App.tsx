import { NavLink, Route, Routes } from 'react-router-dom'
import Icon, { type NombreIcono } from './components/Icon'
import Detalles from './pages/Detalles'
import Cuentas from './pages/Cuentas'
import Estudiantes from './pages/Estudiantes'
import Panel from './pages/Panel'
import Productos from './pages/Productos'
import Ventas from './pages/Ventas'

interface Enlace {
  ruta: string
  texto: string
  icono: NombreIcono
}

const enlaces: Enlace[] = [
  { ruta: '/', texto: 'Panel', icono: 'panel' },
  { ruta: '/productos', texto: 'Productos', icono: 'producto' },
  { ruta: '/estudiantes', texto: 'Estudiantes', icono: 'estudiantes' },
  { ruta: '/ventas', texto: 'Ventas', icono: 'venta' },
  { ruta: '/detalles', texto: 'Detalles', icono: 'detalles' },
  { ruta: '/cuentas', texto: 'Fiado y fondos', icono: 'billetera' },
]

export default function App() {
  return (
    <div className="app">
      <header className="cabecera-app">
        <div className="marca">
          <span className="logo">
            <Icon nombre="taza" tamano={22} />
          </span>
          <div>
            <strong>Cafetería Escolar</strong>
            <span>Gestión de productos, estudiantes y ventas</span>
          </div>
        </div>
        <nav className="navegacion">
          {enlaces.map((e) => (
            <NavLink
              key={e.ruta}
              to={e.ruta}
              end={e.ruta === '/'}
              className={({ isActive }) => (isActive ? 'enlace activo' : 'enlace')}
            >
              <Icon nombre={e.icono} tamano={16} />
              {e.texto}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="contenido">
        <Routes>
          <Route path="/" element={<Panel />} />
          <Route path="/productos" element={<Productos />} />
          <Route path="/estudiantes" element={<Estudiantes />} />
          <Route path="/ventas" element={<Ventas />} />
          <Route path="/detalles" element={<Detalles />} />
          <Route path="/cuentas" element={<Cuentas />} />
        </Routes>
      </main>
    </div>
  )
}
