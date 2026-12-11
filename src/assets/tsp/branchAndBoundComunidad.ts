import { tourCost } from "./branchAndBound";
import type { Matrix, Progress } from "./branchAndBound";

// Branch & Bound "clásico": método de la matriz reducida (Little et al., 1963).
// Diferencias con branchAndBound.ts (el tuyo):
//  - NO empieza con el vecino más cercano: la mejor solución parte en infinito.
//  - La cota se calcula reduciendo una matriz (restar el mínimo de cada fila y columna).
//  - Cada nodo guarda su propia copia de la matriz (usa más memoria).

interface Nodo {
  matriz: number[][]; // matriz reducida de este nodo
  camino: number[];
  cota: number; // cota inferior de cualquier tour que siga este camino
}

/** Resta el mínimo de cada fila y de cada columna. Devuelve cuánto se restó en total. */
function reducir(m: number[][]): number {
  const n = m.length;
  let total = 0;
  for (let i = 0; i < n; i++) {
    const min = Math.min(...m[i]);
    if (min > 0 && min !== Infinity) {
      for (let j = 0; j < n; j++) m[i][j] -= min;
      total += min;
    }
  }
  for (let j = 0; j < n; j++) {
    let min = Infinity;
    for (let i = 0; i < n; i++) if (m[i][j] < min) min = m[i][j];
    if (min > 0 && min !== Infinity) {
      for (let i = 0; i < n; i++) m[i][j] -= min;
      total += min;
    }
  }
  return total;
}

export function solveBranchAndBoundComunidad(d: Matrix): Progress {
  const n = d.length;
  let bestCost = Infinity;
  let bestTour: number[] = [];
  let expanded = 0;
  let pruned = 0;

  // Diagonal en infinito: una ciudad no puede ir a sí misma.
  const raiz = d.map((fila, i) => fila.map((v, j) => (i === j ? Infinity : v)));
  const stack: Nodo[] = [{ matriz: raiz, camino: [0], cota: reducir(raiz) }];

  while (stack.length > 0) {
    const nodo = stack.pop()!;
    if (nodo.cota >= bestCost - 1e-9) {
      pruned++;
      continue;
    }
    expanded++;

    const ultima = nodo.camino[nodo.camino.length - 1];
    const hijos: Nodo[] = [];

    for (let j = 0; j < n; j++) {
      if (nodo.camino.includes(j)) continue;
      const camino = [...nodo.camino, j];

      // Camino completo: se cierra el ciclo con el costo real.
      if (camino.length === n) {
        const total = tourCost(camino, d);
        if (total < bestCost) {
          bestCost = total;
          bestTour = camino;
        }
        continue;
      }

      // Hijo: se bloquea la fila de "ultima", la columna de j y el regreso j -> 0.
      const m = nodo.matriz.map((fila) => fila.slice());
      for (let k = 0; k < n; k++) {
        m[ultima][k] = Infinity;
        m[k][j] = Infinity;
      }
      m[j][0] = Infinity;
      const cota = nodo.cota + nodo.matriz[ultima][j] + reducir(m);

      if (cota >= bestCost - 1e-9) pruned++;
      else hijos.push({ matriz: m, camino, cota });
    }

    // Se apilan de mayor a menor cota para explorar primero el más prometedor.
    hijos.sort((a, b) => b.cota - a.cota);
    for (const h of hijos) stack.push(h);
  }

  return {
    bestCost,
    bestTour,
    nodesExpanded: expanded,
    nodesPruned: pruned,
    finished: true,
  };
}
