import { useRef, useState, type MouseEvent } from 'react'
import { setCoverFuerzaBruta, type Conjuntos } from '../assets/SetCover/setcover'
import { setCoverComunidad } from '../assets/SetCover/setcovercomunidad'
import { measure } from '../shared/statistics'
import type { Measurement } from '../shared/contracts'
import './planning-missions.css'
import './set-cover-mission.css'

// Los ids 1-6 se conservan; 7-12 son experiencias nuevas.
const experiences = [
  { id: 1, name: 'Ver una exhibición', label: 'Exhibición' },
  { id: 2, name: 'Disfrutar de un jardín', label: 'Jardín' },
  { id: 3, name: 'Explorar un pabellón', label: 'Pabellón' },
  { id: 4, name: 'Subir a una atracción', label: 'Atracción' },
  { id: 5, name: 'Descubrir otra cultura', label: 'Cultura' },
  { id: 6, name: 'Conocer vida marina', label: 'Vida marina' },
  { id: 7, name: 'Ver un espectáculo', label: 'Espectáculo' },
  { id: 8, name: 'Probar comida local', label: 'Gastronomía' },
  { id: 9, name: 'Comprar un recuerdo', label: 'Recuerdos' },
  { id: 10, name: 'Aprender ciencia y tecnología', label: 'Ciencia' },
  { id: 11, name: 'Conocer personajes', label: 'Personajes' },
  { id: 12, name: 'Disfrutar una vista panorámica', label: 'Vista' },
]

// Marker positions are percentages of the current EPCOT map image.
// Las paradas nuevas tienen posiciones aproximadas: Shift + clic sobre el mapa
// imprime en consola el x / y exacto para ajustarlas.
const places = [
  { id: 'the-land', name: 'The Land', area: 'World Nature', covers: [1, 2, 4, 8, 10], x: 73, y: 73 },
  { id: 'the-seas', name: 'The Seas', area: 'World Nature', covers: [1, 4, 6, 10, 11], x: 60, y: 88 },
  { id: 'mexico', name: 'Pabellón de México', area: 'World Showcase', covers: [3, 4, 5, 8, 9], x: 21.5, y: 52 },
  { id: 'japan', name: 'Pabellón de Japón', area: 'World Showcase', covers: [2, 3, 5, 8, 9], x: 58, y: 9.6 },
  { id: 'france', name: 'Pabellón de Francia', area: 'World Showcase', covers: [3, 4, 5, 7, 8, 9], x: 78, y: 17.4 },
  { id: 'spaceship', name: 'Spaceship Earth', area: 'World Celebration', covers: [1, 4, 10, 12], x: 43.4, y: 84.2 },
  { id: 'canada', name: 'Pabellón de Canadá', area: 'World Showcase', covers: [1, 2, 3, 5, 7, 9], x: 69.8, y: 52.5 },
  { id: 'germany', name: 'Pabellón de Alemania', area: 'World Showcase', covers: [3, 5, 8, 9], x: 9, y: 14 },
  { id: 'italy', name: 'Pabellón de Italia', area: 'World Showcase', covers: [3, 5, 8, 9], x: 24, y: 8 },
  { id: 'american', name: 'The American Adventure', area: 'World Showcase', covers: [1, 3, 5, 7], x: 42, y: 5 },
  { id: 'morocco', name: 'Pabellón de Marruecos', area: 'World Showcase', covers: [1, 3, 5, 8, 9], x: 73, y: 7 },
  { id: 'china', name: 'Pabellón de China', area: 'World Showcase', covers: [3, 5, 7, 9], x: 9, y: 32 },
  { id: 'norway', name: 'Pabellón de Noruega', area: 'World Showcase', covers: [3, 4, 5, 8, 9, 11], x: 9, y: 41 },
  { id: 'uk', name: 'Pabellón de Reino Unido', area: 'World Showcase', covers: [3, 5, 8, 9], x: 85, y: 41 },
  { id: 'test-track', name: 'Test Track', area: 'World Discovery', covers: [4, 10], x: 20, y: 64 },
  { id: 'mission-space', name: 'Mission: SPACE', area: 'World Discovery', covers: [4, 10], x: 8, y: 71 },
  { id: 'cosmic-rewind', name: 'Guardians of the Galaxy: Cosmic Rewind', area: 'World Discovery', covers: [4, 11], x: 29, y: 89 },
  { id: 'lagoon', name: 'Laguna de World Showcase', area: 'World Showcase', covers: [7, 12], x: 41, y: 28 },
]

