import { useState } from 'react'
import { knapsack, type Item, type KnapsackResult } from '../assets/Knapsack/knapsack'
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

  return (
    <main className="epcot-screen">
      <section className="epcot-knapsack" aria-labelledby="knapsack-title">
        <button autoFocus className="epcot-back" type="button" onClick={onBack}>
          <span aria-hidden="true">←</span> Regresar al menú
        </button>

        <header className="knapsack-heading">
          <span className="knapsack-kicker">Mochila 0/1 · Programación dinámica</span>
          <h1 id="knapsack-title">Prepara tu visita a EPCOT</h1>
          <p>Consigue la mayor utilidad posible para tu visita con una mochila de 2 kg.</p>
        </header>

        <section className="knapsack-instructions" aria-labelledby="knapsack-how-to">
          <h2 id="knapsack-how-to">Cómo jugar</h2>
          <ol>
            <li>Revisa el peso y la utilidad de cada artículo.</li>
            <li>Añade o quita artículos. Puedes llevar una unidad de cada uno.</li>
            <li>Compara tu mochila con la mejor combinación posible.</li>
          </ol>
        </section>

        <section className="knapsack-dashboard" aria-labelledby="knapsack-dashboard-title">
          <div>
            <span className="knapsack-kicker">Capacidad fija · 2 kg</span>
            <h2 id="knapsack-dashboard-title">Tu mochila para EPCOT</h2>
          </div>
          <dl className="knapsack-stats" aria-live="polite">
            <div><dt>Peso total</dt><dd>{kilograms.format(totalWeight / 100)}</dd></div>
            <div><dt>Espacio restante</dt><dd>{kilograms.format(remaining / 100)}</dd></div>
            <div><dt>Utilidad acumulada</dt><dd>{totalUtility} pts</dd></div>
          </dl>
          <progress className="knapsack-capacity" aria-label="Capacidad utilizada" max={capacityHundredths} value={totalWeight} />
        </section>

        <div className="knapsack-grid">
          {items.map((item) => {
            const chosen = selectedIds.includes(item.id)
            const doesNotFit = !chosen && Math.round(item.weightKg * 100) > remaining

            return (
              <button
                className="knapsack-card"
                key={item.id}
                type="button"
                aria-pressed={chosen}
                disabled={doesNotFit}
                onClick={() => toggleItem(item.id)}
              >
                <span className="knapsack-mark" aria-hidden="true">{item.mark}</span>
                <strong>{item.name}</strong>
                <span className="knapsack-values">
                  <span>{kilograms.format(item.weightKg)}</span>
                  <span>{item.value} pts</span>
                </span>
                <span className="knapsack-selection">
                  {chosen ? '✓ En la mochila · Quitar' : doesNotFit ? 'No cabe en el espacio restante' : '+ Añadir a la mochila'}
                </span>
              </button>
            )
          })}
        </div>

        <div className="knapsack-actions">
          <button className="epcot-back knapsack-compare" type="button" onClick={() => setResult(knapsack(items, capacityKg))}>
            Encontrar la mejor mochila
          </button>
          <button className="epcot-back knapsack-reset" type="button" onClick={reset}>Reiniciar</button>
        </div>

        {result && (
          <section className="knapsack-result" aria-labelledby="knapsack-result-title">
            <div className={isOptimal ? 'knapsack-banner optimal' : 'knapsack-banner'} role="status">
              <h2 id="knapsack-result-title">
                {isOptimal ? '¡Preparaste la mochila de mayor utilidad!' : 'Existe una combinación con más utilidad'}
              </h2>
              <p>
                Tu mochila: {selectedIds.length} artículos, {kilograms.format(totalWeight / 100)} y {totalUtility} puntos.
                {' '}Mejor mochila: {result.selectedItems.length} artículos, {kilograms.format(result.totalWeightKg)} y {result.totalUtility} puntos.
              </p>
            </div>
            <dl className="knapsack-stats">
              <div><dt>Tu utilidad</dt><dd>{totalUtility} pts</dd></div>
              <div><dt>Utilidad óptima</dt><dd>{result.totalUtility} pts</dd></div>
              <div><dt>Espacio libre óptimo</dt><dd>{kilograms.format(result.remainingCapacityKg)}</dd></div>
            </dl>
            <h3>Una mochila óptima</h3>
            <ul className="knapsack-optimal-items">
              {result.selectedItems.map((item) => <li key={item.id}>{item.name}</li>)}
            </ul>
          </section>
        )}
      </section>
    </main>
  )
}
