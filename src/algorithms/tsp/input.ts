import type { City } from './types.ts'

export function parseCities(input: string): City[] {
  const lines = input.split(/\r?\n/).filter((line) => line.trim() !== '')
  return lines.map((line, index) => {
    const fields = line.split(',').map((field) => field.trim())
    if (fields.length !== 3 || fields.some((field) => field === '')) {
      throw new Error(`La parada ${index + 1} debe tener el formato ID, x, y.`)
    }
    const [id, x, y] = fields
    return { id, x: Number(x), y: Number(y) }
  })
}