const sets: Conjuntos = Object.fromEntries(places.map((place) => [place.id, new Set(place.covers)]))
const available = new Set(places.flatMap((place) => place.covers))
const labels = new Map(experiences.map(({ id, label }) => [id, label]))
const placeNames = new Map(places.map(({ id, name }) => [id, name]))

// Solo las paradas que cubren al menos una experiencia elegida entran al problema.
// Así n cambia con la lista del jugador y ambos algoritmos reciben la misma entrada.
function relevantSets(goals: number[]): Conjuntos {
  return Object.fromEntries(
    places.filter((place) => place.covers.some((goal) => goals.includes(goal))).map((place) => [place.id, sets[place.id]]),
  )
}

// Busca otras coberturas válidas (sin paradas sobrantes), de menor a mayor tamaño.
// Se calcula aparte del cronómetro, así que no afecta los tiempos medidos.
function popcount(value: number) {
  let count = 0
  for (let rest = value; rest; rest &= rest - 1) count++
  return count
}

function findCovers(goals: number[], input: Conjuntos, limit = 3): string[][] {
  const ids = Object.keys(input)
  const n = ids.length
  if (n === 0 || n > 20) return []

  const goalBit = new Map(goals.map((goal, index) => [goal, 1 << index]))
  const masks = ids.map((id) => [...input[id]].reduce((acc, goal) => acc | (goalBit.get(goal) ?? 0), 0))
  const full = (1 << goals.length) - 1
  const cover = new Int32Array(1 << n)
  const found: number[] = []

  for (let mask = 1; mask < 1 << n; mask++) {
    const low = mask & -mask
    cover[mask] = cover[mask ^ low] | masks[31 - Math.clz32(low)]
    if (cover[mask] !== full) continue

    let minimal = true
    for (let rest = mask; rest; rest &= rest - 1) {
      if (cover[mask ^ (rest & -rest)] === full) { minimal = false; break }
    }
    if (minimal) found.push(mask)
  }

  found.sort((a, b) => popcount(a) - popcount(b) || a - b)
  return found.slice(0, limit).map((mask) => ids.filter((_, index) => mask & (1 << index)))
}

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

