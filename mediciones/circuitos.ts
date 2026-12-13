import { stops } from '../src/frontend/epcot-walking-map.ts'

export const circuitos = [1, 3, 6, 9, 11].map(size => {
  const attractions = Array.from({ length: size }, (_, index) =>
    1 + Math.floor(index * (stops.length - 1) / size),
  )
  return { size, visited: [0, ...attractions] }
})
