import { measureGame } from '../shared/statistics.ts'
import { solveBranchAndBound } from '../assets/tsp/branchAndBound.ts'
import { solveBranchAndBoundComunidad } from '../assets/tsp/branchAndBoundComunidad.ts'
import { streets, walkingRoutes, type WalkingPath } from './epcot-walking-map.ts'

export const solvers = {
  own: { label: 'Algoritmo del equipo', solve: solveBranchAndBound },
  community: { label: 'Algoritmo de la comunidad', solve: solveBranchAndBoundComunidad },
}
export type Solver = keyof typeof solvers
export type Leg = { to: number; path: WalkingPath }

export function playerRoute(legs: Leg[]) {
  return {
    order: [0, ...legs.map(leg => leg.to)],
    paths: legs.map(leg => leg.path),
    cost: legs.reduce((sum, leg) => sum + leg.path.cost, 0),
  }
}

export function circuitOrder(visited: number[], bestTour: number[]) {
  return [...bestTour.map(index => visited[index]), visited[0]]
}

export type Route = ReturnType<typeof playerRoute>

export function buildCircuitMatrix(visited: number[]) {
  return visited.map((from) => visited.map((to) => walkingRoutes[from][to].cost))
}

export function solveCircuit(
  visited: number[],
  solver: Solver = 'own',
  matrix = buildCircuitMatrix(visited),
) {
  const sample = measureGame(() => solvers[solver].solve(matrix))
  if (sample.status === 'error') throw new Error(sample.message)
  const { result: solution, elapsedMs: runtime } = sample
  const order = circuitOrder(visited, solution.bestTour)
  const paths = order.slice(1).map((to, i) => walkingRoutes[order[i]][to])
  return { order, paths, cost: solution.bestCost, expanded: solution.nodesExpanded, pruned: solution.nodesPruned, solver, runtime }
}

export type Circuit = ReturnType<typeof solveCircuit>

export function simulateSegments(circuit: Route) {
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
