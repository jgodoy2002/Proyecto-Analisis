import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { solveBranchAndBound } from '../assets/tsp/branchAndBound'
import { findWalkingPaths, mapHeight, mapNodes, mapWidth, stops, streets, walkingRoutes, type WalkingPath } from './epcot-walking-map'
import './tsp-mission.css'

type Leg = { to: number; path: WalkingPath }
type Options = { target: number; legIndex: number; paths: WalkingPath[]; page: number }
type Overlap = { indices: number[]; x: number; y: number }
const pageSize = 3
const minutes = new Intl.NumberFormat('es', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const time = (cost: number) => `${minutes.format(cost / 100)} min`
const edgePoints = streets.map(({ points }) => points.map((point) => point.join(',')).join(' '))

function solveCircuit(visited: number[]) {
  const matrix = visited.map((from) => visited.map((to) => walkingRoutes[from][to].cost))
  const solution = solveBranchAndBound(matrix)
  const order = [...solution.bestTour, 0].map((index) => visited[index])
  const paths = order.slice(0, -1).map((from, index) => walkingRoutes[from][order[index + 1]])
  return { order, paths, cost: solution.bestCost, expanded: solution.nodesExpanded, pruned: solution.nodesPruned }
}

type Circuit = ReturnType<typeof solveCircuit>

function simulateSegments(circuit: Circuit) {
  let elapsed = 0
  return circuit.paths.flatMap((path, leg) => path.edges.flatMap((edge, index) => {
    const street = streets[edge]
    const points = street.from === path.nodes[index] ? street.points : [...street.points].reverse()
    const pieces = points.slice(1).map((to, i) => {
      const from = points[i]
      return { from, to, length: Math.hypot(to[0] - from[0], to[1] - from[1]) }
    })
    const length = pieces.reduce((sum, piece) => sum + piece.length, 0)
    let intervalStart = elapsed
    elapsed += street.cost
    return pieces.map(({ from, to, length: pieceLength }, i) => {
      const end = i === pieces.length - 1 ? elapsed : intervalStart + street.cost * pieceLength / length
      const part = { from, to, start: intervalStart, end, leg }
      intervalStart = end
      return part
    })
  }))
}

function pathDescription(path: WalkingPath) {
  const via = path.nodes.slice(1, -1).map((node) => mapNodes.get(node)!.name)
  if (via.length === 0) return 'Por el sendero directo'
  return `Vía ${via.length <= 4 ? via.join(' → ') : [...via.slice(0, 2), '…', ...via.slice(-2)].join(' → ')}`
}

export default function TspMission({ mapImage, onBack }: { mapImage: string; onBack: () => void }) {
  const [legs, setLegs] = useState<Leg[]>([])
  const [options, setOptions] = useState<Options | null>(null)
  const [overlap, setOverlap] = useState<Overlap | null>(null)
  const [sort, setSort] = useState(false)
  const [comparison, setComparison] = useState<Circuit | null>(null)
  const [simulation, setSimulation] = useState<{ circuit: Circuit; segments: ReturnType<typeof simulateSegments> } | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [playing, setPlaying] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)

  const visited = [0, ...legs.filter(({ to }) => to !== 0).map(({ to }) => to)]
  const closed = legs.at(-1)?.to === 0
  const current = closed ? 0 : visited.at(-1)!
  const total = legs.reduce((sum, { path }) => sum + path.cost, 0)
  const available = stops.flatMap((stop, index) => visited.includes(index) ? [] : [{ ...stop, index, cost: walkingRoutes[current][index].cost }])
  if (sort) available.sort((a, b) => a.cost - b.cost)

  const visible = options?.paths
    .slice(options.page * pageSize, (options.page + 1) * pageSize)
    .map((path, index) => ({ path, index: options.page * pageSize + index })) ?? []
  const chosenPath = options && legs[options.legIndex]?.path
  const pending = Boolean(options && !chosenPath)
  const running = playing && simulation !== null && elapsed < simulation.circuit.cost
  const segment = simulation?.segments.find(({ end }) => elapsed <= end) ?? simulation?.segments.at(-1)
  const instruction = pending && options
    ? `Toca un camino para llegar a ${stops[options.target].name}.`
    : closed ? 'Circuito cerrado. Compara tu ruta o reproduce el óptimo.'
      : available.length === 0 ? 'Ya visitaste las 11 atracciones. Elige el camino de regreso.'
        : `Estás en ${stops[current].name}. Elige tu próxima atracción.`

  useEffect(() => {
    if (!running || !simulation) return
    const timer = window.setInterval(() => {
      setElapsed((value) => Math.min(value + 55, simulation.circuit.cost))
    }, 40)
    return () => window.clearInterval(timer)
  }, [running, simulation])

  function stopSimulation() {
    setSimulation(null)
    setPlaying(false)
    setElapsed(0)
  }

  function openPaths(target: number) {
    setOptions({
      target,
      legIndex: legs.length,
      paths: findWalkingPaths(stops[current].id, stops[target].id),
      page: 0,
    })
    setOverlap(null)
  }

  function choosePath(index: number) {
    if (!options) return
    const leg = { to: options.target, path: options.paths[index] }
    setLegs((previous) => [...previous.slice(0, options.legIndex), leg])
    setOverlap(null)
    stopSimulation()
    setComparison(leg.to === 0 ? comparison ?? solveCircuit(visited) : null)
  }

  function undo() {
    if (!pending) {
      setLegs((previous) => previous.slice(0, -1))
      setComparison(null)
      stopSimulation()
    }
    setOptions(null)
    setOverlap(null)
  }

  function reset() {
    setLegs([])
    setOptions(null)
    setOverlap(null)
    setComparison(null)
    stopSimulation()
  }

  function startSimulation() {
    const circuit = comparison ?? solveCircuit(visited)
    setSimulation({ circuit, segments: simulateSegments(circuit) })
    setElapsed(0)
    setPlaying(true)
  }

  function selectStreet(event: MouseEvent<SVGPolylineElement>, indices: number[]) {
    if (indices.length === 1) {
      choosePath(indices[0])
      return
    }
    const area = event.currentTarget.closest('.tsp-map-area')!.getBoundingClientRect()
    const half = Math.min(145, area.width / 2)
    setOverlap({
      indices,
      x: Math.max(half, Math.min(area.width - half, event.clientX - area.left)),
      y: Math.max(0, Math.min(area.height - 170, event.clientY - area.top)),
    })
  }

  function drawMap(expanded = false) {
    const hitStreets = new Map<number, number[]>()
    for (const { path, index } of visible) {
      for (const edge of path.edges) hitStreets.set(edge, [...(hitStreets.get(edge) ?? []), index])
    }
    const best = simulation?.circuit ?? comparison
    const fraction = segment ? Math.max(0, Math.min(1, (elapsed - segment.start) / (segment.end - segment.start))) : 0

    return (
      <div className={expanded ? 'tsp-map-area expanded' : 'tsp-map-area'}>
        <svg viewBox={`0 0 ${mapWidth} ${mapHeight}`} aria-label="Mapa interactivo de EPCOT">
          <image href={mapImage} width={mapWidth} height={mapHeight} preserveAspectRatio="none" />
          {streets.map(({ id }) => <polyline className="tsp-street" key={id} points={edgePoints[id]} />)}
          {best?.paths.flatMap(({ edges }) => edges).map((edge, index) => (
            <polyline className="tsp-line tsp-optimal" key={`best-${index}`} points={edgePoints[edge]} />
          ))}
          {legs.flatMap(({ path }) => path.edges).map((edge, index) => (
            <polyline className="tsp-line tsp-player" key={`player-${index}`} points={edgePoints[edge]} />
          ))}
          {visible.flatMap(({ path, index }) => path.edges.map((edge) => (
            <polyline className={path === chosenPath ? 'tsp-line tsp-chosen' : 'tsp-line tsp-alternative'} key={`option-${index}-${edge}`} points={edgePoints[edge]} />
          )))}
          {segment && simulation?.circuit.paths[segment.leg].edges.map((edge) => (
            <polyline className="tsp-line tsp-active" key={`active-${edge}`} points={edgePoints[edge]} />
          ))}
          {[...hitStreets].map(([edge, indices]) => (
            <polyline className="tsp-hit" key={edge} points={edgePoints[edge]} onClick={(event) => selectStreet(event, indices)} />
          ))}
          {stops.map(({ id, name, x, y }, index) => {
            const rank = visited.indexOf(index)
            const canChoose = !closed && (index === 0 ? legs.length > 0 : rank < 0)
            return (
              <g key={id} className={rank >= 0 ? 'tsp-pin visited' : 'tsp-pin'} transform={`translate(${x} ${y})`}
                role={canChoose ? 'button' : undefined} tabIndex={canChoose ? 0 : undefined} aria-label={name}
                onClick={canChoose ? () => openPaths(index) : undefined}
                onKeyDown={canChoose ? (event) => {
                  if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openPaths(index) }
                } : undefined}
              >
                <title>{name}</title>
                <circle r="21" />
                <text textAnchor="middle" dy="8">{index === 0 ? 'E' : rank > 0 ? rank : '+'}</text>
              </g>
            )
          })}
          {visible.map(({ path, index }, row) => {
            const edge = path.edges.find((id) => hitStreets.get(id)?.length === 1) ?? path.edges[Math.floor(path.edges.length / 2)]
            const points = streets[edge].points
            const middle = Math.floor(points.length / 2)
            const x = Math.max(83, Math.min(mapWidth - 83, (points[middle - 1][0] + points[middle][0]) / 2))
            const y = Math.max(22, Math.min(mapHeight - 22, (points[middle - 1][1] + points[middle][1]) / 2 + (row - 1) * 44))
            return (
              <g className="tsp-path-label" key={index} role="button" tabIndex={0} aria-pressed={path === chosenPath}
                aria-label={`Camino ${index + 1}: ${time(path.cost)}. ${pathDescription(path)}`}
                transform={`translate(${x} ${y})`} onClick={() => choosePath(index)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); choosePath(index) }
                }}
              >
                <rect x="-80" y="-19" width="160" height="38" rx="9" />
                <text textAnchor="middle" dy="7">{index + 1} · {time(path.cost)}</text>
              </g>
            )
          })}
          {segment && (
            <circle className="tsp-walker" r="18" aria-hidden="true"
              cx={segment.from[0] + (segment.to[0] - segment.from[0]) * fraction}
              cy={segment.from[1] + (segment.to[1] - segment.from[1]) * fraction} />
          )}
        </svg>
        {overlap && (
          <div className="tsp-overlap" style={{ left: overlap.x, top: overlap.y }} aria-label="Caminos que comparten este tramo">
            <strong>Este tramo es compartido</strong>
            {overlap.indices.map((index) => (
              <button key={index} type="button" onClick={() => choosePath(index)}>
                Camino {index + 1} · {time(options!.paths[index].cost)}
                <small>{pathDescription(options!.paths[index])}</small>
              </button>
            ))}
            <button type="button" onClick={() => setOverlap(null)}>Cerrar opciones</button>
          </div>
        )}
      </div>
    )
  }

  return (
    <main className="epcot-screen">
      <div className="epcot-tsp">
        <button autoFocus type="button" className="epcot-back" onClick={onBack}>← Regresar al menú</button>
        <header className="tsp-heading">
          <span>Problema del viajante · TSP</span>
          <h1>Recorre EPCOT</h1>
          <p>Visita las 11 atracciones siguiendo los senderos y regresa a la Entrada principal.</p>
        </header>
        <section className="tsp-panel tsp-guide" aria-labelledby="tsp-guide-title">
          <h2 id="tsp-guide-title">Cómo jugar</h2>
          <ol>
            <li>Elige una atracción en el mapa o en la lista.</li>
            <li>Toca la línea del sendero que quieres seguir.</li>
            <li>Vuelve a la entrada y compara tu circuito con el óptimo.</li>
          </ol>
          <p role="status">{instruction}</p>
        </section>
        <div className="tsp-layout">
          <section className="tsp-panel" aria-labelledby="tsp-map-title">
            <div className="tsp-toolbar">
              <h2 id="tsp-map-title">Mapa de EPCOT</h2>
              <button type="button" onClick={() => { setOverlap(null); dialog.current?.showModal() }}>Ampliar mapa</button>
              <button type="button" className="tsp-simulate" disabled={visited.length < 2 || pending} onClick={startSimulation}>Simular ruta óptima</button>
            </div>
            <div className="tsp-legend"><span>Mi ruta</span><span>Opciones</span><span>Ruta óptima</span></div>
            {drawMap()}
            {options && (
              <div className="tsp-options" aria-live="polite">
                <h3>{stops[options.target].name}</h3>
                <p>{chosenPath ? `Camino seleccionado · ${time(chosenPath.cost)} simulados. ${pathDescription(chosenPath)}.` : 'Toca una línea o su etiqueta de minutos para escoger.'}</p>
                <div className="tsp-toolbar">
                  <span>Mostrando {options.page * pageSize + 1}–{options.page * pageSize + visible.length} de {options.paths.length} caminos</span>
                  <button type="button" disabled={options.page === 0} onClick={() => { setOverlap(null); setOptions({ ...options, page: options.page - 1 }) }}>Anteriores</button>
                  <button type="button" disabled={(options.page + 1) * pageSize >= options.paths.length} onClick={() => { setOverlap(null); setOptions({ ...options, page: options.page + 1 }) }}>Más caminos</button>
                  <button type="button" onClick={() => { setOptions(null); setOverlap(null) }}>{chosenPath ? 'Listo' : 'Cancelar'}</button>
                </div>
              </div>
            )}
            {simulation && (
              <section className="tsp-simulation" aria-label="Simulación de la ruta óptima">
                <strong>✓ Óptimo comprobado · {time(simulation.circuit.cost)}</strong>
                <p>{elapsed === simulation.circuit.cost ? 'Simulación terminada: de vuelta en la Entrada principal.' : `Próxima parada: ${stops[simulation.circuit.order[(segment?.leg ?? 0) + 1]].name}`}</p>
                <progress max={simulation.circuit.cost} value={elapsed} aria-label="Progreso de la simulación" />
                <p>Acumulado: {time(elapsed)} simulados</p>
                <div className="tsp-toolbar">
                  <button type="button" disabled={!running} onClick={() => setPlaying(false)}>Pausar</button>
                  <button type="button" disabled={running || elapsed >= simulation.circuit.cost} onClick={() => setPlaying(true)}>Continuar</button>
                  <button type="button" onClick={() => { setElapsed(0); setPlaying(true) }}>Volver a reproducir</button>
                </div>
                {comparison && <p>Ahorro posible: {time(total - comparison.cost)} simulados.</p>}
              </section>
            )}
          </section>
          <section className="tsp-panel" aria-labelledby="tsp-stops-title">
            <dl className="tsp-stats">
              <div><dt>{closed ? 'Circuito cerrado' : 'Ruta abierta'}</dt><dd>{time(total)}</dd></div>
              <div><dt>Atracciones visitadas</dt><dd>{visited.length - 1} de {stops.length - 1}</dd></div>
            </dl>
            <div className="tsp-toolbar tsp-stop-heading">
              <h2 id="tsp-stops-title">Próxima parada</h2>
              <button type="button" aria-pressed={sort} onClick={() => setSort(!sort)}>{sort ? 'Orden original' : 'Ordenar por costo'}</button>
            </div>
            <p>Minutos simulados por el camino más corto desde {stops[current].name}.</p>
            <div className="tsp-stops">
              {available.map(({ id, name, index, cost }) => (
                <button type="button" key={id} disabled={closed} aria-pressed={options?.target === index} onClick={() => openPaths(index)}>
                  <strong>{name}</strong><span>{time(cost)}</span>
                </button>
              ))}
              {available.length === 0 && <p>Todas las atracciones están en tu ruta.</p>}
            </div>
            <h2 className="tsp-route-heading">Mi ruta</h2>
            {legs.length > 0 ? (
              <ol className="tsp-route-list">
                {legs.map(({ to, path }) => (
                  <li key={to}><span><strong>{to === 0 ? 'Regreso a la Entrada principal' : stops[to].name}</strong><small>{pathDescription(path)}</small></span><b>{time(path.cost)}</b></li>
                ))}
              </ol>
            ) : <p>Elige una atracción y toca un sendero para empezar.</p>}
            <div className="tsp-toolbar tsp-actions">
              <button type="button" className="tsp-primary" disabled={visited.length < 2 || closed || pending} onClick={() => openPaths(0)}>Elegir el regreso</button>
              <button type="button" disabled={legs.length === 0 && !options} onClick={undo}>Deshacer</button>
              <button type="button" onClick={reset}>Reiniciar</button>
            </div>
          </section>
        </div>
        {comparison && (
          <section className="tsp-panel tsp-result" role="status">
            <h2>{total === comparison.cost ? '¡Encontraste un circuito óptimo!' : 'Hay un circuito más corto para tus paradas'}</h2>
            <p>Tu ruta: {time(total)} · Óptimo comprobado: {time(comparison.cost)} · Ahorro posible: {time(total - comparison.cost)}.</p>
            <p>{comparison.order.map((index) => stops[index].name).join(' → ')}</p>
            <p>Branch &amp; Bound: {comparison.expanded} nodos explorados y {comparison.pruned} podados.</p>
          </section>
        )}
        <dialog className="tsp-map-dialog" ref={dialog} aria-label="Mapa ampliado de EPCOT" onClose={() => setOverlap(null)}>
          <form method="dialog"><button type="submit" className="epcot-back">Cerrar mapa</button></form>
          {drawMap(true)}
          {options && <p>Toca una línea o etiqueta para elegir el sendero. Puedes consultar más caminos en el tablero principal.</p>}
        </dialog>
      </div>
    </main>
  )
}
