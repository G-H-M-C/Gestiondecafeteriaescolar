import Icon from './Icon'

interface EstadoProps {
  cargando: boolean
  error: string
  vacio: boolean
  mensajeVacio: string
  onReintentar: () => void
}

// Muestra el estado de carga, el error o el mensaje de lista vacía.
// Devuelve null cuando hay datos que mostrar.
export default function Estado({ cargando, error, vacio, mensajeVacio, onReintentar }: EstadoProps) {
  if (cargando) {
    return (
      <div className="estado-caja">
        <div className="cargando" />
        <p>Cargando...</p>
      </div>
    )
  }
  if (error) {
    return (
      <div className="estado-caja error">
        <Icon nombre="alerta" tamano={28} />
        <p>{error}</p>
        <button type="button" className="boton secundario" onClick={onReintentar}>
          Reintentar
        </button>
      </div>
    )
  }
  if (vacio) {
    return (
      <div className="estado-caja">
        <p>{mensajeVacio}</p>
      </div>
    )
  }
  return null
}
