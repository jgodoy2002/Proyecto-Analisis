import { solveBranchAndBound } from '../assets/tsp/branchAndBound.ts'
import { solveBranchAndBoundComunidad } from '../assets/tsp/branchAndBoundComunidad.ts'
import { streets, walkingRoutes } from './epcot-walking-map.ts'

export const solvers = {
  own: { label: 'Mi algoritmo', solve: solveBranchAndBound },
  community: { label: 'Algoritmo de la comunidad', solve: solveBranchAndBoundComunidad },
}
export type Solver = keyof typeof solvers

export function buildCircuitMatrix(visited: number[]) {
  return visited.map((from) => visited.map((to) => walkingRoutes[from][to].cost))
}

export function solveCircuit(
  visited: number[],
  solver: Solver = 'own',
  matrix = buildCircuitMatrix(visited),
) {
  const start = performance.now()
  const solution = solvers[solver].solve(matrix)
  const runtime = performance.now() - start
  const order = [...solution.bestTour, 0].map((index) => visited[index])
  const paths = order.slice(0, -1).map((from, index) => walkingRoutes[from][order[index + 1]])
  return { order, paths, cost: solution.bestCost, expanded: solution.nodesExpanded, pruned: solution.nodesPruned, solver, runtime }
}

export type Circuit = ReturnType<typeof solveCircuit>

export function simulateSegments(circuit: Circuit) {
  let elapsed = 0
  return circuit.paths.flatMap((path, leg) => path.edges.flatMap((edge, index) => {
    const street = streets[edge]
    const points = street.from === path.nodes[index] ? street.points : [...street.points].reverse()
    const pieces = points.slice(1).map((to, i) => {
      const from = points[i]
      return { from, to, length: Math.hypot(to[0] - from[0], to[1] - from[1]) }
    })
    const length = pieces.reduce((sum, piece) => sum + piece.length, 0)
    let intervalStart = elapsed
    elapsed += street.cost
    return pieces.map(({ from, to, length: pieceLength }, i) => {
      const end = i === pieces.length - 1 ? elapsed : intervalStart + street.cost * pieceLength / length
      const part = { from, to, start: intervalStart, end, leg }
      intervalStart = end
      return part
    })
  }))
}
