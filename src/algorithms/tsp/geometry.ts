import { minCities, type City, type Tour } from './types.ts'

export function validateCities(cities: readonly City[], maxCities: number): void {
  if (cities.length < minCities || cities.length > maxCities) {
    throw new Error(`Fuerza bruta admite entre ${minCities} y ${maxCities} ciudades. Se recibieron ${cities.length}.`)
  }

  const ids = new Set<string>()
  for (const [index, city] of cities.entries()) {
    if (typeof city.id !== 'string' || city.id.trim() === '') {
      throw new Error(`La ciudad ${index + 1} debe tener un ID no vacío.`)
    }
    if (ids.has(city.id)) throw new Error(`El ID «${city.id}» está repetido.`)
    if (!Number.isFinite(city.x) || !Number.isFinite(city.y)) {
      throw new Error(`La ciudad «${city.id}» debe tener coordenadas x e y finitas.`)
    }
    ids.add(city.id)
  }
}

export function distance(a: City, b: City): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

export function distanceMatrix(cities: readonly City[]): Float64Array {
  const n = cities.length
  const weights = new Float64Array(n * n)
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const weight = distance(cities[i], cities[j])
      weights[i * n + j] = weight
      weights[j * n + i] = weight
    }
  }
  return weights
}

export function makeTour(cities: readonly City[], order: readonly number[], length: number): Tour {
  if (!Number.isFinite(length)) {
    throw new Error('La longitud del ciclo excede el rango numérico. Usa una escala de coordenadas menor.')
  }
  const cycle = order.map((index) => cities[index].id)
  cycle.push(cycle[0])
  return { cycle, length }
}
