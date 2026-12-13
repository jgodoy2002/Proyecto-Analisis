import test from 'node:test'
import assert from 'node:assert/strict'
import { solveBranchAndBound } from '../src/assets/tsp/branchAndBound.ts'
import { walkingRoutes } from '../src/frontend/epcot-walking-map.ts'
import { buildCircuitMatrix, circuitOrder, solveCircuit, playerRoute, simulateSegments } from '../src/frontend/tsp-circuit.ts'
import { measureGame, formatTime } from '../src/shared/statistics.ts'
import { casos } from '../mediciones/casos.mjs'

function optimalCircuit(visited) {
  const { bestCost, bestTour } = solveBranchAndBound(buildCircuitMatrix(visited))
  return { cost: bestCost, order: circuitOrder(visited, bestTour) }
}

test('TSP incluye el regreso y cambia según la atracción, incluso con el mismo tamaño', () => {
  assert.deepEqual(optimalCircuit([0, 1]), { cost: 400, order: [0, 1, 0] })
  assert.equal(optimalCircuit([0, 1, 3]).cost, 2060)
  assert.equal(optimalCircuit([0, 1, 11]).cost, 6044)
  for (const visited of [[0, 1], [0, 3, 5, 8], [0, 10, 7, 2, 5]]) {
    for (const solver of ['own', 'community']) {
      const result = solveCircuit(visited, solver)
      assert.equal(result.cost, optimalCircuit(visited).cost)
      assert.equal(result.order.length, visited.length + 1)
      assert.equal(result.order.at(-1), 0)
      assert.ok(result.runtime > 0)
    }
  }
})

test('TSP comprueba los cinco circuitos del informe, incluidas las once atracciones', () => {
  const minutos = new Map([[1, 4], [3, 33.04], [6, 59.8], [9, 69.24], [11, 101.68]])
  for (const caso of casos.filter(c => c.problema === 'TSP')) {
    for (const resolver of [caso.propio, caso.referencia]) {
      assert.equal(caso.comprobar(resolver()).resultado, minutos.get(caso.tamano))
    }
  }
})

test('El orden óptimo incluye solo las atracciones confirmadas y regresa a la entrada', () => {
  for (let mask = 1; mask < 2048; mask++) {
    const selected = Array.from({ length: 11 }, (_, i) => i + 1).filter(id => mask & (1 << (id - 1)))
    const { order, cost } = optimalCircuit([0, ...selected.toReversed()])
    assert.equal(order[0], 0)
    assert.equal(order.at(-1), 0)
    assert.deepEqual(order.slice(1, -1).sort((a, b) => a - b), selected)
    assert.equal(order.slice(1).reduce((sum, to, i) => sum + walkingRoutes[order[i]][to].cost, 0), cost)
  }
})

test('Las dos versiones de cada misión reciben las entradas del informe', () => {
  assert.equal(casos.length, 15)
  for (const caso of casos) {
    const propio = caso.comprobar(caso.propio())
    const comunidad = caso.comprobar(caso.referencia())
    assert.equal(propio.resultado, comunidad.resultado)
    if (caso.problema === 'Set Cover') assert.ok(propio.resultado >= caso.optimo)
    if (caso.problema === 'Mochila') assert.equal(propio.resultado, caso.optimo)
  }
})

test('El cronómetro conserva el resultado y comunica los errores sin inventar tiempos', () => {
  const medido = measureGame(() => 0)
  assert.equal(medido.result, 0)
  assert.ok(medido.elapsedMs > 0)
  assert.ok(medido.calls >= 1)
  assert.equal(measureGame(() => { throw Error('entrada inválida') }).status, 'error')
  assert.ok(formatTime(0.00015).includes('00015'))
  assert.ok(!formatTime(0).includes('0 ms'))
})

test('La simulación conserva el orden, los desvíos y el regreso del jugador', async () => {
  const { findWalkingPaths, stops } = await import('../src/frontend/epcot-walking-map.ts')

  const leg = (from, to) => ({ to, path: findWalkingPaths(stops[from].id, stops[to].id)[1] })
  const legs = [leg(0, 3), leg(3, 1)]
  const partial = playerRoute(legs)
  assert.deepEqual(partial.order, [0, 3, 1])
  assert.equal(partial.cost, 2260)
  const manual = playerRoute([...legs, leg(1, 0)])
  assert.deepEqual(manual.order, [0, 3, 1, 0])
  assert.equal(manual.cost, 2568)
  assert.equal(manual.paths[0], legs[0].path)
  const optimal = solveCircuit(partial.order, 'own')
  const community = solveCircuit(partial.order, 'community')
  assert.equal(optimal.cost, 2060)
  assert.equal(community.cost, optimal.cost)
  for (const route of [partial, manual, optimal, community]) {
    const segments = simulateSegments(route)
    assert.equal(segments.at(-1).end, route.cost)
    for (const [index, path] of route.paths.entries()) {
      const start = stops[route.order[index]]
      const end = stops[route.order[index + 1]]
      const pieces = segments.filter(s => s.leg === index)
      assert.deepEqual(pieces[0].from, [start.x, start.y])
      assert.deepEqual(pieces.at(-1).to, [end.x, end.y])
      assert.equal(pieces.at(-1).end - pieces[0].start, path.cost)
    }
  }
})
