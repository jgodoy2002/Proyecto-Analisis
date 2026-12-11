import { useRef, useState } from 'react'
import { setCoverFuerzaBruta, type Conjuntos } from '../assets/SetCover/setcover'
import './planning-missions.css'
import './set-cover-mission.css'
import { setCoverComunidad } from '../assets/SetCover/setcovercomunidad'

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

function toggle<T>(values: T[], value: T) {
  return values.includes(value) ? values.filter((entry) => entry !== value) : [...values, value]
}

export default function SetCoverMission({ mapImage, onBack, communitySolver = setCoverComunidad }: { mapImage: string; onBack: () => void }) {
  const [goals, setGoals] = useState<number[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const [optimum, setOptimum] = useState<string[] | null>()
  const resultHeading = useRef<HTMLHeadingElement>(null)
  const covered = new Set(selected.flatMap((id) => [...sets[id]]))
  const missing = goals.filter((id) => !covered.has(id))
  const unavailable = goals.filter((id) => !available.has(id))
  const won = Boolean(optimum && missing.length === 0 && selected.length === optimum.length)

  function toggleGoal(id: number) {
    setGoals((current) => toggle(current, id))
    setOptimum(undefined)
  }

  function togglePlace(id: string) {
    setSelected((current) => toggle(current, id))
    setOptimum(undefined)
  }

  function reset() {
    setGoals([])
    setSelected([])
    setOptimum(undefined)
  }

  function compare() {
    setOptimum(setCoverFuerzaBruta(goals, sets))
    requestAnimationFrame(() => resultHeading.current?.focus())
  }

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
              <button className="epcot-back planning-primary cover-calculate" type="button" disabled={goals.length === 0} onClick={compare}>
                Encontrar el mínimo de paradas
              </button>
              {(goals.length > 0 || selected.length > 0) && <button className="epcot-back" type="button" onClick={reset}>Reiniciar</button>}
            </div>
            {optimum !== undefined && (
              <div className={won ? 'planning-result optimal' : 'planning-result'}>
                <h3 id="cover-result-title" tabIndex={-1} ref={resultHeading}>
                  {optimum === null ? 'La lista no se puede cubrir'
                    : won ? 'Encontraste el mínimo de paradas'
                      : missing.length ? 'Todavía faltan experiencias' : 'Puedes hacer menos paradas'}
                </h3>
                {optimum ? (
                  <>
                    <p role="status">{missing.length === 0 ? 'Tu ruta cubre todas tus experiencias.' : `Aún faltan: ${missing.map((id) => labels.get(id)).join(', ')}.`}</p>
                    <dl className="planning-metrics">
                      <div><dt>Tus paradas</dt><dd>{selected.length}</dd></div>
                      <div><dt>Mínimo exacto</dt><dd>{optimum.length}</dd></div>
                    </dl>
                    <details open>
                      <summary>Una cobertura mínima</summary>
                      <ul className="planning-result-list">{optimum.map((id) => <li key={id}>{placeNames.get(id)}</li>)}</ul>
                    </details>
                  </>
                ) : <p role="status">Faltan opciones para: {unavailable.map((id) => labels.get(id)).join(', ')}.</p>}
              </div>
            )}
          </section>
        </div>
      </section>
    </main>
  )
}
