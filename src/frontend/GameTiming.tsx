import { useEffect, useState, type ReactNode } from 'react'
import { formatTime, measureGame } from '../shared/statistics'
import './game-timing.css'

type Props<T> = {
  input: string
  detail: string
  calculate: () => T
  label: string
  format: (value: T) => string
  renderResult?: (value: T) => ReactNode
}

type Entry<T> = { input: string; detail: string; sample: ReturnType<typeof measureGame<T>> }

export default function GameTiming<T>({ input, detail, calculate, label, format, renderResult }: Props<T>) {
  const [history, setHistory] = useState<Entry<T>[]>([])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const sample = measureGame(calculate)
      setHistory(previous => [{ input, detail, sample }, ...previous].slice(0, 12))
    }, 100)
    return () => window.clearTimeout(timer)
  }, [input, detail, calculate])

  const current = history[0]
  const sample = current?.detail === detail && current.input === input ? current.sample : null
  return (
    <section className="game-timing" aria-label="Tiempo de ejecución de tu partida">
      <div className="game-reading" role="status">
        <div><strong>Tu partida</strong><span>{input}</span></div>
        <div><strong>{label}</strong><span>{sample?.status === 'ok' ? format(sample.result) : '—'}</span></div>
        <div><strong>Tiempo de ejecución</strong>
          <span>{!sample ? 'Calculando…' : sample.status === 'ok' ? formatTime(sample.elapsedMs) : sample.message}</span>
        </div>
      </div>
      {sample?.status === 'ok' && renderResult?.(sample.result)}
      <details>
        <summary>Ver mediciones de la partida ({history.length})</summary>
        <p>Tiempo por cálculo en este navegador. Para operaciones breves se toma la mediana de los promedios por lote. Se muestran las últimas 12 entradas, de la más reciente a la más antigua.</p>
        <ol>
          {history.map(({ input, detail, sample }, i) => (
            <li key={i}>
              <div><b>{input}</b><small>{detail}</small></div>
              {sample.status === 'ok' && <div><b>{formatTime(sample.elapsedMs)}</b>
                <small>{sample.calls === 1 ? '1 cálculo' : sample.calls + ' cálculos'}</small></div>}
            </li>
          ))}
        </ol>
      </details>
    </section>
  )
}
