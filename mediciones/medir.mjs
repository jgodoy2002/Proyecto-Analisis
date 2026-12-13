import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { cpus } from 'node:os'
import { join, resolve } from 'node:path'
import { casos, coberturas, cantidadParadas } from './casos.mjs'

assert(global.gc, 'Desde la raíz del proyecto ejecuta node --expose-gc mediciones/medir.mjs')
const destino = resolve(import.meta.dirname, process.argv[2] || '../resultados-benchmark/informe')
const calentamiento = 10
const repeticiones = 30
const resumen = []
const detalle = []

function mediana(muestras) {
  const ordenadas = [...muestras].sort((a, b) => a - b)
  const mitad = Math.floor(ordenadas.length / 2)
  return ordenadas.length % 2 ? ordenadas[mitad] : (ordenadas[mitad - 1] + ordenadas[mitad]) / 2
}

function medir(caso) {
  const { problema, tamano, entrada } = caso
  let optimo = caso.optimo
  const lote = problema === 'TSP' && tamano >= 9 ? 1 : 100
  const propio = { nombre: 'Propio', ejecutar: caso.propio, tiempos: [], memoria: [] }
  const referencia = { nombre: 'Referencia', ejecutar: caso.referencia, tiempos: [], memoria: [] }
  const orden = ronda => ronda % 2 ? [referencia, propio] : [propio, referencia]

  function verificar(salida) {
    const solucion = caso.comprobar(salida)
    if (problema === 'TSP') optimo ??= solucion.resultado
    if (problema !== 'Set Cover') assert.equal(solucion.resultado, optimo)
    return solucion
  }

  for (let ronda = -calentamiento; ronda < repeticiones; ronda++) {
    for (const version of orden(ronda)) {
      const ejecutar = version.ejecutar
      let salida
      const inicio = performance.now()
      for (let i = 0; i < lote; i++) salida = ejecutar()
      const tiempo = (performance.now() - inicio) / lote
      verificar(salida)
      if (ronda >= 0) version.tiempos.push(tiempo)
    }
  }

  for (let ronda = 0; ronda < repeticiones; ronda++) {
    for (const version of orden(ronda)) {
      global.gc()
      const antes = process.memoryUsage().heapUsed
      const salida = version.ejecutar()
      const cambioKiB = (process.memoryUsage().heapUsed - antes) / 1024
      const { resultado, seleccion } = verificar(salida)
      version.memoria.push(cambioKiB)
      version.resultado = resultado
      detalle.push([
        problema, tamano, version.nombre, ronda + 1, lote,
        version.tiempos[ronda], cambioKiB, resultado, seleccion,
      ])
    }
    assert.equal(propio.resultado, referencia.resultado)
  }

  resumen.push([
    problema, tamano, entrada, propio.resultado, optimo,
    mediana(propio.tiempos), mediana(referencia.tiempos),
    mediana(propio.memoria), mediana(referencia.memoria),
  ])
}

function guardarCsv(nombre, columnas, filas) {
  const lineas = [columnas, ...filas.map(fila => fila.join(','))]
  writeFileSync(join(destino, nombre), '\uFEFF' + lineas.join('\r\n') + '\r\n')
}

for (const caso of casos) medir(caso)

mkdirSync(destino, { recursive: true })
guardarCsv('Resumen.csv', 'problema,tamano,entrada,resultado_ambos,optimo,propio_ms,referencia_ms,propio_KiB,referencia_KiB', resumen)
guardarCsv('Detalle.csv', 'problema,tamano,version,repeticion,lote,ms_por_llamada,delta_heap_KiB,resultado,seleccion', detalle)
guardarCsv('Coberturas.csv', 'experiencias,ambos_voraces,minimo,paradas_extra', coberturas)

const conParadasExtra = coberturas.filter(fila => fila[3] > 0)
const entorno = {
  cpu: cpus()[0].model,
  node: process.version,
  os: process.platform,
  places: cantidadParadas,
  misses: conParadasExtra.length,
  example: conParadasExtra[0],
  fecha: new Date().toISOString(),
}
writeFileSync(join(destino, 'entorno.json'), JSON.stringify(entorno, null, 2))

console.table(resumen.map(([problema, tamano, , resultado, optimo, equipo, comunidad]) => ({
  problema, tamano, resultado, optimo,
  'equipo (ms)': equipo.toFixed(6),
  'comunidad (ms)': comunidad.toFixed(6),
})))
console.log(join(destino, 'Resumen.csv'))
