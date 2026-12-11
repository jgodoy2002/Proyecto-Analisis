import { useRef, useState } from 'react'
import { setCoverFuerzaBruta, type Conjuntos } from '../assets/SetCover/setcover'
import { setCoverComunidad } from '../assets/SetCover/setcovercomunidad'
import { measure } from '../shared/statistics'
import type { Measurement } from '../shared/contracts'
import './planning-missions.css'
import './set-cover-mission.css'

const experiences = [
  { id: 1, name: 'Ver una exhibición', label: 'Exhibición' },
  { id: 2, name: 'Disfrutar de un jardín', label: 'Jardín' },
  { id: 3, name: 'Explorar un pabellón', label: 'Pabellón' },
  { id: 4, name: 'Subir a una atracción', label: 'Atracción' },
  { id: 5, name: 'Descubrir otra cultura', label: 'Cultura' },
  { id: 6, name: 'Conocer vida marina', label: 'Vida marina' },
]

// Marker positions are percentages of the current EPCOT map image.
const places = [
  { id: 'the-land', name: 'The Land', area: 'World Nature', covers: [1, 2, 4], x: 73, y: 73 },
  { id: 'the-seas', name: 'The Seas', area: 'World Nature', covers: [1, 4, 6], x: 60, y: 88 },
  { id: 'mexico', name: 'Pabellón de México', area: 'World Showcase', covers: [3, 4, 5], x: 21.5, y: 52 },
  { id: 'japan', name: 'Pabellón de Japón', area: 'World Showcase', covers: [2, 3, 5], x: 58, y: 9.6 },
  { id: 'france', name: 'Pabellón de Francia', area: 'World Showcase', covers: [3, 4, 5], x: 78, y: 17.4 },
  { id: 'spaceship', name: 'Spaceship Earth', area: 'World Celebration', covers: [1, 4], x: 43.4, y: 84.2 },
  { id: 'canada', name: 'Pabellón de Canadá', area: 'World Showcase', covers: [1, 2, 3, 5], x: 69.8, y: 52.5 },
]

const sets: Conjuntos = Object.fromEntries(places.map((place) => [place.id, new Set(place.covers)]))
const available = new Set(places.flatMap((place) => place.covers))
const labels = new Map(experiences.map(({ id, label }) => [id, label]))
const placeNames = new Map(places.map(({ id, name }) => [id, name]))

export type SetCoverResult = string[] | null
export type SetCoverSolver = (universo: number[], conjuntos: Conjuntos) => SetCoverResult

type SolverMeasurement = Measurement<SetCoverResult>
type SolverKey = 'own' | 'community'

interface Props {
  mapImage: string
  onBack: () => void
  communitySolver?: SetCoverSolver
}

const emptyMeasurements: Record<SolverKey, SolverMeasurement | null> = { own: null, community: null }

function toggle<T>(values: T[], value: T) {
  return values.includes(value) ? values.filter((entry) => entry !== value) : [...values, value]
}

function formatTime(elapsedMs: number) {
  return `${elapsedMs.toFixed(4)} ms`
}

function SolverResult({ title, measurement, problemSize }: {
  title: string
  measurement: SolverMeasurement | null
  problemSize: number
}) {
  return (
    <section className="cover-solver-card" aria-label={`Resultado: ${title}`}>
      <div className="cover-solver-heading">
        <h4>{title}</h4>
        <span className="cover-solver-size">n = {problemSize}</span>
      </div>

      {!measurement && <p className="cover-empty-result">Ejecuta este algoritmo para ver sus resultados.</p>}

      {measurement?.status === 'error' && (
        <p className="cover-error" role="alert">No se pudo ejecutar: {measurement.message}</p>
      )}

      {measurement?.status === 'ok' && (
        measurement.result === null ? (
          <>
            <dl className="planning-metrics">
              <div><dt>Tiempo T(n)</dt><dd>{formatTime(measurement.elapsedMs)}</dd></div>
            </dl>
            <p role="status">No existe una cobertura para esta lista.</p>
          </>
        ) : (
          <>
            <dl className="planning-metrics">
              <div><dt>Tiempo T(n)</dt><dd>{formatTime(measurement.elapsedMs)}</dd></div>
              <div><dt>Paradas usadas</dt><dd>{measurement.result.length}</dd></div>
            </dl>
            <details open>
              <summary>Paradas elegidas ({measurement.result.length})</summary>
              <ul className="planning-result-list">
                {measurement.result.map((id) => <li key={id}>{placeNames.get(id)}</li>)}
              </ul>
            </details>
          </>
        )
      )}
    </section>
  )
}

