import { detalleVentaService } from '../services/detalleVentaService'
import { estudianteService } from '../services/estudianteService'
import { movimientoService } from '../services/movimientoService'
import { productoService } from '../services/productoService'
import { ventaService } from '../services/ventaService'
import { useLista } from '../hooks/useLista'
import {
  STOCK_BAJO,
  calcularCuenta,
  claveDia,
  emojiDeCategoria,
  etiquetaDia,
  fechaHoraCorta,
  fechaLarga,
  hoyClave,
  moneda,
  ultimosDias,
} from '../utils'
import Estado from '../components/Estado'
import Icon, { type NombreIcono } from '../components/Icon'

interface TarjetaProps {
  icono: NombreIcono
  titulo: string
  valor: string
  nota?: string
}

function Tarjeta({ icono, titulo, valor, nota }: TarjetaProps) {
  return (
    <div className="tarjeta-dato">
      <div className="icono-circulo">
        <Icon nombre={icono} tamano={20} />
      </div>
      <div>
        <span className="etiqueta-pequena">{titulo}</span>
        <strong className="valor">{valor}</strong>
        {nota && <span className="nota-dato">{nota}</span>}
      </div>
    </div>
  )
}

export default function Panel() {
  const ventas = useLista(ventaService.listar)
  const detalles = useLista(detalleVentaService.listar)
  const productos = useLista(productoService.listar)
  const estudiantes = useLista(estudianteService.listar)
  const movimientos = useLista(movimientoService.listar)

  const cargando = ventas.cargando || detalles.cargando || productos.cargando || estudiantes.cargando || movimientos.cargando
  const error = ventas.error || detalles.error || productos.error || estudiantes.error || movimientos.error

  const reintentar = () => {
    ventas.recargar()
    detalles.recargar()
    productos.recargar()
    estudiantes.recargar()
    movimientos.recargar()
  }

  // Todas las métricas se calculan con los datos que ya entregan los endpoints existentes.
  const hoy = hoyClave()
  const ventasHoy = ventas.datos.filter((v) => claveDia(v.fecha) === hoy)
  const totalHoy = ventasHoy.reduce((suma, v) => suma + v.total, 0)
  const totalGeneral = ventas.datos.reduce((suma, v) => suma + v.total, 0)
  const stockBajo = productos.datos.filter((p) => p.stock <= STOCK_BAJO)

  const dias = ultimosDias(7)
  const totalPorDia = dias.map((dia) =>
    ventas.datos.filter((v) => claveDia(v.fecha) === dia).reduce((suma, v) => suma + v.total, 0),
  )
  const maximoDia = Math.max(...totalPorDia, 0)

  const unidadesPorProducto = new Map<number, number>()
  detalles.datos.forEach((d) => {
    unidadesPorProducto.set(d.productoId, (unidadesPorProducto.get(d.productoId) ?? 0) + d.cantidad)
  })
  const masVendidos = Array.from(unidadesPorProducto.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
  const maximoUnidades = masVendidos.length > 0 ? masVendidos[0][1] : 0

  const nombreProducto = (id: number) =>
    productos.datos.find((p) => p.id === id)?.nombre ?? `Producto #${id}`
  const nombreEstudiante = (id: number) =>
    estudiantes.datos.find((e) => e.id === id)?.nombre ?? `Estudiante #${id}`

  const cuentas = estudiantes.datos.map((e) => ({
    estudiante: e,
    cuenta: calcularCuenta(movimientos.datos.filter((m) => m.estudianteId === e.id)),
  }))
  const deudaTotal = cuentas.reduce((s, c) => s + c.cuenta.deuda, 0)
  const fondosTotal = cuentas.reduce((s, c) => s + c.cuenta.fondos, 0)
  const deudores = cuentas
    .filter((c) => c.cuenta.deuda > 0)
    .sort((a, b) => b.cuenta.deuda - a.cuenta.deuda)
    .slice(0, 5)

  // Dinero vendido por categoría, usando el subtotal de cada detalle.
  const dineroPorCategoria = new Map<string, number>()
  detalles.datos.forEach((d) => {
    const cat = productos.datos.find((p) => p.id === d.productoId)?.categoria ?? 'General'
    dineroPorCategoria.set(cat, (dineroPorCategoria.get(cat) ?? 0) + d.subtotal)
  })
  const categoriasTop = Array.from(dineroPorCategoria.entries()).sort((a, b) => b[1] - a[1]).slice(0, 5)
  const maximoCategoria = categoriasTop.length > 0 ? categoriasTop[0][1] : 0

  const ultimasVentas = [...ventas.datos].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 5)

  return (
    <section>
      <header className="encabezado">
        <div>
          <h2>Panel</h2>
          <p className="descripcion">Resumen de la cafetería escolar.</p>
        </div>
        <span className="fecha-hoy">
          <Icon nombre="calendario" tamano={16} />
          {fechaLarga(new Date())}
        </span>
      </header>

      <Estado
        cargando={cargando}
        error={error}
        vacio={false}
        mensajeVacio=""
        onReintentar={reintentar}
      />

      {!cargando && !error && (
        <>
          <div className="rejilla-datos">
            <Tarjeta
              icono="venta"
              titulo="Ventas de hoy"
              valor={String(ventasHoy.length)}
              nota={`${ventas.datos.length} en total`}
            />
            <Tarjeta icono="dinero" titulo="Vendido hoy" valor={moneda(totalHoy)} nota={`${moneda(totalGeneral)} en total`} />
            <Tarjeta icono="producto" titulo="Productos" valor={String(productos.datos.length)} />
            <Tarjeta icono="estudiantes" titulo="Estudiantes" valor={String(estudiantes.datos.length)} />
            <Tarjeta icono="libro" titulo="Deuda (fiado)" valor={moneda(deudaTotal)} nota={`${cuentas.filter((c) => c.cuenta.deuda > 0).length} con deuda`} />
            <Tarjeta icono="billetera" titulo="Fondos guardados" valor={moneda(fondosTotal)} nota="para consumir" />
            <Tarjeta
              icono="alerta"
              titulo="Stock bajo"
              valor={String(stockBajo.length)}
              nota={`${STOCK_BAJO} unidades o menos`}
            />
          </div>

          <div className="rejilla-paneles">
            <div className="panel-caja">
              <h3>Ventas de los últimos 7 días</h3>
              <div className="grafica">
                {dias.map((dia, i) => (
                  <div key={dia} className="columna">
                    <span className="valor-columna">{totalPorDia[i] > 0 ? moneda(totalPorDia[i]) : ''}</span>
                    <div className="barra-contenedor">
                      <div
                        className="barra"
                        style={{ height: `${maximoDia > 0 ? (totalPorDia[i] / maximoDia) * 100 : 0}%` }}
                      />
                    </div>
                    <span className="etiqueta-columna">{etiquetaDia(dia)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="panel-caja">
              <h3>Productos más vendidos</h3>
              {masVendidos.length === 0 ? (
                <p className="nota">Aún no hay productos vendidos.</p>
              ) : (
                <ul className="lista-barras">
                  {masVendidos.map(([productoId, unidades]) => (
                    <li key={productoId}>
                      <div className="fila-barra">
                        <span>{nombreProducto(productoId)}</span>
                        <strong>{unidades} u.</strong>
                      </div>
                      <div className="barra-horizontal">
                        <div style={{ width: `${(unidades / maximoUnidades) * 100}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="panel-caja">
              <h3>Últimas ventas</h3>
              {ultimasVentas.length === 0 ? (
                <p className="nota">Todavía no hay ventas registradas.</p>
              ) : (
                <ul className="lista-simple">
                  {ultimasVentas.map((v) => (
                    <li key={v.id}>
                      <div>
                        <strong>{nombreEstudiante(v.estudianteId)}</strong>
                        <span className="nota-dato">{fechaHoraCorta(v.fecha)}</span>
                      </div>
                      <strong>{moneda(v.total)}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="panel-caja">
              <h3>Deudas pendientes</h3>
              {deudores.length === 0 ? (
                <p className="nota">Nadie tiene deudas pendientes.</p>
              ) : (
                <ul className="lista-simple">
                  {deudores.map(({ estudiante, cuenta }) => (
                    <li key={estudiante.id}>
                      <div>
                        <strong>{estudiante.nombre}</strong>
                        <span className="nota-dato">{estudiante.grado}</span>
                      </div>
                      <strong className="monto-deuda">{moneda(cuenta.deuda)}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="panel-caja">
              <h3>Ventas por categoría</h3>
              {categoriasTop.length === 0 ? (
                <p className="nota">Aún no hay ventas por categoría.</p>
              ) : (
                <ul className="lista-barras">
                  {categoriasTop.map(([categoria, dinero]) => (
                    <li key={categoria}>
                      <div className="fila-barra">
                        <span>
                          {emojiDeCategoria(categoria)} {categoria}
                        </span>
                        <strong>{moneda(dinero)}</strong>
                      </div>
                      <div className="barra-horizontal">
                        <div style={{ width: `${(dinero / maximoCategoria) * 100}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="panel-caja">
              <h3>Productos con stock bajo</h3>
              {stockBajo.length === 0 ? (
                <p className="nota">Todo el inventario está en buen nivel.</p>
              ) : (
                <ul className="lista-simple">
                  {stockBajo.map((p) => (
                    <li key={p.id}>
                      <strong>{p.nombre}</strong>
                      <span className={p.stock === 0 ? 'etiqueta agotado' : 'etiqueta bajo'}>
                        {p.stock === 0 ? 'Agotado' : `${p.stock} u.`}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  )
}
