import { useState } from 'react'
import Modal from './Modal'

interface ConfirmarProps {
  titulo: string
  mensaje: string
  textoBoton?: string
  textoProcesando?: string
  tono?: 'peligro' | 'normal'
  onConfirmar: () => Promise<void>
  onCancelar: () => void
}

// Ventana de confirmación antes de eliminar.
export default function Confirmar({
  titulo,
  mensaje,
  textoBoton = 'Eliminar',
  textoProcesando = 'Eliminando...',
  tono = 'peligro',
  onConfirmar,
  onCancelar,
}: ConfirmarProps) {
  const [procesando, setProcesando] = useState(false)

  const confirmar = async () => {
    setProcesando(true)
    await onConfirmar()
    setProcesando(false)
  }

  return (
    <Modal titulo={titulo} onCerrar={onCancelar}>
      <p className="texto-confirmar">{mensaje}</p>
      <div className="pie-modal">
        <button type="button" className="boton secundario" onClick={onCancelar}>
          Cancelar
        </button>
        <button type="button" className={tono === 'peligro' ? 'boton peligro-lleno' : 'boton'} onClick={confirmar} disabled={procesando}>
          {procesando ? textoProcesando : textoBoton}
        </button>
      </div>
    </Modal>
  )
}
