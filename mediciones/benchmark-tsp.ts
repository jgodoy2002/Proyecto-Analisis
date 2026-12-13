import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { arch, cpus, platform } from 'node:os'
import { join } from 'node:path'
import { tourCost } from '../src/assets/tsp/branchAndBound.ts'
import { stops } from '../src/frontend/epcot-walking-map.ts'
import { buildCircuitMatrix, solvers, type Solver } from '../src/frontend/tsp-circuit.ts'
import { measure } from '../src/shared/statistics.ts'
import { circuitos } from './circuitos.ts'

const [output = 'resultados-benchmark/tsp', count = '30'] = process.argv.slice(2)
const repetitions = Number(count)
assert.ok(Number.isSafeInteger(repetitions) && repetitions >= 2, 'Indica al menos dos repeticiones.')

const warmup = 10
const solverOrder: readonly Solver[] = ['own', 'community']
const measurements: (string | number)[][] = []
const summary: (string | number)[][] = []

function median(samples: number[]) {
  const sorted = [...samples].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle]
}

function writeCsv(file: string, header: string[], rows: (string | number)[][]) {
  const csv = [header, ...rows].map((row) => row.map((value) =>
    typeof value === 'number' ? value : '"' + value.replaceAll('"', '""') + '"',
  ).join(',')).join('\r\n')
  writeFileSync(join(output, file), '\uFEFF' + csv + '\r\n')
}

for (const { size, visited } of circuitos) {
  const caseId = 'epcot-' + size
  const stopIds = visited.map((index) => stops[index].id).join(' | ')
  const matrix = buildCircuitMatrix(visited)
  const times: Record<Solver, number[]> = { own: [], community: [] }
  let referenceCost: number | undefined

  for (let repetition = 0; repetition < warmup + repetitions; repetition++) {
    const order = repetition % 2 === 0 ? solverOrder : [...solverOrder].reverse()
    for (const [position, solver] of order.entries()) {
      const sample = measure(() => solvers[solver].solve(matrix))
      if (sample.status === 'error') throw new Error(caseId + ': ' + sample.message)

      const { bestTour, bestCost, finished, nodesExpanded, nodesPruned } = sample.result
      assert.ok(finished, caseId + ': búsqueda incompleta')
      assert.equal(bestTour[0], 0)
      assert.deepEqual([...bestTour].sort((a, b) => a - b), matrix.map((_, index) => index))
      assert.equal(bestCost, tourCost(bestTour, matrix))
      referenceCost ??= bestCost
      assert.equal(bestCost, referenceCost, caseId + ': los algoritmos discrepan en el costo')

      if (repetition < warmup) continue
      times[solver].push(sample.elapsedMs)
      measurements.push([
        caseId, size, stopIds, solvers[solver].label, repetition - warmup + 1,
        position + 1, sample.elapsedMs, bestCost / 100, nodesExpanded, nodesPruned,
      ])
    }
  }

  const ownMedian = median(times.own)
  const communityMedian = median(times.community)
  assert.ok(referenceCost !== undefined)
  summary.push([
    caseId, size, stopIds, repetitions, referenceCost / 100, ownMedian, communityMedian,
    communityMedian - ownMedian,
  ])
}

mkdirSync(output, { recursive: true })
writeCsv('tsp-datos.csv', [
  'caso', 'atracciones', 'paradas', 'implementacion', 'repeticion',
  'orden_ejecucion', 'tiempo_ms', 'duracion_ruta_min', 'nodos_explorados', 'nodos_podados',
], measurements)
writeCsv('tsp-resumen.csv', [
  'caso', 'atracciones', 'paradas', 'repeticiones_por_implementacion',
  'duracion_ruta_min', 'mediana_propio_ms', 'mediana_comunidad_ms', 'comunidad_menos_propio_ms',
], summary)
writeCsv('tsp-entorno.csv', ['fecha_utc', 'node', 'plataforma', 'arquitectura', 'procesador', 'calentamiento_por_implementacion'], [
  [new Date().toISOString(), process.version, platform(), arch(), cpus()[0]?.model ?? '', warmup],
])
console.log(join(output, 'tsp-resumen.csv'))
