import Icon from './Icon'

interface PaginacionProps {
  pagina: number
  totalPaginas: number
  onCambiar: (pagina: number) => void
}

export default function Paginacion({ pagina, totalPaginas, onCambiar }: PaginacionProps) {
  if (totalPaginas <= 1) return null

  // Se muestran hasta 5 números alrededor de la página actual.
  const inicio = Math.max(1, Math.min(pagina - 2, totalPaginas - 4))
  const fin = Math.min(totalPaginas, inicio + 4)
  const numeros: number[] = []
  for (let i = inicio; i <= fin; i++) {
    numeros.push(i)
  }

  return (
    <nav className="paginacion" aria-label="Paginación">
      <button
        type="button"
        className="pagina"
        onClick={() => onCambiar(pagina - 1)}
        disabled={pagina === 1}
        aria-label="Página anterior"
      >
        <Icon nombre="izquierda" />
      </button>
      {numeros.map((n) => (
        <button
          key={n}
          type="button"
          className={n === pagina ? 'pagina activa' : 'pagina'}
          onClick={() => onCambiar(n)}
        >
          {n}
        </button>
      ))}
      <button
        type="button"
        className="pagina"
        onClick={() => onCambiar(pagina + 1)}
        disabled={pagina === totalPaginas}
        aria-label="Página siguiente"
      >
        <Icon nombre="derecha" />
      </button>
    </nav>
  )
}
