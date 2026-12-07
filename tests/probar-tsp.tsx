import assert from 'node:assert/strict'
import { argv } from 'node:process'
import {
  BranchAndBoundSolver,
  buildDistanceMatrix,
  tourCost,
  type City,
} from '../src/assets/tsp/branchAndBound.js'

interface Parada extends City {
  id: string
  nombre: string
}

const castillo: Parada = { id: 'castillo', nombre: 'Cinderella Castle', x: 50, y: 45 }

// Nombres del catálogo de Disney. Las coordenadas son ficticias y sirven para la prueba.
// https://disneyworld.disney.go.com/attractions/magic-kingdom/
const atracciones: readonly Parada[] = [
  { id: 'jungle', nombre: 'Jungle Cruise', x: 27, y: 34 },
  { id: 'pirates', nombre: 'Pirates of the Caribbean', x: 18, y: 39 },
  { id: 'carpets', nombre: 'The Magic Carpets of Aladdin', x: 24, y: 42 },
  { id: 'tiki', nombre: 'Walt Disney’s Enchanted Tiki Room', x: 22, y: 46 },
  { id: 'treehouse', nombre: 'Swiss Family Treehouse', x: 32, y: 36 },
  { id: 'tiana', nombre: 'Tiana’s Bayou Adventure', x: 15, y: 54 },
  { id: 'thunder', nombre: 'Big Thunder Mountain Railroad', x: 12, y: 62 },
  { id: 'bears', nombre: 'Country Bear Musical Jamboree', x: 25, y: 52 },
  { id: 'haunted', nombre: 'Haunted Mansion', x: 31, y: 64 },
  { id: 'peter', nombre: 'Peter Pan’s Flight', x: 39, y: 65 },
  { id: 'small-world', nombre: '“it’s a small world”', x: 36, y: 70 },
  { id: 'carrousel', nombre: 'Prince Charming Regal Carrousel', x: 49, y: 65 },
  { id: 'pooh', nombre: 'The Many Adventures of Winnie the Pooh', x: 61, y: 66 },
  { id: 'tea', nombre: 'Mad Tea Party', x: 69, y: 66 },
  { id: 'mine-train', nombre: 'Seven Dwarfs Mine Train', x: 56, y: 72 },
  { id: 'mermaid', nombre: 'Under the Sea - Journey of The Little Mermaid', x: 62, y: 80 },
  { id: 'dumbo', nombre: 'Dumbo the Flying Elephant', x: 72, y: 77 },
  { id: 'barnstormer', nombre: 'The Barnstormer', x: 76, y: 81 },
  { id: 'philharmagic', nombre: 'Mickey’s PhilharMagic', x: 43, y: 60 },
  { id: 'space', nombre: 'Space Mountain', x: 84, y: 46 },
  { id: 'tron', nombre: 'TRON Lightcycle / Run', x: 86, y: 63 },
  { id: 'peoplemover', nombre: 'Tomorrowland Transit Authority PeopleMover', x: 73, y: 44 },
  { id: 'astro', nombre: 'Astro Orbiter', x: 74, y: 48 },
]

function buscarParada(id: string): Parada {
  if (id === castillo.id) return castillo
  const parada = atracciones.find((atraccion) => atraccion.id === id)
  if (!parada) throw new Error(`Parada desconocida: ${id}. Usa --listar para ver los IDs.`)
  return parada
}

function seleccionar(argumentos: string[]): readonly Parada[] {
  if (argumentos.length === 0) return atracciones

  if (argumentos[0] === '--cantidad') {
    const cantidad = Number(argumentos[1])
    if (argumentos.length !== 2 || !Number.isInteger(cantidad)
        || cantidad < 1 || cantidad > atracciones.length) {
      throw new Error(`Usa --cantidad con un entero de 1 a ${atracciones.length}.`)
    }
    return atracciones.slice(0, cantidad)
  }

  if (new Set(argumentos).size !== argumentos.length) {
    throw new Error('El recorrido debe visitar cada atracción una sola vez.')
  }
  return argumentos.map(buscarParada)
}

