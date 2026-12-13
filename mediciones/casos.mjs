import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { buildCircuitMatrix, solvers } from '../src/frontend/tsp-circuit.ts'
import { tourCost } from '../src/assets/tsp/branchAndBound.ts'
import { setCover } from '../src/assets/SetCover/setcover.ts'
import { setCoverComunidad } from '../src/assets/SetCover/setcovercomunidad.ts'
import { knapsack } from '../src/assets/Knapsack/knapsack.ts'
import { knapsackComunidad } from '../src/assets/Knapsack/knapsackcomunidad.ts'
import { circuitos } from './circuitos.ts'

export const casos = []
export const coberturas = []

function leerPantalla(nombre) {
  return readFileSync(new URL('../src/frontend/' + nombre + 'Mission.tsx', import.meta.url), 'utf8')
}

const patronArticulo = /id: (\d+), name: "([^"]+)", weightKg: (\d+), value: (\d+)/g
const articulos = [...leerPantalla('Knapsack').matchAll(patronArticulo)].map(
  ([, id, name, peso, utilidad]) => ({ id: Number(id), name, weightKg: Number(peso), value: Number(utilidad) })
)
const patronParada = /id: '([^']+)', name: .*?covers: \[([\d, ]+)\]/g
const paradas = [...leerPantalla('SetCover').matchAll(patronParada)].map(
  ([, id, metas]) => [id, new Set(metas.split(',').map(Number))]
)
assert.equal(articulos.length, 8, 'Se esperaban 8 artículos en starterItems.')
assert.equal(paradas.length, 18, 'Se esperaban 18 paradas en places.')

for (const { size, visited } of circuitos) {
  const matriz = buildCircuitMatrix(visited)
  casos.push({
    problema: 'TSP', tamano: size, entrada: visited.join('-'),
    propio: () => solvers.own.solve(matriz),
    referencia: () => solvers.community.solve(matriz),
    comprobar({ finished, bestTour, bestCost }) {
      assert(finished && bestTour[0] === 0, 'El circuito debe partir de la entrada y terminar la búsqueda.')
      assert.deepEqual([...bestTour].sort((a, b) => a - b), [...matriz.keys()])
      assert.equal(tourCost(bestTour, matriz), bestCost)
      const ruta = bestTour.map(indice => visited[indice])
      return { resultado: bestCost / 100, seleccion: [...ruta, 0].join('-') }
    },
  })
}

const experiencias = Array.from({ length: 12 }, (_, i) => i + 1)
const bitDe = id => 1 << (id - 1)
const total = 2 ** experiencias.length

function coberturasMinimas() {
  const mejores = Array(total).fill(null)
  mejores[0] = []
  for (const [id, metas] of paradas) {
    const aporte = [...metas].reduce((bits, meta) => bits | bitDe(meta), 0)
    for (const [mascara, ruta] of mejores.slice().entries()) {
      if (!ruta) continue
      const union = mascara | aporte
      if (!mejores[union] || ruta.length + 1 < mejores[union].length) {
        mejores[union] = [...ruta, id]
      }
    }
  }

  for (let mascara = total - 1; mascara > 0; mascara--) {
    const ruta = mejores[mascara]
    if (!ruta) continue
    for (const id of experiencias) {
      if (!(mascara & bitDe(id))) continue
      const menosUna = mascara ^ bitDe(id)
      if (!mejores[menosUna] || ruta.length < mejores[menosUna].length) {
        mejores[menosUna] = ruta
      }
    }
  }
  return mejores
}

const minimas = coberturasMinimas()
const casosCronometrados = [1, 3, 6, 9, 12].map(cantidad => 2 ** cantidad - 1)
for (let mascara = 1; mascara < total; mascara++) {
  const metas = experiencias.filter(id => mascara & bitDe(id))
  const opciones = Object.fromEntries(paradas.filter(([, cubre]) => metas.some(id => cubre.has(id))))
  const propio = () => setCover(metas, opciones)
  const referencia = () => setCoverComunidad(metas, opciones)
  const minima = minimas[mascara]

  function comprobar(ruta) {
    assert(ruta && metas.every(meta => ruta.some(id => opciones[id].has(meta))),
      'Quedaron experiencias sin cubrir en el caso ' + metas.join('-'))
    return { resultado: ruta.length, seleccion: ruta.join(' ') }
  }

  const ruta = propio()
  assert.deepEqual(ruta, referencia(), 'Las versiones eligieron paradas distintas para ' + metas.join('-'))
  comprobar(ruta)
  coberturas.push([metas.join('-'), ruta.join(' '), minima.join(' '), ruta.length - minima.length])
  if (casosCronometrados.includes(mascara)) {
    casos.push({
      problema: 'Set Cover', tamano: metas.length, entrada: Object.keys(opciones).length,
      optimo: minima.length, propio, referencia, comprobar,
    })
  }
}

const peso = lista => lista.reduce((suma, articulo) => suma + articulo.weightKg, 0)
const utilidad = lista => lista.reduce((suma, articulo) => suma + articulo.value, 0)

function utilidadMaxima(capacidad) {
  let maxima = 0
  for (let mascara = 0; mascara < 2 ** articulos.length; mascara++) {
    const lista = articulos.filter((_, i) => mascara & (1 << i))
    if (peso(lista) <= capacidad) maxima = Math.max(maxima, utilidad(lista))
  }
  return maxima
}

for (const capacidad of [0, 1, 2, 5, 10]) {
  casos.push({
    problema: 'Mochila', tamano: capacidad, entrada: articulos.length,
    optimo: utilidadMaxima(capacidad),
    propio: () => knapsack(articulos, capacidad),
    referencia: () => knapsackComunidad(articulos, capacidad),
    comprobar({ selectedItems, totalWeightKg, totalUtility }) {
      assert.equal(new Set(selectedItems).size, selectedItems.length, 'Hay un artículo repetido.')
      assert(selectedItems.every(articulo => articulos.includes(articulo)))
      assert.equal(peso(selectedItems), totalWeightKg)
      assert(totalWeightKg <= capacidad, 'La mochila excede la capacidad.')
      assert.equal(utilidad(selectedItems), totalUtility)
      return { resultado: totalUtility, seleccion: selectedItems.map(a => a.id).join('-') || 'ninguno' }
    },
  })
}

export const cantidadParadas = paradas.length
