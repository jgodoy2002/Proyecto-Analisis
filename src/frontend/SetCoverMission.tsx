import { useState } from 'react'
import { setCoverFuerzaBruta, type Conjuntos } from '../SetCover/setcover'
import './set-cover-mission.css'

const experiences = [
  { id: 1, name: 'Ver una exhibición', label: 'Exhibición', mark: 'EX' },
  { id: 2, name: 'Disfrutar de un jardín', label: 'Jardín', mark: 'JR' },
  { id: 3, name: 'Explorar un pabellón', label: 'Pabellón', mark: 'PB' },
  { id: 4, name: 'Subir a una atracción', label: 'Atracción', mark: 'AT' },
  { id: 5, name: 'Descubrir otra cultura', label: 'Cultura', mark: 'CL' },
  { id: 6, name: 'Conocer vida marina', label: 'Vida marina', mark: 'VM' },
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

export default function SetCoverMission({ mapImage, onBack }: { mapImage: string; onBack: () => void }) {
  const [goals, setGoals] = useState<number[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const [optimum, setOptimum] = useState<string[] | null>()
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

  return (
    <main className="epcot-screen">
      <section className="epcot-cover" aria-labelledby="cover-title">
        <button autoFocus className="epcot-back" type="button" onClick={onBack}>
          <span aria-hidden="true">←</span> Regresar al menú
        </button>
        <header className="cover-heading">
          <span className="cover-kicker">Set Cover · Fuerza bruta</span>
          <h1 id="cover-title">Vive más experiencias con menos paradas</h1>
          <p>Encuentra el menor número de lugares de EPCOT que cubran tu lista de experiencias.</p>
        </header>

        <section className="cover-panel cover-instructions" aria-labelledby="cover-how-to">
          <h2 id="cover-how-to">Cómo jugar</h2>
          <ol>
            <li>Elige al menos una experiencia.</li>
            <li>Añade lugares desde las tarjetas o tocando el mapa.</li>
            <li>Compara tus paradas con el mínimo que calcula el algoritmo.</li>
          </ol>
        </section>

        <section className="cover-panel" aria-labelledby="cover-goals-title">
          <h2 id="cover-goals-title">¿Qué quieres vivir en EPCOT?</h2>
          <div className="cover-goals">
            {experiences.map(({ id, name, mark }) => {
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
                  <span className="cover-goal-mark" aria-hidden="true">{mark}</span>
                  <strong>{name}</strong>
                  <small>{chosen ? (isCovered ? '✓ Cubierta' : '○ Falta cubrir') : 'Toca para incluir'}</small>
                </button>
              )
            })}
          </div>
          {goals.length === 0 && <p>Elige al menos una experiencia antes de calcular.</p>}
        </section>

        <div className="cover-workspace">
          <section className="cover-panel" aria-labelledby="cover-map-title">
            <h2 id="cover-map-title">Mapa de EPCOT</h2>
            <div className="cover-map">
              <img src={mapImage} alt="Mapa de EPCOT con las paradas seleccionables" />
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
            <p className="cover-map-help">Los números del mapa corresponden a las tarjetas de lugares.</p>
          </section>

          <section className="cover-panel cover-totals" aria-labelledby="cover-status-title">
            <h2 id="cover-status-title">Estado de cobertura</h2>
            <div aria-live="polite">
              <dl className="cover-stats">
                <div><dt>Experiencias elegidas</dt><dd>{goals.length}</dd></div>
                <div><dt>Cubiertas</dt><dd>{goals.length - missing.length}/{goals.length}</dd></div>
                <div><dt>Paradas elegidas</dt><dd>{selected.length}</dd></div>
              </dl>
              {goals.length === 0 ? <p>Aún no elegiste experiencias.</p> : (
                <ul className="cover-status-list">
                  {goals.map((id) => (
                    <li className={covered.has(id) ? 'covered' : ''} key={id}>
                      {labels.get(id)} · {covered.has(id) ? 'Cubierta' : 'Pendiente'}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>

        <section className="cover-places" aria-labelledby="cover-places-title">
          <h2 id="cover-places-title">Paradas disponibles</h2>
          <div className="cover-place-grid">
            {places.map(({ id, name, area, covers }, index) => {
              const chosen = selected.includes(id)

              return (
                <button className="cover-place" key={id} type="button" aria-pressed={chosen} onClick={() => togglePlace(id)}>
                  <span className="cover-place-top">
                    <span className="cover-place-number">{index + 1}</span>
                    <span className="cover-kicker">{area}</span>
                  </span>
                  <strong>{name}</strong>
                  <span className="cover-tags">{covers.map((goal) => <span key={goal}>{labels.get(goal)}</span>)}</span>
                  <span className="cover-place-action">{chosen ? '✓ Parada elegida · Quitar' : '+ Elegir esta parada'}</span>
                </button>
              )
            })}
          </div>
        </section>

        <div className="cover-actions">
          <button
            className="epcot-back cover-calculate"
            type="button"
            disabled={goals.length === 0}
            onClick={() => setOptimum(setCoverFuerzaBruta(goals, sets))}
          >
            Encontrar el mínimo de paradas
          </button>
          <button className="epcot-back cover-reset" type="button" onClick={reset}>Reiniciar</button>
        </div>

        {optimum !== undefined && (
          <section className="cover-panel" aria-label="Resultado de Set Cover">
            <div className={won ? 'cover-result covered' : 'cover-result'} role="status">
              {optimum ? (
                <>
                  <h2>{won ? '¡Encontraste el mínimo de paradas!' : missing.length ? 'Tu selección todavía no cubre toda la lista' : 'Puedes cubrir tu lista con menos paradas'}</h2>
                  <p>Elegiste {selected.length} {selected.length === 1 ? 'parada' : 'paradas'}. El mínimo exacto es {optimum.length}.</p>
                  {missing.length > 0 && <p>Aún faltan: {missing.map((id) => labels.get(id)).join(', ')}.</p>}
                </>
              ) : (
                <>
                  <h2>Las paradas disponibles no cubren toda tu lista</h2>
                  <p>Faltan opciones para: {unavailable.map((id) => labels.get(id)).join(', ')}.</p>
                </>
              )}
            </div>
            {optimum && (
              <>
                <h3>Una cobertura mínima</h3>
                <ul className="cover-tags">{optimum.map((id) => <li key={id}>{placeNames.get(id)}</li>)}</ul>
              </>
            )}
          </section>
        )}
      </section>
    </main>
  )
}
