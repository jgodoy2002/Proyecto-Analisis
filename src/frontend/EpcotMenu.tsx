import { useRef, useState } from 'react'
import KnapsackMission from './KnapsackMission'
import SetCoverMission from './SetCoverMission'
import TspMission from './TspMission'
import './epcot-menu.css'

const mapImage = `${import.meta.env.BASE_URL}epcot-map.jpg`

const missions = [
  {
    id: 'tsp',
    label: 'TSP',
    title: 'Recorre las atracciones',
    description: 'Encuentra el circuito más corto por los senderos de EPCOT.',
  },
  {
    id: 'knapsack',
    label: 'MOCHILA 0/1',
    title: 'Prepara tu mochila',
    description: 'Aprovecha un límite de 2 kg para llevar lo más útil.',
  },
  {
    id: 'cover',
    label: 'SET COVER',
    title: 'Vive más con menos paradas',
    description: 'Cubre tus experiencias favoritas con el mínimo de paradas.',
  },
] as const

type MissionId = (typeof missions)[number]['id']

export default function EpcotMenu() {
  const [activeMission, setActiveMission] = useState<MissionId | null>(null)
  const mapDialog = useRef<HTMLDialogElement>(null)

  if (activeMission) {
    const returnToMenu = () => {
      setActiveMission(null)
      requestAnimationFrame(() => document.getElementById(`epcot-mission-${activeMission}`)?.focus())
    }

    if (activeMission === 'knapsack') {
      return <KnapsackMission onBack={returnToMenu} />
    }

    if (activeMission === 'cover') {
      return <SetCoverMission mapImage={mapImage} onBack={returnToMenu} />
    }

    return <TspMission mapImage={mapImage} onBack={returnToMenu} />
  }

  return (
    <main className="epcot-screen epcot-home">
      <header className="epcot-header">
        <span>Cuaderno de aventuras</span>
      </header>

      <div className="epcot-home-layout">
        <section className="epcot-intro" aria-labelledby="epcot-title">
          <h1 id="epcot-title">Misión <em>EPCOT</em></h1>
          <p>Tres retos de optimización para planear tu visita al parque.</p>
        </section>

        <section className="epcot-missions" id="misiones" aria-labelledby="epcot-missions-title">
          <h2 id="epcot-missions-title">Elige una misión</h2>
          <ul className="epcot-mission-list">
            {missions.map(({ id, label, title, description }) => (
              <li key={id}>
                <button
                  className="epcot-mission"
                  id={`epcot-mission-${id}`}
                  type="button"
                  onClick={() => {
                    setActiveMission(id)
                    window.scrollTo(0, 0)
                  }}
                >
                  <span>
                    <span className="epcot-mission-label">{label}</span>
                    <strong>{title}</strong>
                    <span className="epcot-mission-description">{description}</span>
                  </span>
                  <span className="epcot-mission-arrow" aria-hidden="true">→</span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <figure className="epcot-map-figure">
          <figcaption>Mapa del parque</figcaption>
          <button
            className="epcot-map"
            type="button"
            aria-label="Ampliar mapa de EPCOT"
            onClick={() => mapDialog.current?.showModal()}
          >
            <img src={mapImage} width="1163" height="1352" alt="Mapa de EPCOT con sus atracciones y áreas principales" />
            <span>Ampliar mapa <span aria-hidden="true">↗</span></span>
          </button>
        </figure>
      </div>

      <dialog className="epcot-map-dialog" ref={mapDialog} aria-label="Mapa ampliado de EPCOT">
        <form method="dialog">
          <button className="epcot-back" type="submit">Cerrar mapa</button>
        </form>
        <img src={mapImage} alt="Mapa ampliado de las atracciones y áreas de EPCOT" />
      </dialog>
    </main>
  )
}
