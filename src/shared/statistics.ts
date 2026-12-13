import type { Measurement } from './contracts.ts'

export function measure<Result>(run: () => Result): Measurement<Result> {
  const start = performance.now()
  try {
    const result = run()
    return { status: 'ok', elapsedMs: performance.now() - start, result }
  } catch (error) {
    const elapsedMs = performance.now() - start
    const message = error instanceof Error ? error.message : String(error)
    return { status: 'error', elapsedMs, message }
  }
}

export function measureGame<Result>(run: () => Result) {
  const first = measure(run)
  if (first.status === 'error') return first
  if (first.elapsedMs >= 12) return { ...first, calls: 1 }

  // Una llamada corta puede empezar y terminar en el mismo pulso del reloj.
  const samples: number[] = []
  let calls = 0
  try {
    for (let round = 0; round < 5; round++) {
      const start = performance.now()
      let count = 0
      let elapsed = 0
      do {
        const batch = Math.max(1, count)
        for (let i = 0; i < batch; i++) run()
        count += batch
        elapsed = performance.now() - start
      } while (elapsed < 1 && count < 16384)
      samples.push(elapsed / count)
      calls += count
      if (samples.length >= 3 && elapsed > 8) break
    }
  } catch (error) {
    return { status: 'error' as const, elapsedMs: 0, message: String(error) }
  }
  samples.sort((a, b) => a - b)
  const middle = Math.floor(samples.length / 2)
  const elapsedMs = (samples[middle] + samples[Math.floor((samples.length - 1) / 2)]) / 2
  return { ...first, elapsedMs, calls }
}

const milliseconds = new Intl.NumberFormat('es', { maximumSignificantDigits: 4 })

export function formatTime(ms: number) {
  return ms > 0 ? milliseconds.format(ms) + ' ms' : 'Bajo la resolución del reloj'
}
