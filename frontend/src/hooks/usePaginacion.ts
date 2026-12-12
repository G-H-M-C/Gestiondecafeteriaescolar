import { useState } from 'react'

export function usePaginacion<T>(items: T[], porPagina = 8) {
  const [pagina, setPagina] = useState(1)
  const totalPaginas = Math.max(1, Math.ceil(items.length / porPagina))
  const actual = Math.min(pagina, totalPaginas)
  const visibles = items.slice((actual - 1) * porPagina, actual * porPagina)

  return { pagina: actual, totalPaginas, visibles, irA: setPagina }
}
