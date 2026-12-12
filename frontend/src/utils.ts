import type { Movimiento } from './types'

// Si el stock es igual o menor a este valor, el producto se marca como "stock bajo".
export const STOCK_BAJO = 5

const formatoMoneda = new Intl.NumberFormat('es-DO', {
  style: 'currency',
  currency: 'DOP',
})

export function moneda(valor: number): string {
  return formatoMoneda.format(valor)
}

function dosDigitos(n: number): string {
  return String(n).padStart(2, '0')
}

// "2026-12-11T10:30:00" -> "2026-12-11"
export function claveDia(valor: string): string {
  return valor.slice(0, 10)
}

export function claveDeFecha(fecha: Date): string {
  return `${fecha.getFullYear()}-${dosDigitos(fecha.getMonth() + 1)}-${dosDigitos(fecha.getDate())}`
}

export function hoyClave(): string {
  return claveDeFecha(new Date())
}

// Devuelve las claves de los últimos n días, del más antiguo al de hoy.
export function ultimosDias(n: number): string[] {
  const dias: string[] = []
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    dias.push(claveDeFecha(d))
  }
  return dias
}

// "2026-12-11" -> "11/12"
export function etiquetaDia(clave: string): string {
  const [, mes, dia] = clave.split('-')
  return `${dia}/${mes}`
}

export function fechaHoraCorta(valor: string): string {
  // .NET envía hasta 7 decimales en los segundos; se dejan 3 para que todos los navegadores lo lean igual.
  const normalizada = valor.replace(/(\.\d{3})\d+/, '$1')
  return new Date(normalizada).toLocaleString('es', {
    dateStyle: 'short',
    timeStyle: 'short',
  })
}

export function fechaLarga(fecha: Date): string {
  return fecha.toLocaleDateString('es', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

// ---------- Categorías de productos ----------

export const CATEGORIAS_BASE = ['Comidas', 'Snacks', 'Dulces', 'Bebidas', 'Frutas', 'Postres', 'Desayunos']

const emojiCategoria: Record<string, string> = {
  Comidas: '🍔',
  Snacks: '🍿',
  Dulces: '🍬',
  Bebidas: '🥤',
  Frutas: '🍎',
  Postres: '🍰',
  Desayunos: '🥞',
  General: '🍽️',
}

// Palabras del nombre que permiten elegir un emoji más preciso para cada producto.
const emojiPalabras: [string, string][] = [
  ['hamburguesa', '🍔'], ['hot dog', '🌭'], ['pizza', '🍕'], ['papas', '🍟'], ['nuggets', '🍗'],
  ['pollo', '🍗'], ['sandwich', '🥪'], ['wrap', '🌯'], ['burrito', '🌯'], ['empanada', '🥟'],
  ['quipe', '🥟'], ['quesadilla', '🧀'], ['queso', '🧀'], ['tostones', '🧀'], ['doritos', '🌽'],
  ['cheetos', '🧀'], ['pringles', '🥔'], ['takis', '🌶️'], ['palomitas', '🍿'], ['galletas', '🍪'],
  ['mani', '🥜'], ['chicharrones', '🥓'], ['pretzels', '🥨'], ['snickers', '🍫'], ['kitkat', '🍫'],
  ['chocolat', '🍫'], ['gomitas', '🍬'], ['paleta', '🍭'], ['chupetin', '🍭'], ['chicle', '🍬'],
  ['skittles', '🍬'], ['m&m', '🍬'], ['mentas', '🍬'], ['coca', '🥤'], ['sprite', '🥤'], ['fanta', '🥤'],
  ['malta', '🥤'], ['gatorade', '🥤'], ['agua', '💧'], ['jugo', '🧃'], ['te helado', '🧋'],
  ['leche', '🥛'], ['batido', '🥤'], ['limonada', '🍋'], ['manzana', '🍎'], ['banano', '🍌'],
  ['uvas', '🍇'], ['fresa', '🍓'], ['pina', '🍍'], ['ensalada', '🥗'], ['helado', '🍦'],
  ['brownie', '🍫'], ['cupcake', '🧁'], ['donut', '🍩'], ['flan', '🍮'], ['gelatina', '🍮'],
  ['churros', '🥖'], ['pan ', '🍞'], ['avena', '🥣'], ['yogurt', '🥣'], ['cereal', '🥣'],
  ['pancakes', '🥞'], ['huevo', '🍳'], ['tostada', '🍞'],
]

function sinAcentos(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

export function emojiProducto(nombre: string, categoria: string): string {
  const limpio = sinAcentos(nombre) + ' '
  const hallado = emojiPalabras.find(([palabra]) => limpio.includes(palabra))
  return hallado ? hallado[1] : (emojiCategoria[categoria] ?? emojiCategoria.General)
}

export function emojiDeCategoria(categoria: string): string {
  return emojiCategoria[categoria] ?? emojiCategoria.General
}

// ---------- Cuentas de estudiantes (fiado y fondos) ----------

export interface Cuenta {
  deuda: number
  fondos: number
}

// Deuda = fiado - abonos. Fondos = depósitos - consumos.
export function calcularCuenta(movimientos: Movimiento[]): Cuenta {
  const cuenta: Cuenta = { deuda: 0, fondos: 0 }
  movimientos.forEach((m) => {
    if (m.tipo === 'Fiado') cuenta.deuda += m.monto
    else if (m.tipo === 'Abono') cuenta.deuda -= m.monto
    else if (m.tipo === 'Deposito') cuenta.fondos += m.monto
    else if (m.tipo === 'Consumo') cuenta.fondos -= m.monto
  })
  return cuenta
}

export const NOMBRE_MOVIMIENTO: Record<string, string> = {
  Fiado: 'Compra fiada',
  Abono: 'Abono a la deuda',
  Deposito: 'Depósito de fondos',
  Consumo: 'Pago con fondos',
}
