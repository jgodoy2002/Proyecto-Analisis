export const mapWidth = 1163
export const mapHeight = 1352

export const stops = [
  { id: 'entrada', name: 'Entrada principal', x: 510, y: 1252 },
  { id: 'spaceship', name: 'Spaceship Earth', x: 510, y: 1198 },
  { id: 'imagination', name: 'Journey into Imagination with Figment', x: 720, y: 904 },
  { id: 'seas', name: 'The Seas with Nemo & Friends', x: 637, y: 1162 },
  { id: 'land', name: 'Living with the Land', x: 792, y: 992 },
  { id: 'soarin', name: 'Soarin’ Around the World', x: 853, y: 1042 },
  { id: 'test-track', name: 'Test Track', x: 325, y: 911 },
  { id: 'mission-space', name: 'Mission: SPACE', x: 242, y: 1014 },
  { id: 'cosmic-rewind', name: 'Guardians of the Galaxy: Cosmic Rewind', x: 366, y: 1086 },
  { id: 'gran-fiesta', name: 'Gran Fiesta Tour Starring The Three Caballeros', x: 290, y: 685 },
  { id: 'frozen', name: 'Frozen Ever After', x: 214, y: 550 },
  { id: 'remy', name: 'Remy’s Ratatouille Adventure', x: 953, y: 161 },
]

const junctions = [
  { id: 'entry-west', name: 'Acceso oeste', x: 452, y: 1230 },
  { id: 'entry-east', name: 'Acceso este', x: 564, y: 1230 },
  { id: 'central-west', name: 'Sendero oeste de Spaceship Earth', x: 426, y: 1120 },
  { id: 'central-east', name: 'Sendero este de Spaceship Earth', x: 600, y: 1118 },
  { id: 'celebration-west', name: 'Cruce oeste de World Celebration', x: 395, y: 1046 },
  { id: 'celebration-east', name: 'Cruce este de World Celebration', x: 670, y: 1062 },
  { id: 'celebration-hub', name: 'Plaza de World Celebration', x: 514, y: 1001 },
  { id: 'guardians-access', name: 'Acceso a Guardians', x: 317, y: 1061 },
  { id: 'mission-access', name: 'Cruce de World Discovery', x: 285, y: 987 },
  { id: 'test-access', name: 'Acceso a Test Track', x: 363, y: 910 },
  { id: 'nature-entry', name: 'Entrada de World Nature', x: 717, y: 965 },
  { id: 'land-access', name: 'Cruce de The Land', x: 751, y: 1000 },
  { id: 'seas-access', name: 'Acceso a The Seas', x: 676, y: 1108 },
  { id: 'showcase-gate', name: 'Entrada de World Showcase', x: 512, y: 834 },
  { id: 'ring-south', name: 'Paseo sur de la laguna', x: 515, y: 716 },
  { id: 'ring-sw-1', name: 'Curva suroeste de la laguna', x: 431, y: 706 },
  { id: 'ring-sw-2', name: 'Paseo hacia México', x: 347, y: 705 },
  { id: 'ring-west-1', name: 'Paseo entre México y Noruega', x: 266, y: 599 },
  { id: 'ring-west-2', name: 'Paseo oeste de World Showcase', x: 214, y: 482 },
  { id: 'ring-west-3', name: 'Curva noroeste de la laguna', x: 169, y: 336 },
  { id: 'ring-nw-1', name: 'Paseo de Alemania', x: 248, y: 251 },
  { id: 'ring-nw-2', name: 'Paseo de Italia', x: 365, y: 216 },
  { id: 'ring-north', name: 'The American Adventure', x: 507, y: 196 },
  { id: 'ring-ne-1', name: 'Paseo de Japón', x: 659, y: 209 },
  { id: 'france-access', name: 'Acceso a Francia', x: 831, y: 304 },
  { id: 'ring-east-1', name: 'Sendero hacia International Gateway', x: 810, y: 377 },
  { id: 'international-gateway', name: 'International Gateway', x: 836, y: 446 },
  { id: 'ring-east-2', name: 'Paseo del Reino Unido', x: 798, y: 536 },
  { id: 'ring-se-1', name: 'Paseo de Canadá', x: 741, y: 635 },
  { id: 'ring-se-2', name: 'Curva sureste de la laguna', x: 652, y: 692 },
]

export const mapNodes = new Map([...stops, ...junctions].map((node) => [node.id, node]))

type Point = readonly [x: number, y: number]

