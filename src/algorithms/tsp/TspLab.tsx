import { useState, type FormEvent } from 'react'
import type { Measurement } from '../../shared/contracts.ts'
import { Panel } from '../../shared/Panel.tsx'
import { measure } from '../../shared/statistics.ts'
import { bruteForce, maxBruteForceCities, minCities, type Tour } from './index.ts'
import { parseCities } from './input.ts'

const example = [
  'Cinderella Castle, 0, 0',
  'Space Mountain, 1, 0',
  'Astro Orbiter, 1, 1',
  'Jungle Cruise, 0, 1',
].join('\n')

const format = new Intl.NumberFormat('es-GT', { maximumFractionDigits: 4 })

export function TspLab() {
  const [input, setInput] = useState(example)
  const [result, setResult] = useState<Measurement<Tour> | null>(null)

  function solve(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setResult(measure(() => bruteForce(parseCities(input))))
  }

  return (
    <main>
      <p>Laboratorio de decisiones</p>
      <h1>El problema del viajante</h1>
      <Panel title="Fuerza bruta">
        <form onSubmit={solve}>
          <label htmlFor="tsp-cities">Atracciones</label>
          <p id="tsp-format">
            Escribe entre {minCities} y {maxBruteForceCities} paradas, una por línea en formato <code>ID, x, y</code>.
            La primera es el origen. El ejemplo de Magic Kingdom usa coordenadas ficticias.
          </p>
          <textarea
            id="tsp-cities"
            aria-describedby="tsp-format"
            rows={6}
            value={input}
            spellCheck={false}
            onChange={(event) => {
              setInput(event.target.value)
              setResult(null)
            }}
          />
          <button type="submit">Calcular ruta</button>
        </form>
      </Panel>
      <div role="status">
        {result?.status === 'error' && <p>{result.message}</p>}
        {result?.status === 'ok' && (
          <Panel title="Resultado">
            <p>{result.result.cycle.join(' → ')}</p>
            <p>Longitud de la ruta: {format.format(result.result.length)} unidades.</p>
            <p>Tiempo de ejecución: {format.format(result.elapsedMs)} ms.</p>
          </Panel>
        )}
      </div>
    </main>
  )
}