function SolverResult({ title, measurement, problemSize, candidates }: {
  title: string
  measurement: SolverMeasurement | null
  problemSize: number
  candidates: string[][]
}) {
  const own = measurement?.status === 'ok' ? measurement.result : null
  const ownKey = own ? [...own].sort().join('|') : null
  const alternatives = candidates.filter((option) => [...option].sort().join('|') !== ownKey).slice(0, 2)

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
            {alternatives.length > 0 ? (
              <details className="cover-alternatives">
                <summary>Otras opciones ({alternatives.length})</summary>
                <ol>
                  {alternatives.map((option, index) => (
                    <li key={option.join('|')}>
                      <strong>Opción {index + 2}</strong>
                      <span>{option.map((id) => placeNames.get(id)).join(' + ')}</span>
                      <small>{option.length} {option.length === 1 ? 'parada' : 'paradas'}</small>
                    </li>
                  ))}
                </ol>
              </details>
            ) : (
              <p className="cover-empty-result">No hay otras combinaciones que cubran tu lista.</p>
            )}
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
  const [candidates, setCandidates] = useState<string[][]>([])
  const [isRunning, setIsRunning] = useState(false)
  const [runMessage, setRunMessage] = useState('')
  const runningRef = useRef(false)
  const resultHeading = useRef<HTMLHeadingElement>(null)

  const covered = new Set(selected.flatMap((id) => [...sets[id]]))
  const missing = goals.filter((id) => !covered.has(id))
  const unavailable = goals.filter((id) => !available.has(id))
  const problemSets = relevantSets(goals)
  const problemSize = Object.keys(problemSets).length
  const hasGoals = goals.length > 0

  function isRelevant(covers: number[]) {
    return covers.some((goal) => goals.includes(goal))
  }

  function toggleGoal(id: number) {
    setGoals((current) => toggle(current, id))
    setMeasurements(emptyMeasurements)
    setCandidates([])
    setRunMessage('')
  }

  function togglePlace(id: string) {
    setSelected((current) => toggle(current, id))
  }

  function reset() {
    setGoals([])
    setSelected([])
    setMeasurements(emptyMeasurements)
    setCandidates([])
    setRunMessage('')
  }

  // Ayuda para calibrar marcadores nuevos: Shift + clic sobre el mapa.
  function logMapPosition(event: MouseEvent<HTMLDivElement>) {
    if (!event.shiftKey) return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width) * 100
    const y = ((event.clientY - rect.top) / rect.height) * 100
    console.log(`x: ${x.toFixed(1)}, y: ${y.toFixed(1)}`)
  }

  async function runSelectedSolver(solver: SolverKey | 'both') {
    if (runningRef.current || goals.length === 0) return

    runningRef.current = true
    setIsRunning(true)
    setRunMessage('Calculando con la misma lista de experiencias...')

    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))

    const next = { ...measurements }
    const input = relevantSets(goals)

    if (solver === 'own' || solver === 'both') {
      next.own = measure(() => setCoverFuerzaBruta(goals, input))
    }
    if (solver === 'community' || solver === 'both') {
      next.community = measure(() => communitySolver(goals, input))
    }

    setMeasurements(next)
    setCandidates(findCovers(goals, input))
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
            <div className="cover-map" onClick={logMapPosition}>
              <img src={mapImage} width="1163" height="1352" alt="Mapa de EPCOT con las paradas seleccionables" />
              {places.map(({ id, name, x, y, covers }, index) => (
                <button
                  className={hasGoals && !isRelevant(covers) ? 'cover-marker dimmed' : 'cover-marker'}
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
            <p className="cover-list-hint">
              {hasGoals
                ? `${problemSize} de ${places.length} paradas cubren algo de tu lista. Las demás aparecen atenuadas.`
                : `${places.length} paradas disponibles. Elige experiencias para ver cuáles te sirven.`}
            </p>
            <ul className="planning-list cover-places-scroll" tabIndex={0} aria-label="Lista de paradas">
              {places.map(({ id, name, area, covers }, index) => {
                const chosen = selected.includes(id)
                const dimmed = hasGoals && !isRelevant(covers)
                return (
                  <li key={id}>
                    <button
                      className={dimmed ? 'planning-row cover-place dimmed' : 'planning-row cover-place'}
                      type="button"
                      aria-pressed={chosen}
                      onClick={() => togglePlace(id)}
                    >
                      <span className="cover-place-number" aria-hidden="true">{index + 1}</span>
                      <span>
                        <small>{area}</small>
                        <strong>{name}</strong>
                        <small>
                          {covers.map((goal, i) => (
                            <span key={goal}>
                              {i > 0 && ' · '}
                              <span className={goals.includes(goal) ? 'cover-tag-goal' : undefined}>{labels.get(goal)}</span>
                            </span>
                          ))}
                        </small>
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
            <SolverResult title="Fuerza bruta (propio)" measurement={measurements.own} problemSize={problemSize} candidates={candidates} />
            <SolverResult title="Greedy · TutorialsPoint" measurement={measurements.community} problemSize={problemSize} candidates={candidates} />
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