// Costs reproduce the prototype's simulated walking times in hundredths of a minute.
// Intermediate points trace bends in the map artwork without changing the edge costs.
const segmentData: [from: string, to: string, cost: number, bends?: Point[]][] = [
  ['entrada', 'entry-west', 158, [[475, 1254]]],
  ['entrada', 'entry-east', 158, [[547, 1252]]],
  ['entrada', 'spaceship', 200],
  ['entry-west', 'spaceship', 150, [[480, 1210]]],
  ['entry-east', 'spaceship', 150, [[538, 1214]]],
  ['entry-west', 'central-west', 168, [[419, 1195], [421, 1156]]],
  ['entry-east', 'central-east', 168, [[590, 1194], [590, 1151]]],
  ['central-west', 'celebration-west', 180, [[394, 1088]]],
  ['central-east', 'celebration-east', 180, [[617, 1100], [646, 1090]]],
  ['celebration-west', 'celebration-hub', 286, [[447, 1026], [483, 1029]]],
  ['celebration-east', 'celebration-hub', 286, [[621, 1015], [547, 1025]]],
  ['celebration-hub', 'showcase-gate', 292, [[512, 958], [511, 909]]],
  ['showcase-gate', 'ring-south', 148, [[512, 773], [513, 746]]],
  ['celebration-west', 'guardians-access', 165, [[350, 1041]]],
  ['guardians-access', 'cosmic-rewind', 140, [[338, 1077]]],
  ['guardians-access', 'mission-access', 260, [[308, 1019]]],
  ['mission-access', 'mission-space', 187],
  ['mission-access', 'test-access', 209, [[283, 946], [330, 923]]],
  ['test-access', 'test-track', 139],
  ['test-access', 'ring-sw-2', 225, [[364, 848], [362, 789], [342, 746]]],
  ['celebration-east', 'nature-entry', 168, [[691, 1028], [702, 989]]],
  ['nature-entry', 'imagination', 112, [[709, 933]]],
  ['nature-entry', 'land-access', 190, [[736, 979]]],
  ['land-access', 'land', 101],
  ['land-access', 'soarin', 164, [[778, 1020], [820, 1050]]],
  ['nature-entry', 'seas-access', 163, [[729, 1024], [716, 1069], [694, 1091]]],
  ['seas-access', 'seas', 97, [[662, 1134]]],
  ['ring-south', 'ring-sw-1', 204, [[472, 710]]],
  ['ring-sw-1', 'ring-sw-2', 219, [[382, 689]]],
  ['ring-sw-2', 'gran-fiesta', 240, [[314, 669]]],
  ['gran-fiesta', 'ring-west-1', 154, [[273, 652]]],
  ['ring-west-1', 'frozen', 140, [[248, 574]]],
  ['frozen', 'ring-west-2', 180, [[232, 521]]],
  ['ring-west-2', 'ring-west-3', 236, [[212, 425], [180, 386]]],
  ['ring-west-3', 'ring-nw-1', 256, [[201, 296]]],
  ['ring-nw-1', 'ring-nw-2', 286, [[294, 224]]],
  ['ring-nw-2', 'ring-north', 380, [[418, 205], [455, 197]]],
  ['ring-north', 'ring-ne-1', 325, [[565, 197], [614, 204]]],
  ['ring-ne-1', 'france-access', 358, [[714, 224], [769, 258], [801, 290]]],
  ['france-access', 'remy', 208, [[878, 276], [922, 219], [933, 190]]],
  ['france-access', 'ring-east-1', 231, [[816, 341]]],
  ['ring-east-1', 'international-gateway', 172, [[817, 407]]],
  ['international-gateway', 'ring-east-2', 200, [[839, 481], [823, 509]]],
  ['ring-east-2', 'ring-se-1', 241, [[785, 570], [762, 602]]],
  ['ring-se-1', 'ring-se-2', 278, [[718, 664], [689, 680]]],
  ['ring-se-2', 'ring-south', 364, [[598, 708], [554, 721]]],
]

export const streets = segmentData.map(([from, to, cost, bends = []], id) => {
  const first = mapNodes.get(from)!
  const last = mapNodes.get(to)!
  const points: Point[] = [[first.x, first.y], ...bends, [last.x, last.y]]
  return { id, from, to, cost, points }
})

export type WalkingPath = { nodes: string[]; edges: number[]; cost: number }

const adjacent = new Map([...mapNodes.keys()].map((id) => [id, [] as { to: string; edge: number }[]]))
for (const { id, from, to } of streets) {
  adjacent.get(from)!.push({ to, edge: id })
  adjacent.get(to)!.push({ to: from, edge: id })
}

export function findWalkingPaths(from: string, to: string) {
  const paths: WalkingPath[] = []
  const visited = new Set([from])
  const nodes = [from]
  const edges: number[] = []

  // The fixed map has few cycles. Enumerate each simple path, including longer alternatives.
  function visit(current: string, cost: number) {
    if (current === to) {
      paths.push({ nodes: [...nodes], edges: [...edges], cost })
      return
    }
    for (const next of adjacent.get(current) ?? []) {
      if (visited.has(next.to)) continue
      visited.add(next.to)
      nodes.push(next.to)
      edges.push(next.edge)
      visit(next.to, cost + streets[next.edge].cost)
      edges.pop()
      nodes.pop()
      visited.delete(next.to)
    }
  }

  visit(from, 0)
  return paths.sort((a, b) => a.cost - b.cost)
}

function shortestPathsFrom(from: string) {
  const paths = new Map<string, WalkingPath>([[from, { nodes: [from], edges: [], cost: 0 }]])
  const pending = new Set(mapNodes.keys())

  while (pending.size > 0) {
    let current: string | undefined
    let best = Infinity
    for (const id of pending) {
      const distance = paths.get(id)?.cost ?? Infinity
      if (distance < best) {
        current = id
        best = distance
      }
    }
    if (!current) break
    pending.delete(current)
    const path = paths.get(current)!
    for (const next of adjacent.get(current)!) {
      const cost = best + streets[next.edge].cost
      if (cost >= (paths.get(next.to)?.cost ?? Infinity)) continue
      paths.set(next.to, { nodes: [...path.nodes, next.to], edges: [...path.edges, next.edge], cost })
    }
  }

  return stops.map(({ id }) => paths.get(id)!)
}

export const walkingRoutes = stops.map(({ id }) => shortestPathsFrom(id))
