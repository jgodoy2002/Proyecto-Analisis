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
