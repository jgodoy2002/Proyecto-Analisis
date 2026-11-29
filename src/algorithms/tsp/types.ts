export interface City {
  readonly id: string
  readonly x: number
  readonly y: number
}

export interface Tour {
  cycle: string[]
  length: number
}

export const minCities = 3
export const maxBruteForceCities = 10
