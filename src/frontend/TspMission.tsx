import GameTiming from './GameTiming'
import { formatTime } from '../shared/statistics'
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { buildCircuitMatrix, circuitOrder, playerRoute, simulateSegments, solveCircuit, solvers, type Circuit, type Leg, type Route, type Solver } from './tsp-circuit'
import { findWalkingPaths, mapHeight, mapNodes, mapWidth, stops, streets, walkingRoutes, type WalkingPath } from './epcot-walking-map'
import './tsp-mission.css'

type Mode = 'player' | 'optimal' | Solver
type Playback = { mode: Mode; circuit: Route }
function preparePlayback({ mode, circuit }: Playback, queue: Playback[] = []) {
  return { mode, circuit, queue, segments: simulateSegments(circuit) }
}
const routeLabels = { player: 'Mi ruta', optimal: 'Ruta óptima', own: solvers.own.label, community: 'Ruta de la comunidad' }
type Options = { target: number; legIndex: number; paths: WalkingPath[]; page: number }
type Overlap = { indices: number[]; x: number; y: number }
const pageSize = 3
const minutes = new Intl.NumberFormat('es', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const time = (cost: number) => `${minutes.format(cost / 100)} min`
const edgePoints = streets.map(({ points }) => points.map((point) => point.join(',')).join(' '))

function pathDescription(path: WalkingPath) {
  const via = path.nodes.slice(1, -1).map((node) => mapNodes.get(node)!.name)
  if (via.length === 0) return 'Por el sendero directo'
  return `Vía ${via.length <= 4 ? via.join(' → ') : [...via.slice(0, 2), '…', ...via.slice(-2)].join(' → ')}`
}

export default function TspMission({ mapImage, onBack }: { mapImage: string; onBack: () => void }) {
  const [legs, setLegs] = useState<Leg[]>([])
  const [options, setOptions] = useState<Options | null>(null)
  const [editingReturn, setEditingReturn] = useState(false)
  const [overlap, setOverlap] = useState<Overlap | null>(null)
  const [sort, setSort] = useState(false)
  const [comparison, setComparison] = useState<Circuit | null>(null)
  const [solverResults, setSolverResults] = useState<Circuit[]>([])
  const [simulation, setSimulation] = useState<ReturnType<typeof preparePlayback> | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [playing, setPlaying] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const mapHeading = useRef<HTMLHeadingElement>(null)
  const resultHeading = useRef<HTMLHeadingElement>(null)

  const visited = useMemo(() => [0, ...legs.filter(({ to }) => to !== 0).map(({ to }) => to)], [legs])
  const matrix = useMemo(() => buildCircuitMatrix(visited), [visited])
  const calculateRoute = useCallback(() => solvers.own.solve(matrix), [matrix])
  const closed = legs.at(-1)?.to === 0
  const current = closed ? 0 : visited.at(-1)!
  const manual = useMemo(() => playerRoute(legs), [legs])
  const total = manual.cost
  const available = stops.flatMap((stop, index) => visited.includes(index) ? [] : [{ ...stop, index, cost: walkingRoutes[current][index].cost }])
  if (sort) available.sort((a, b) => a.cost - b.cost)

  const activeOptions = !simulation && (!closed || editingReturn) ? options : null
  const visible = activeOptions?.paths
    .slice(activeOptions.page * pageSize, (activeOptions.page + 1) * pageSize)
    .map((path, index) => ({ path, index: activeOptions.page * pageSize + index })) ?? []
  const chosenPath = options && legs[options.legIndex]?.path
  const pending = Boolean(options && !chosenPath)
  const canRunSolvers = visited.length > 1 && !pending
  const allVisited = available.length === 0
  const running = playing && simulation !== null && elapsed < simulation.circuit.cost
  const segment = simulation?.segments.find(({ end }) => elapsed < end) ?? simulation?.segments.at(-1)
  const mapTitle = closed && editingReturn ? 'Edita el sendero de regreso'
    : pending ? 'Elige un sendero'
    : closed ? 'Tu circuito en el mapa'
      : allVisited ? 'Vuelve a la entrada' : 'Mapa de EPCOT'
  const mapInstruction = closed && editingReturn ? 'Toca otro sendero para actualizar la comparación.'
    : pending && options ? `Toca la línea o la etiqueta de minutos para llegar a ${stops[options.target].name}.`
    : closed ? 'Compara en el mapa el recorrido que elegiste con el más corto.'
      : allVisited ? 'Selecciona la entrada en el mapa o en tu itinerario.'
        : `Desde ${stops[current].name}, elige un marcador o una atracción de la lista.`

  useEffect(() => {
    if (!playing || !simulation) return
    if (!running) {
      const [next, ...rest] = simulation.queue
      if (!next) return
      const timer = window.setTimeout(() => {
        setSimulation(preparePlayback(next, rest))
        setElapsed(0)
      }, 1000)
      return () => window.clearTimeout(timer)
    }
    const duration = simulation.circuit.cost
    let previous = performance.now()
    let frame = requestAnimationFrame(advance)
    function advance(now: number) {
      const delta = Math.min(80, Math.max(0, now - previous))
      previous = now
      setElapsed(value => Math.min(value + delta * 0.55, duration))
      frame = requestAnimationFrame(advance)
    }
    return () => cancelAnimationFrame(frame)
  }, [running, playing, simulation])

  function stopPlayback() {
    setSimulation(null)
    setPlaying(false)
    setElapsed(0)
  }

  function clearSolverResultsAndPlayback() {
    stopPlayback()
    setSolverResults([])
  }

  function openPaths(target: number, fromItinerary = false) {
    clearSolverResultsAndPlayback()
    setOptions({
      target,
      legIndex: legs.length,
      paths: findWalkingPaths(stops[current].id, stops[target].id),
      page: 0,
    })
    setOverlap(null)
    if (fromItinerary && window.matchMedia('(max-width: 54rem)').matches) {
      requestAnimationFrame(() => {
        mapHeading.current?.focus({ preventScroll: true })
        mapHeading.current?.scrollIntoView({ block: 'start' })
      })
    }
  }

  function choosePath(index: number) {
    if (!options) return
    const leg = { to: options.target, path: options.paths[index] }
    setLegs((previous) => [...previous.slice(0, options.legIndex), leg])
    setOverlap(null)
    clearSolverResultsAndPlayback()
    setComparison(leg.to === 0 ? comparison ?? solveCircuit(visited, 'own', matrix) : null)
    if (leg.to === 0) {
      setEditingReturn(false)
      if (!dialog.current?.open) requestAnimationFrame(() => resultHeading.current?.focus())
    }
  }

  function undo() {
    setEditingReturn(false)
    if (!pending) {
      setLegs((previous) => previous.slice(0, -1))
      setComparison(null)
      clearSolverResultsAndPlayback()
    }
    setOptions(null)
    setOverlap(null)
  }

  function reset() {
    setEditingReturn(false)
    setLegs([])
    setOptions(null)
    setOverlap(null)
    setComparison(null)
    clearSolverResultsAndPlayback()
  }

  function playCircuit(circuit: Route, mode: Mode, queue: Playback[] = []) {
    setSimulation(preparePlayback({ mode, circuit }, queue))
    setElapsed(0)
    setPlaying(true)
    setEditingReturn(false)
    setOverlap(null)
    mapHeading.current?.focus({ preventScroll: true })
    mapHeading.current?.scrollIntoView({ block: 'start' })
  }

  function playSelection(mode: 'player' | 'optimal' | 'community' | 'all') {
    if (mode === 'player') return playCircuit(manual, mode)
    const teamRoute = () => comparison ?? solverResults.find(result => result.solver === 'own') ?? solveCircuit(visited, 'own', matrix)
    if (mode === 'optimal') return playCircuit(teamRoute(), mode)
    const community = solverResults.find(result => result.solver === 'community') ?? solveCircuit(visited, 'community', matrix)
    if (mode === 'all') {
      return playCircuit(manual, 'player', [
        { mode: 'optimal', circuit: teamRoute() },
        { mode: 'community', circuit: community },
      ])
    }
    playCircuit(community, mode)
  }

  function runSolvers(selection: Solver | 'both') {
    const selected: Solver[] = selection === 'both' ? ['own', 'community'] : [selection]
    const results = selected.map((solver) => solveCircuit(visited, solver, matrix))
    clearSolverResultsAndPlayback()
    setSolverResults(results)
    if (selection !== 'both') playCircuit(results[0], selection)
  }

  function renderOptions(inDialog = false) {
    if (!options || !activeOptions) return null
    const multiplePages = options.paths.length > pageSize

    return (
      <div className="tsp-options">
        {inDialog && <h3>Senderos a {stops[options.target].name}</h3>}
        {chosenPath && <p role="status"><strong>Sendero elegido · {time(chosenPath.cost)}</strong> <small>{pathDescription(chosenPath)}.</small></p>}
        <div className="tsp-toolbar tsp-path-controls">
          <span aria-live="polite">
            {multiplePages
              ? `${options.page * pageSize + 1}–${options.page * pageSize + visible.length} de ${options.paths.length} senderos`
              : `${options.paths.length} ${options.paths.length === 1 ? 'sendero disponible' : 'senderos disponibles'}`}
          </span>
          {multiplePages && (
            <>
              <button type="button" disabled={options.page === 0} onClick={() => { setOverlap(null); setOptions({ ...options, page: options.page - 1 }) }}>Anteriores</button>
              <button type="button" disabled={(options.page + 1) * pageSize >= options.paths.length} onClick={() => { setOverlap(null); setOptions({ ...options, page: options.page + 1 }) }}>Más caminos</button>
            </>
          )}
          <button type="button" onClick={() => { setOptions(null); setOverlap(null) }}>{chosenPath ? 'Listo' : 'Cancelar'}</button>
        </div>
      </div>
    )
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
    const best = simulation ? (simulation.mode === 'player' ? null : simulation.circuit) : comparison
    const fraction = segment ? Math.max(0, Math.min(1, (elapsed - segment.start) / (segment.end - segment.start))) : 0

    return (
      <div className={expanded ? 'tsp-map-area expanded' : 'tsp-map-area'}>
        <svg viewBox={`0 0 ${mapWidth} ${mapHeight}`} aria-label="Mapa interactivo de EPCOT">
          <image href={mapImage} width={mapWidth} height={mapHeight} preserveAspectRatio="none" />
          {streets.map(({ id }) => <polyline className="tsp-street" key={id} points={edgePoints[id]} />)}
          {best?.paths.flatMap(({ edges }) => edges).map((edge, index) => (
            <polyline className="tsp-line tsp-optimal" key={`best-${index}`} points={edgePoints[edge]} />
          ))}
          {(!simulation || simulation.mode === 'player') && legs.flatMap(({ path }) => path.edges).map((edge, index) => (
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
            const rank = (simulation?.circuit.order ?? visited).indexOf(index)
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
    <main className="epcot-screen tsp-screen">
      <div className="epcot-tsp">
        <button autoFocus type="button" className="tsp-back" onClick={onBack}>← Regresar al menú</button>
        <div className="tsp-intro">
          <header className="tsp-heading">
            <span>Problema del viajante · TSP</span>
            <h1>Recorre EPCOT</h1>
            <p>Elige las atracciones que quieras visitar y vuelve a la entrada.</p>
          </header>
          <dl className="tsp-stats" aria-label="Progreso del circuito">
            <div><dt>Paradas visitadas</dt><dd>{visited.length - 1}<small> / {stops.length - 1}</small></dd></div>
            <div><dt>Tiempo simulado</dt><dd>{time(total)}</dd></div>
          </dl>
        </div>
        <details className="tsp-guide">
          <summary>Cómo jugar</summary>
          <ol>
            <li>Elige una atracción en el mapa o en la lista.</li>
            <li>Toca la línea del sendero que quieres seguir.</li>
            <li>Consulta la ruta óptima de las paradas confirmadas en «Tu partida». Puedes volver a la entrada en cualquier momento.</li>
          </ol>
        </details>
        {visited.length > 1 && (
          <GameTiming
            input={`${visited.length - 1} ${visited.length === 2 ? 'atracción' : 'atracciones'} + entrada`}
            detail={['Entrada', ...legs.map(({ to, path }) => stops[to].name + ' (' + time(path.cost) + ')')].join(' → ')}
            calculate={calculateRoute}
            label="Circuito mínimo · Branch and Bound del equipo"
            format={({ bestCost }) => time(bestCost)}
            renderResult={({ bestTour }) => (
              <p className="tsp-selected-order" aria-live="polite">
                <strong>Ruta óptima para tu selección</strong>
                {circuitOrder(visited, bestTour).map(index => stops[index].name).join(' → ')}
              </p>
            )}
          />
        )}
        <section className="tsp-solvers" aria-labelledby="tsp-solvers-title">
          <h2 id="tsp-solvers-title">Algoritmos TSP</h2>
          <div className="tsp-toolbar">
            <button type="button" className="tsp-primary" disabled={!canRunSolvers}
              onClick={() => runSolvers('own')}>
              Ejecutar algoritmo del equipo
            </button>
            <button type="button" disabled={!canRunSolvers} onClick={() => runSolvers('community')}>Ejecutar comunidad</button>
            <button type="button" disabled={!canRunSolvers} onClick={() => runSolvers('both')}>Comparar ambos</button>
          </div>
          {visited.length < 2 && <p>Agrega una parada para ejecutar los algoritmos.</p>}
          {solverResults.length > 0 && (
            <div className="tsp-solver-results" aria-label="Resultados de los algoritmos">
              {solverResults.map((result) => (
                <article key={result.solver}>
                  <h3>{solvers[result.solver].label}</h3>
                  <dl>
                    <div><dt>Duración del recorrido</dt><dd>{time(result.cost)}</dd></div>
                    <div><dt>Tiempo de cálculo</dt><dd>{formatTime(result.runtime)}</dd></div>
                    <div><dt>Nodos explorados</dt><dd>{result.expanded}</dd></div>
                    <div><dt>Nodos podados</dt><dd>{result.pruned}</dd></div>
                  </dl>
                  <p>{result.order.map(index => stops[index].name).join(' → ')}</p>
                  <div className="tsp-toolbar">
                    <button type="button" onClick={() => playCircuit(result, result.solver)}>Simular recorrido</button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
        <div className="tsp-layout">
          <section className="tsp-workspace" aria-labelledby="tsp-map-title">
            <div className="tsp-map-heading">
              <h2 id="tsp-map-title" tabIndex={-1} ref={mapHeading}>{simulation ? routeLabels[simulation.mode] : mapTitle}</h2>
              <button type="button" className="tsp-text-button" onClick={() => { setOverlap(null); dialog.current?.showModal() }}>Ampliar mapa <span aria-hidden="true">↗</span></button>
            </div>
            {canRunSolvers && (
              <div className="tsp-toolbar tsp-replays" role="group" aria-label="Simular recorrido">
                <strong>Simular</strong>
                {(['player', 'optimal', 'community'] as const).map(mode => (
                  <button key={mode} type="button" aria-pressed={simulation?.mode === mode}
                    onClick={() => playSelection(mode)}>{routeLabels[mode]}</button>
                ))}
                <button type="button" className="tsp-primary" onClick={() => playSelection('all')}>Ver las tres en orden</button>
              </div>
            )}
            <p className="tsp-map-instruction" role="status">
              {simulation ? simulation.circuit.order.map(index => stops[index].name).join(' → ') + ' · ' + time(simulation.circuit.cost) : mapInstruction}
            </p>
            {!closed && <a className="tsp-mobile-link" href="#tsp-stops-title">Ir al itinerario ↓</a>}
            {(legs.length > 0 || activeOptions || simulation) && (
              <div className="tsp-legend">
                {legs.length > 0 && (!simulation || simulation.mode === 'player') && <span className="tsp-legend-player">Mi ruta</span>}
                {activeOptions && <span className="tsp-legend-options">Opciones</span>}
                {(simulation ? simulation.mode !== 'player' : comparison) && <span className="tsp-legend-optimal">{simulation ? routeLabels[simulation.mode] : 'Ruta óptima'}</span>}
              </div>
            )}
            {renderOptions()}
            {drawMap()}
            {simulation && (
              <section className="tsp-simulation" aria-label={routeLabels[simulation.mode]}>
                <h3>Simulación · {routeLabels[simulation.mode]}</h3>
                <p>{elapsed === simulation.circuit.cost
                  ? `Fin del recorrido en ${stops[simulation.circuit.order.at(-1)!].name}.`
                  : `Próxima parada: ${stops[simulation.circuit.order[(segment?.leg ?? 0) + 1]].name}`}</p>
                <progress max={simulation.circuit.cost} value={elapsed} aria-label="Progreso de la simulación" />
                <p>{time(elapsed)} de {time(simulation.circuit.cost)} simulados</p>
                {simulation.queue.length > 0 && <p>A continuación: {routeLabels[simulation.queue[0].mode]}</p>}
                <div className="tsp-toolbar">
                  <button type="button" disabled={!running} onClick={() => setPlaying(false)}>Pausar</button>
                  <button type="button" disabled={running || elapsed >= simulation.circuit.cost} onClick={() => setPlaying(true)}>Continuar</button>
                  <button type="button" onClick={() => { setElapsed(0); setPlaying(true) }}>Volver a reproducir</button>
                  <button type="button" onClick={stopPlayback}>Salir de la simulación</button>
                </div>
              </section>
            )}
          </section>
          <section className="tsp-itinerary" aria-labelledby="tsp-stops-title">
            {comparison ? (
              <div className="tsp-result">
                <h2 id="tsp-stops-title" ref={resultHeading} tabIndex={-1}>{allVisited ? 'Circuito completo' : 'Circuito cerrado'}</h2>
                <p role="status">{total === comparison.cost
                  ? 'Encontraste una ruta óptima.'
                  : `Podías ahorrar ${time(total - comparison.cost)}.`} {allVisited ? 'Visitaste las 11 atracciones.' : 'El cálculo incluye únicamente las paradas que elegiste.'}</p>
                <dl className="tsp-result-metrics">
                  <div><dt>Mi ruta</dt><dd>{time(total)}</dd></div>
                  <div><dt>Óptimo comprobado</dt><dd>{time(comparison.cost)}</dd></div>
                </dl>
                <div className="tsp-toolbar">
                  <button type="button" className="tsp-primary" onClick={() => playCircuit(comparison, 'own')}>Simular ruta del equipo</button>
                  {options && (
                    <button type="button" aria-pressed={editingReturn} onClick={() => {
                      stopPlayback()
                      setEditingReturn(!editingReturn)
                      setOverlap(null)
                      if (!editingReturn) mapHeading.current?.focus()
                    }}>
                      {editingReturn ? 'Ocultar senderos de regreso' : 'Cambiar sendero de regreso'}
                    </button>
                  )}
                </div>
                <details className="tsp-result-details">
                  <summary>Ver el orden óptimo y el cálculo</summary>
                  <ol>{comparison.order.map((index, rank) => <li key={rank}>{stops[index].name}</li>)}</ol>
                  <p>Branch &amp; Bound exploró {comparison.expanded} nodos y podó {comparison.pruned}.</p>
                </details>
              </div>
            ) : (
              <>
                <div className="tsp-toolbar tsp-stop-heading">
                  <h2 id="tsp-stops-title">{allVisited ? 'Regreso a la entrada' : 'Próxima parada'}</h2>
                  {available.length > 1 && <button type="button" aria-pressed={sort} onClick={() => setSort(!sort)}>{sort ? 'Orden original' : 'Ordenar por costo'}</button>}
                </div>
                {allVisited ? <p>Ya visitaste las 11 atracciones. Elige un sendero para cerrar el circuito.</p> : (
                  <>
                    <p>Tiempo mínimo desde <strong>{stops[current].name}</strong>.</p>
                    <div className="tsp-stops">
                      {available.map(({ id, name, index, cost }) => (
                        <button type="button" key={id} aria-pressed={options?.target === index} onClick={() => openPaths(index, true)}>
                          <strong>{name}</strong><span>{time(cost)}</span>
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {visited.length > 1 && (
                  <div className="tsp-toolbar tsp-next-actions">
                    <button type="button" className={allVisited ? 'tsp-primary' : ''} disabled={pending} onClick={() => openPaths(0, true)}>
                      {allVisited ? 'Elegir el regreso' : 'Regresar con estas paradas'}
                    </button>
                  </div>
                )}
              </>
            )}
            <div className="tsp-toolbar tsp-route-heading">
              <h3>Mi ruta</h3>
              {(legs.length > 0 || options) && <button type="button" onClick={undo}>Deshacer</button>}
              {legs.length > 0 && <button type="button" onClick={reset}>Reiniciar</button>}
            </div>
            {legs.length > 0 ? (
              <ol className="tsp-route-list">
                {legs.map(({ to, path }) => (
                  <li key={to}><span><strong>{to === 0 ? 'Regreso a la Entrada principal' : stops[to].name}</strong><small>{pathDescription(path)}</small></span><b>{time(path.cost)}</b></li>
                ))}
              </ol>
            ) : <p>Tu recorrido aparecerá aquí cuando elijas el primer sendero.</p>}
          </section>
        </div>
        <dialog className="tsp-map-dialog" ref={dialog} aria-label="Mapa ampliado de EPCOT" onClose={() => {
          setOverlap(null)
          if (comparison) resultHeading.current?.focus()
        }}>
          <form method="dialog"><button type="submit" className="epcot-back">Cerrar mapa</button></form>
          {renderOptions(true)}
          {drawMap(true)}
        </dialog>
      </div>
    </main>
  )
}
