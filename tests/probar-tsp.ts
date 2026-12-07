import assert from 'node:assert/strict'
import { argv } from 'node:process'
import {
  BranchAndBoundSolver,
  buildDistanceMatrix,
  tourCost,
  type City,
} from '../src/assets/tsp/branchAndBound.ts'

interface Parada extends City {
  id: string
  nombre: string
}

const entrada = { id: 'entrada', nombre: 'Entrada principal', x: 50, y: 92 }

// Nombres del catálogo de Disney. Las coordenadas son ficticias y sirven para la prueba.
// https://disneyworld.disney.go.com/attractions/epcot/
const atracciones = [
  { id: 'spaceship', nombre: 'Spaceship Earth', zona: 'celebration', x: 50, y: 80 },
  { id: 'imagination', nombre: 'Journey into Imagination with Figment', zona: 'nature', x: 30, y: 74 },
  { id: 'seas', nombre: 'The Seas with Nemo & Friends', zona: 'nature', x: 16, y: 54 },
  { id: 'land', nombre: 'Living with the Land', zona: 'nature', x: 22, y: 66 },
  { id: 'soarin', nombre: 'Soarin’ Around the World', zona: 'nature', x: 19, y: 61 },
  { id: 'test-track', nombre: 'Test Track', zona: 'discovery', x: 82, y: 60 },
  { id: 'mission-space', nombre: 'Mission: SPACE', zona: 'discovery', x: 76, y: 67 },
  { id: 'cosmic-rewind', nombre: 'Guardians of the Galaxy: Cosmic Rewind', zona: 'discovery', x: 70, y: 77 },
  { id: 'gran-fiesta', nombre: 'Gran Fiesta Tour Starring The Three Caballeros', zona: 'showcase', x: 33, y: 40 },
  { id: 'frozen', nombre: 'Frozen Ever After', zona: 'showcase', x: 28, y: 28 },
  { id: 'remy', nombre: 'Remy’s Ratatouille Adventure', zona: 'showcase', x: 72, y: 26 },
]

function buscarParada(id: string): Parada {
  if (id === entrada.id) return entrada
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

  console.log(`EPCOT · ${pendientes.length} visitas intermedias · minutos simulados de traslado`)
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
assert.equal(atracciones.length, 11)
assert.equal(new Set([entrada, ...atracciones].map(({ id }) => id)).size, 12)

if (argumentos.length === 1 && argumentos[0] === '--listar') {
  console.table([entrada, ...atracciones].map(({ id, nombre }) => ({ id, parada: nombre })))
} else {
  const opcionSalida = argumentos.indexOf('--salida')
  const idSalida = opcionSalida === -1 ? entrada.id : argumentos[opcionSalida + 1]
  if (!idSalida || idSalida.startsWith('--') || opcionSalida !== argumentos.lastIndexOf('--salida')) {
    throw new Error('Indica un único punto de salida con --salida ID. Usa --listar para ver los IDs.')
  }
  if (opcionSalida !== -1) argumentos.splice(opcionSalida, 2)
  probar(buscarParada(idSalida), seleccionar(argumentos))
}
