import { useRef, useState } from 'react'
import { knapsack, type Item, type KnapsackResult } from '../assets/Knapsack/knapsack'
import './planning-missions.css'
import './knapsack-mission.css'

const capacityKg = 2
const capacityHundredths = capacityKg * 100

const items: (Item & { mark: string })[] = [
  { id: 1, name: 'Botella de agua', weightKg: 0.5, value: 90, mark: 'H₂O' },
  { id: 2, name: 'Cargador portátil', weightKg: 0.3, value: 100, mark: 'PWR' },
  { id: 3, name: 'Cámara', weightKg: 1.2, value: 75, mark: 'CAM' },
  { id: 4, name: 'Protector solar', weightKg: 0.2, value: 95, mark: 'SPF' },
  { id: 5, name: 'Audífonos', weightKg: 0.2, value: 60, mark: 'AUX' },
  { id: 6, name: 'Suéter', weightKg: 0.8, value: 70, mark: 'FRÍO' },
  { id: 7, name: 'Snacks', weightKg: 0.4, value: 80, mark: 'SNK' },
  { id: 8, name: 'Gorra', weightKg: 0.15, value: 65, mark: 'SOL' },
]

const kilograms = new Intl.NumberFormat('es', {
  style: 'unit',
  unit: 'kilogram',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export default function KnapsackMission({ onBack }: { onBack: () => void }) {
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [result, setResult] = useState<KnapsackResult | null>(null)
  const resultHeading = useRef<HTMLHeadingElement>(null)

  const selectedItems = items.filter((item) => selectedIds.includes(item.id))
  const totalWeight = selectedItems.reduce((sum, item) => sum + Math.round(item.weightKg * 100), 0)
  const totalUtility = selectedItems.reduce((sum, item) => sum + item.value, 0)
  const remaining = capacityHundredths - totalWeight
  const isOptimal = result?.totalUtility === totalUtility

  function toggleItem(id: number) {
    setSelectedIds((current) => current.includes(id)
      ? current.filter((selectedId) => selectedId !== id)
      : [...current, id])
    setResult(null)
  }

  function reset() {
    setSelectedIds([])
    setResult(null)
  }

  function compare() {
    setResult(knapsack(items, capacityKg))
    requestAnimationFrame(() => resultHeading.current?.focus())
  }

  return (
    <main className="epcot-screen">
      <section className="epcot-planning epcot-knapsack" aria-labelledby="knapsack-title">
        <button autoFocus className="planning-back" type="button" onClick={onBack}>
          <span aria-hidden="true">←</span> Regresar al menú
        </button>

        <header className="planning-heading">
          <span className="planning-kicker">Mochila 0/1 · Programación dinámica</span>
          <h1 id="knapsack-title">Prepara tu mochila</h1>
          <p>Elige los artículos más útiles para EPCOT con un límite de 2 kg.</p>
        </header>

        <details className="planning-help">
          <summary>Cómo jugar</summary>
          <ol>
            <li>Revisa el peso y la utilidad de cada artículo.</li>
            <li>Añade o quita artículos. Puedes llevar una unidad de cada uno.</li>
            <li>Compara tu mochila con la mejor combinación posible.</li>
          </ol>
        </details>

        <div className="planning-layout knapsack-layout">
          <section className="knapsack-dashboard" aria-labelledby="knapsack-dashboard-title">
            <h2 id="knapsack-dashboard-title">Tu mochila</h2>
            <div className="knapsack-live" aria-live="polite">
              <dl className="planning-metrics knapsack-stats">
                <div><dt>Peso total</dt><dd>{kilograms.format(totalWeight / 100)}</dd></div>
                <div><dt>Espacio libre</dt><dd>{kilograms.format(remaining / 100)}</dd></div>
                <div><dt>Utilidad</dt><dd>{totalUtility} pts</dd></div>
              </dl>
              <progress className="knapsack-capacity" aria-label="Capacidad utilizada" max={capacityHundredths} value={totalWeight} />
            </div>
            <p>{selectedIds.length === 0 ? 'Añade un artículo para empezar.' : `${selectedIds.length} ${selectedIds.length === 1 ? 'artículo' : 'artículos'} en la mochila.`}</p>
          </section>

          <section className="knapsack-options" aria-labelledby="knapsack-items-title">
            <h2 id="knapsack-items-title">Artículos disponibles</h2>
            <ul className="planning-list">
              {items.map((item) => {
                const chosen = selectedIds.includes(item.id)
                const doesNotFit = !chosen && Math.round(item.weightKg * 100) > remaining

                return (
                  <li key={item.id}>
                    <button
                      className="planning-row knapsack-item"
                      type="button"
                      aria-pressed={chosen}
                      disabled={doesNotFit}
                      onClick={() => toggleItem(item.id)}
                    >
                      <span className="knapsack-mark" aria-hidden="true">{item.mark}</span>
                      <span>
                        <strong>{item.name}</strong>
                        <small>{chosen ? 'En la mochila · Quitar' : doesNotFit ? 'No cabe en el espacio restante' : 'Añadir a la mochila'}</small>
                      </span>
                      <span className="knapsack-values">
                        <span>{kilograms.format(item.weightKg)}</span>
                        <strong>{item.value} pts</strong>
                      </span>
                      <span className="planning-indicator" aria-hidden="true">{chosen ? '✓' : doesNotFit ? '—' : '+'}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>

          <div className="knapsack-comparison">
            <div className="planning-actions">
              <button className="epcot-back planning-primary knapsack-compare" type="button" onClick={compare}>Encontrar la mejor mochila</button>
              {(selectedIds.length > 0 || result) && <button className="epcot-back" type="button" onClick={reset}>Reiniciar</button>}
            </div>
            {result && (
              <section className={isOptimal ? 'planning-result optimal' : 'planning-result'} aria-labelledby="knapsack-result-title">
                <h2 id="knapsack-result-title" tabIndex={-1} ref={resultHeading}>
                  {isOptimal ? 'Encontraste la mejor mochila' : 'Puedes llevar más utilidad'}
                </h2>
                <p role="status">
                  {isOptimal ? 'Tu selección alcanza el máximo.' : `La mejor combinación suma ${result.totalUtility - totalUtility} puntos más.`}
                </p>
                <dl className="planning-metrics">
                  <div><dt>Tu utilidad</dt><dd>{totalUtility} pts</dd></div>
                  <div><dt>Óptimo</dt><dd>{result.totalUtility} pts</dd></div>
                </dl>
                <details open>
                  <summary>Artículos de la mochila óptima</summary>
                  <p>{result.selectedItems.length} artículos · {kilograms.format(result.totalWeightKg)} · {kilograms.format(result.remainingCapacityKg)} libres</p>
                  <ul className="planning-result-list">
                    {result.selectedItems.map((item) => <li key={item.id}>{item.name}</li>)}
                  </ul>
                </details>
              </section>
            )}
          </div>
        </div>
      </section>
    </main>
  )
}
