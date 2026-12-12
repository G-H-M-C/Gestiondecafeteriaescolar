import type { ReactNode } from 'react'
import Icon from './Icon'

interface ModalProps {
  titulo: string
  onCerrar: () => void
  ancho?: 'normal' | 'ancho'
  children: ReactNode
}

export default function Modal({ titulo, onCerrar, ancho = 'normal', children }: ModalProps) {
  return (
    <div className="modal-fondo" onClick={onCerrar}>
      <div
        className={ancho === 'ancho' ? 'modal modal-ancho' : 'modal'}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-cabecera">
          <h2>{titulo}</h2>
          <button type="button" className="boton-icono" onClick={onCerrar} aria-label="Cerrar">
            <Icon nombre="cerrar" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
