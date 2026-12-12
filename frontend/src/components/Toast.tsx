import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import Icon from './Icon'

type Tipo = 'exito' | 'error'

interface Aviso {
  id: number
  tipo: Tipo
  texto: string
}

interface ToastContexto {
  mostrar: (texto: string, tipo?: Tipo) => void
}

const Contexto = createContext<ToastContexto>({ mostrar: () => {} })

export function useToast() {
  return useContext(Contexto)
}

let contador = 0

// Mensajes emergentes de éxito o error (por ejemplo, "Producto creado").
export function ToastProvider({ children }: { children: ReactNode }) {
  const [avisos, setAvisos] = useState<Aviso[]>([])

  const mostrar = useCallback((texto: string, tipo: Tipo = 'exito') => {
    contador += 1
    const id = contador
    setAvisos((actuales) => [...actuales, { id, tipo, texto }])
    setTimeout(() => {
      setAvisos((actuales) => actuales.filter((a) => a.id !== id))
    }, 4000)
  }, [])

  return (
    <Contexto.Provider value={{ mostrar }}>
      {children}
      <div className="avisos" role="status">
        {avisos.map((a) => (
          <div key={a.id} className={`aviso ${a.tipo}`}>
            <Icon nombre={a.tipo === 'exito' ? 'exito' : 'alerta'} />
            <span>{a.texto}</span>
          </div>
        ))}
      </div>
    </Contexto.Provider>
  )
}