export default function SetCoverMission({ mapImage, onBack, communitySolver = setCoverComunidad }: Props) {
  const [goals, setGoals] = useState<number[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const [measurements, setMeasurements] = useState(emptyMeasurements)
  const [isRunning, setIsRunning] = useState(false)
  const [runMessage, setRunMessage] = useState('')
  const runningRef = useRef(false)
  const resultHeading = useRef<HTMLHeadingElement>(null)

  const covered = new Set(selected.flatMap((id) => [...sets[id]]))
  const missing = goals.filter((id) => !covered.has(id))
  const unavailable = goals.filter((id) => !available.has(id))
  const problemSize = places.length

  function toggleGoal(id: number) {
    setGoals((current) => toggle(current, id))
    setMeasurements(emptyMeasurements)
    setRunMessage('')
  }

  function togglePlace(id: string) {
    setSelected((current) => toggle(current, id))
  }

  function reset() {
    setGoals([])
    setSelected([])
    setMeasurements(emptyMeasurements)
    setRunMessage('')
  }

  async function runSelectedSolver(solver: SolverKey | 'both') {
    if (runningRef.current || goals.length === 0) return

    runningRef.current = true
    setIsRunning(true)
    setRunMessage('Calculando con la misma lista de experiencias...')

    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))

    const next = { ...measurements }

    if (solver === 'own' || solver === 'both') {
      next.own = measure(() => setCoverFuerzaBruta(goals, sets))
    }
    if (solver === 'community' || solver === 'both') {
      next.community = measure(() => communitySolver(goals, sets))
    }

    setMeasurements(next)
    setRunMessage('Ejecución finalizada. Ambos algoritmos recibieron la misma entrada.')
    runningRef.current = false
    setIsRunning(false)
    requestAnimationFrame(() => resultHeading.current?.focus())
  }

  const ownOk = measurements.own?.status === 'ok' ? measurements.own : null
  const communityOk = measurements.community?.status === 'ok' ? measurements.community : null

  let sizeVerdict: string | null = null
  if (ownOk && communityOk) {
    const ownSize = ownOk.result?.length ?? null
    const communitySize = communityOk.result?.length ?? null
    if (ownSize === communitySize) sizeVerdict = 'Ambos algoritmos usaron el mismo número de paradas.'
    else if (ownSize !== null && communitySize !== null)
      sizeVerdict = `Fuerza bruta usó ${ownSize} paradas y greedy ${communitySize}: greedy no siempre encuentra el mínimo.`
  }

  let speedVerdict: string | null = null
  if (ownOk && communityOk) {
    const own = ownOk.elapsedMs
    const community = communityOk.elapsedMs
    if (Math.abs(own - community) < 0.0001) {
      speedVerdict = 'Los tiempos medidos fueron prácticamente iguales.'
    } else if (own < community) {
      speedVerdict = `Nuestra implementación fue ${(((community - own) / community) * 100).toFixed(2)}% más rápida en esta ejecución.`
    } else {
      speedVerdict = `La implementación de la comunidad fue ${(((own - community) / own) * 100).toFixed(2)}% más rápida en esta ejecución.`
    }
  }

  const hasResults = Boolean(measurements.own || measurements.community)

  return (
    <main className="epcot-screen">
      <section className="epcot-planning epcot-cover" aria-labelledby="cover-title">
        <button autoFocus className="planning-back" type="button" onClick={onBack}>
          <span aria-hidden="true">←</span> Regresar al menú
        </button>
        <header className="planning-heading">
          <span className="planning-kicker">Set Cover · Fuerza bruta</span>
          <h1 id="cover-title">Vive más con menos paradas</h1>
          <p>Encuentra el menor número de lugares de EPCOT que cubran tu lista de experiencias.</p>
        </header>

        <details className="planning-help">
          <summary>Cómo jugar</summary>
          <ol>
            <li>Elige al menos una experiencia.</li>
            <li>Añade lugares desde las tarjetas o tocando el mapa.</li>
            <li>Compara tus paradas con el mínimo que calcula el algoritmo.</li>
          </ol>
        </details>

        <section aria-labelledby="cover-goals-title">
          <h2 id="cover-goals-title">¿Qué quieres vivir en EPCOT?</h2>
          <div className="cover-goals">
            {experiences.map(({ id, name }) => {
              const chosen = goals.includes(id)
              const isCovered = covered.has(id)

              return (
                <button
                  className={chosen && isCovered ? 'cover-goal covered' : 'cover-goal'}
                  key={id}
                  type="button"
                  aria-pressed={chosen}
                  onClick={() => toggleGoal(id)}
                >
                  <span className="planning-indicator" aria-hidden="true">{chosen ? (isCovered ? '✓' : '●') : '+'}</span>
                  <span><strong>{name}</strong>{chosen && <small>{isCovered ? 'Cubierta' : 'Pendiente'}</small>}</span>
                </button>
              )
            })}
          </div>
          <p role="status">{goals.length === 0 ? 'Elige al menos una experiencia para empezar.' : missing.length > 0
            ? `Faltan por cubrir: ${missing.map((id) => labels.get(id)).join(', ')}.`
            : 'Todas tus experiencias están cubiertas.'}</p>
        </section>

        <div className="planning-layout cover-workspace">
          <section aria-labelledby="cover-map-title">
            <h2 id="cover-map-title">Mapa de EPCOT</h2>
            <p>Toca un marcador para elegir o quitar una parada.</p>
            <a className="cover-list-link" href="#cover-places-title">Ir a la lista de paradas ↓</a>
            <div className="cover-map">
              <img src={mapImage} width="1163" height="1352" alt="Mapa de EPCOT con las paradas seleccionables" />
              {places.map(({ id, name, x, y }, index) => (
                <button
                  className="cover-marker"
                  key={id}
                  type="button"
                  style={{ left: `${x}%`, top: `${y}%` }}
                  aria-label={name}
                  aria-pressed={selected.includes(id)}
                  onClick={() => togglePlace(id)}
                >
                  {index + 1}
                </button>
              ))}
            </div>
          </section>

          <section aria-labelledby="cover-places-title">
            <h2 id="cover-places-title">Paradas disponibles</h2>
            <dl className="planning-metrics cover-stats" aria-live="polite">
              <div><dt>Experiencias cubiertas</dt><dd>{goals.length - missing.length} <small> / {goals.length}</small></dd></div>
              <div><dt>Paradas elegidas</dt><dd>{selected.length}</dd></div>
            </dl>
            <ul className="planning-list">
              {places.map(({ id, name, area, covers }, index) => {
                const chosen = selected.includes(id)
                return (
                  <li key={id}>
                    <button className="planning-row cover-place" type="button" aria-pressed={chosen} onClick={() => togglePlace(id)}>
                      <span className="cover-place-number" aria-hidden="true">{index + 1}</span>
                      <span>
                        <small>{area}</small>
                        <strong>{name}</strong>
                        <small>{covers.map((goal) => labels.get(goal)).join(' · ')}</small>
                      </span>
                      <span className="planning-indicator" aria-hidden="true">{chosen ? '✓' : '+'}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
            <div className="planning-actions">
              {(goals.length > 0 || selected.length > 0) && <button className="epcot-back" type="button" onClick={reset}>Reiniciar</button>}
            </div>
          </section>
        </div>

        <section className="cover-comparison" aria-labelledby="cover-comparison-title">
          <div className="cover-comparison-heading">
            <h2 id="cover-comparison-title">Compara los algoritmos</h2>
            <span className="cover-problem-size">Tamaño del problema: n = {problemSize}</span>
          </div>

          <div className="cover-run-actions">
            <button
              className="cover-run-button cover-run-primary"
              type="button"
              onClick={() => runSelectedSolver('own')}
              disabled={isRunning || goals.length === 0}
            >
              Nuestro algoritmo
            </button>
            <button
              className="cover-run-button"
              type="button"
              onClick={() => runSelectedSolver('community')}
              disabled={isRunning || goals.length === 0}
            >
              Algoritmo comunidad
            </button>
            <button
              className="cover-run-button"
              type="button"
              onClick={() => runSelectedSolver('both')}
              disabled={isRunning || goals.length === 0}
            >
              {isRunning ? 'Calculando…' : 'Ambos'}
            </button>
          </div>

          {unavailable.length > 0 && (
            <p className="cover-error" role="status">
              Ningún lugar cubre: {unavailable.map((id) => labels.get(id)).join(', ')}.
            </p>
          )}

          {runMessage && <p className="cover-run-message" role="status">{runMessage}</p>}

          <div className="cover-solver-grid" aria-busy={isRunning}>
            <SolverResult title="Fuerza bruta (propio)" measurement={measurements.own} problemSize={problemSize} />
            <SolverResult title="Greedy · TutorialsPoint" measurement={measurements.community} problemSize={problemSize} />
          </div>

          {ownOk && communityOk && (
            <section className="cover-consistency" aria-live="polite">
              <h3 ref={resultHeading} tabIndex={-1}>Comparación de resultados</h3>
              {sizeVerdict && <p>{sizeVerdict}</p>}
              {speedVerdict && <p className="cover-speed-verdict">{speedVerdict}</p>}
            </section>
          )}

          {hasResults && !(ownOk && communityOk) && (
            <h3 className="cover-visually-hidden" ref={resultHeading} tabIndex={-1}>Resultados actualizados</h3>
          )}
        </section>
      </section>
    </main>
  )
}