function probar(salida: Parada, seleccion: readonly Parada[]) {
  // El algoritmo toma el índice 0 como salida y regreso del circuito.
  const paradas = [salida, ...seleccion.filter(({ id }) => id !== salida.id)]
  const rutaManual = paradas.map((_, indice) => indice)
  const pendientes = rutaManual.slice(1)

  // Costos enteros en centésimas de minuto simulado.
  const costos = buildDistanceMatrix(paradas)
    .map(fila => fila.map(distancia => Math.round(distancia * 20)))
  const mostrarMinutos = (costo: number) => (costo / 100).toFixed(2)
  const mostrarRuta = (ruta: number[]) =>
    [...ruta, ruta[0]].map(indice => paradas[indice].nombre).join(' → ')

  const alternativas = [{ nombre: 'Ruta manual', ruta: rutaManual }]
  if (pendientes.length >= 3) {
    alternativas.push(
      { nombre: 'Visitar primero la última parada', ruta: [0, pendientes.at(-1)!, ...pendientes.slice(0, -1)] },
      { nombre: 'Visitar primero la segunda parada', ruta: [0, ...pendientes.slice(1), pendientes[0]] },
    )
  }
  const candidatas = alternativas
    .map(({ nombre, ruta }) => ({ nombre, ruta, costo: tourCost(ruta, costos) }))
    .sort((a, b) => a.costo - b.costo)

  console.log(`Magic Kingdom · ${pendientes.length} visitas intermedias · minutos simulados de traslado`)
  console.log('Salida y regreso:', salida.nombre)
  console.log('Ruta manual:', mostrarRuta(rutaManual))
  console.table(candidatas.map(({ nombre, ruta, costo }) => ({
    alternativa: nombre,
    orden: [...ruta, ruta[0]].map(indice => paradas[indice].id).join(' → '),
    minutos: mostrarMinutos(costo),
  })))
  console.log('Mejor entre las candidatas:', candidatas[0].nombre)

  const presupuestoMs = 1000
  const inicio = performance.now()
  const resultado = new BranchAndBoundSolver(costos).step(presupuestoMs)
  const tiempoCalculo = performance.now() - inicio

  assert.equal(resultado.bestTour[0], 0)
  assert.deepEqual([...resultado.bestTour].sort((a, b) => a - b), rutaManual)
  assert.equal(tourCost(resultado.bestTour, costos), resultado.bestCost)
  if (resultado.finished) {
    assert.ok(resultado.bestCost <= candidatas[0].costo)
  }

  const estado = resultado.finished
    ? 'Óptimo comprobado'
    : `Mejor ruta encontrada por Branch & Bound en ${presupuestoMs} ms (búsqueda incompleta)`
  console.log(`${estado}: ${mostrarMinutos(resultado.bestCost)} min simulados`)
  console.log(mostrarRuta(resultado.bestTour))
  console.log(`Cálculo: ${tiempoCalculo.toFixed(2)} ms · Nodos explorados: ${resultado.nodesExpanded} · Podados: ${resultado.nodesPruned}`)
  console.log('Prueba correcta.')
}

const argumentos = argv.slice(2)
assert.equal(atracciones.length, 23)
assert.equal(new Set(atracciones.map(({ id }) => id)).size, 23)

if (argumentos.length === 1 && argumentos[0] === '--listar') {
  console.table([castillo, ...atracciones].map(({ id, nombre }) => ({ id, parada: nombre })))
} else {
  const opcionSalida = argumentos.indexOf('--salida')
  const idSalida = opcionSalida === -1 ? castillo.id : argumentos[opcionSalida + 1]
  if (!idSalida || idSalida.startsWith('--') || opcionSalida !== argumentos.lastIndexOf('--salida')) {
    throw new Error('Indica un único punto de salida con --salida ID. Usa --listar para ver los IDs.')
  }
  if (opcionSalida !== -1) argumentos.splice(opcionSalida, 2)
  probar(buscarParada(idSalida), seleccionar(argumentos))
}
