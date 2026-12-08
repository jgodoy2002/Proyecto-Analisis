// branchAndBound.ts
// Branch & Bound para el TSP (ciclo hamiltoniano de costo mínimo).
// Estrategia: búsqueda en profundidad (DFS) con poda por cota inferior
// y cota superior inicial dada por la heurística del vecino más cercano.

export interface City {
  x: number;
  y: number;
}

export type Matrix = number[][];

export interface Progress {
  bestCost: number;
  bestTour: number[]; // permutación de ciudades; el ciclo vuelve a tour[0]
  nodesExpanded: number; // nodos del árbol de búsqueda explorados
  nodesPruned: number; // nodos descartados por la cota
  finished: boolean;
}

interface Node {
  path: number[];
  visited: number; // máscara de bits (n <= 30)
  cost: number; // costo acumulado del camino parcial
}

/** Matriz de distancias euclidianas. */
export function buildDistanceMatrix(cities: City[]): Matrix {
  return cities.map((a) =>
    cities.map((b) => Math.hypot(a.x - b.x, a.y - b.y))
  );
}

export function tourCost(tour: number[], d: Matrix): number {
  let total = 0;
  for (let i = 0; i < tour.length; i++) {
    total += d[tour[i]][tour[(i + 1) % tour.length]];
  }
  return total;
}

/** Cota superior inicial: vecino más cercano desde la ciudad 0. */
export function nearestNeighbor(d: Matrix): number[] {
  const n = d.length;
  const tour = [0];
  const used = new Array<boolean>(n).fill(false);
  used[0] = true;
  while (tour.length < n) {
    const last = tour[tour.length - 1];
    let best = -1;
    for (let j = 0; j < n; j++) {
      if (!used[j] && (best === -1 || d[last][j] < d[last][best])) best = j;
    }
    used[best] = true;
    tour.push(best);
  }
  return tour;
}

/**
 * Cota inferior de cualquier tour que extienda este camino parcial.
 *
 * En lo que falta del recorrido, la última ciudad del camino y cada ciudad
 * no visitada necesitan exactamente UNA arista de salida:
 *   - la última ciudad sale hacia una ciudad no visitada,
 *   - cada no visitada sale hacia otra no visitada o regresa a la ciudad 0.
 * Como son aristas con orígenes distintos, la suma de los mínimos de cada
 * origen no puede superar el costo real del resto del tour => cota válida.
 */
function lowerBound(node: Node, d: Matrix): number {
  const n = d.length;
  const last = node.path[node.path.length - 1];
  let remaining = 0;
  for (let v = 0; v < n; v++) if (!(node.visited & (1 << v))) remaining++;

  if (remaining === 0) return node.cost + d[last][0];

  let bound = node.cost;

  // Salida de la última ciudad del camino parcial.
  let minFromLast = Infinity;
  for (let v = 0; v < n; v++) {
    if (!(node.visited & (1 << v)) && d[last][v] < minFromLast) {
      minFromLast = d[last][v];
    }
  }
  bound += minFromLast;

  // Salida de cada ciudad no visitada.
  for (let u = 0; u < n; u++) {
    if (node.visited & (1 << u)) continue;
    let m = d[u][0]; // opción de regresar al origen
    for (let v = 0; v < n; v++) {
      if (v !== u && !(node.visited & (1 << v)) && d[u][v] < m) m = d[u][v];
    }
    bound += m;
  }
  return bound;
}

/**
 * Solver incremental: `step(budgetMs)` trabaja un rato y devuelve el progreso,
 * así la interfaz de React no se congela mientras se explora el árbol.
 */
export class BranchAndBoundSolver {
  private d: Matrix;
  private n: number;
  private stack: Node[];
  private bestCost: number;
  private bestTour: number[];
  private expanded = 0;
  private pruned = 0;

  constructor(d: Matrix) {
    if (d.length > 30) throw new Error("Máximo 30 ciudades (máscara de 32 bits).");
    this.d = d;
    this.n = d.length;
    this.bestTour = nearestNeighbor(d); // cota superior inicial
    this.bestCost = tourCost(this.bestTour, d);
    this.stack = [{ path: [0], visited: 1, cost: 0 }];
  }

  step(budgetMs = 12): Progress {
    const { d, n } = this;
    const deadline = performance.now() + budgetMs;

    while (this.stack.length > 0 && performance.now() < deadline) {
      const node = this.stack.pop()!;

      // Poda: si ni en el mejor caso mejora el incumbente, se descarta.
      if (lowerBound(node, d) >= this.bestCost) {
        this.pruned++;
        continue;
      }
      this.expanded++;

      const last = node.path[node.path.length - 1];

      // Hoja: camino completo, cerrar el ciclo.
      if (node.path.length === n) {
        const total = node.cost + d[last][0];
        if (total < this.bestCost) {
          this.bestCost = total;
          this.bestTour = node.path.slice();
        }
        continue;
      }

      // Ramificación: una rama por cada ciudad aún no visitada.
      const children: Node[] = [];
      for (let v = 0; v < n; v++) {
        if (node.visited & (1 << v)) continue;
        children.push({
          path: [...node.path, v],
          visited: node.visited | (1 << v),
          cost: node.cost + d[last][v],
        });
      }
      // Se apilan de mayor a menor distancia para que el DFS explore primero
      // la ciudad más cercana (encuentra buenas soluciones antes => más poda).
      children.sort((a, b) => {
        const la = a.path[a.path.length - 1];
        const lb = b.path[b.path.length - 1];
        return d[last][lb] - d[last][la];
      });
      for (const c of children) this.stack.push(c);
    }

    return {
      bestCost: this.bestCost,
      bestTour: this.bestTour,
      nodesExpanded: this.expanded,
      nodesPruned: this.pruned,
      finished: this.stack.length === 0,
    };
  }
}

/** Versión síncrona, útil para pruebas y para medir tiempos en el informe. */
export function solveBranchAndBound(d: Matrix): Progress {
  const solver = new BranchAndBoundSolver(d);
  let p = solver.step(Infinity);
  while (!p.finished) p = solver.step(Infinity);
  return p;
}