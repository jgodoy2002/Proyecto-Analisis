import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bruteForce, type City } from '../src/algorithms/tsp/index.ts'
import { parseCities } from '../src/algorithms/tsp/input.ts'

const square: City[] = [
  { id: 'A', x: 0, y: 0 },
  { id: 'B', x: 1, y: 0 },
  { id: 'C', x: 1, y: 1 },
  { id: 'D', x: 0, y: 1 },
]

test('el cuadrado unitario devuelve un ciclo de longitud 4 con desempate reproducible', () => {
  const expected = { cycle: ['A', 'B', 'C', 'D', 'A'], length: 4 }
  assert.deepEqual(bruteForce(square), expected)
  assert.deepEqual(bruteForce(square), expected)
})

test('el triángulo usa las distancias sin redondearlas', () => {
  const cities = parseCities('A, 0, 0\nB, 1, 1\nC, 2, 0')
  assert.equal(bruteForce(cities).length, 2 + 2 * Math.SQRT2)
})

test('acepta coordenadas coincidentes con IDs distintos', () => {
  const cities = square.map(({ id }) => ({ id, x: 0, y: 0 }))
  assert.deepEqual(bruteForce(cities), { cycle: ['A', 'B', 'C', 'D', 'A'], length: 0 })
})

test('rechaza IDs repetidos, coordenadas no finitas y tamaños fuera del límite', () => {
  assert.throws(() => bruteForce([...square, square[0]]), /repetido/)
  assert.throws(() => bruteForce([...square, { id: 'E', x: Infinity, y: 0 }]), /finitas/)
  assert.throws(() => bruteForce(square.slice(0, 2)), /entre 3 y 10/)
  const eleven = Array.from({ length: 11 }, (_, i) => ({ id: String(i), x: i, y: 0 }))
  assert.throws(() => bruteForce(eleven), /entre 3 y 10/)
})

test('indica qué línea tiene un formato inválido', () => {
  assert.throws(() => parseCities('A, 0, 0\nB, 1'), /parada 2/)
})
