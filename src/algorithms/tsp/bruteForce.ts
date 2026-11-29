import type { Solver } from '../../shared/contracts.ts'
import { distanceMatrix, makeTour, validateCities } from './geometry.ts'
import { maxBruteForceCities, type City, type Tour } from './types.ts'

export const bruteForce: Solver<readonly City[], Tour> = (cities) => {
  validateCities(cities, maxBruteForceCities)
  const n = cities.length
  const weights = distanceMatrix(cities)
  const order = Array.from(cities, (_, index) => index)
  let bestLength = Infinity
  let bestRank = 0
  let rank = 0

  function visit(depth: number, cost: number): void {
    const previous = order[depth - 1]
    if (depth === n) {
      const length = cost + weights[previous * n]
      // Conservar el primer mínimo según el orden determinista de enumeración.
      if (length < bestLength) {
        bestLength = length
        bestRank = rank
      }
      rank++
      return
    }

    for (let i = depth; i < n; i++) {
      const next = order[i]
      order[i] = order[depth]
      order[depth] = next
      visit(depth + 1, cost + weights[previous * n + next])
      order[depth] = order[i]
      order[i] = next
    }
  }

  visit(1, 0)

  // Cada rama tiene (n - depth - 1)! hojas. Recuperar el orden por su posición
  // evita copiar la ruta en cada mejora y mantiene el coste constante por hoja.
  const factorial = [1]
  for (let i = 1; i < n; i++) factorial[i] = i * factorial[i - 1]
  for (let depth = 1; depth < n; depth++) {
    const block = factorial[n - depth - 1]
    const index = depth + Math.floor(bestRank / block)
    const next = order[index]
    order[index] = order[depth]
    order[depth] = next
    bestRank %= block
  }
  return makeTour(cities, order, bestLength)
}
