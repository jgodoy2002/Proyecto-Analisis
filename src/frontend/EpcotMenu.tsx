import { useRef, useState } from 'react'
import KnapsackMission from './KnapsackMission'
import SetCoverMission from './SetCoverMission'
import './epcot-menu.css'

const mapImage = `${import.meta.env.BASE_URL}epcot-map.jpg`

const missions = [
  {
    id: 'tsp',
    label: 'TSP',
    title: 'Recorre las atracciones',
    description: 'Encuentra la ruta más corta entre las atracciones de EPCOT.',
    symbol: '⌁',
  },
  {
    id: 'knapsack',
    label: 'MOCHILA 0/1',
    title: 'Prepara tu mochila',
    description: 'Elige los artículos más útiles dentro de un límite de 2 kg.',
    symbol: '◇',
  },
  {
    id: 'cover',
    label: 'SET COVER',
    title: 'Vive más con menos paradas',
    description: 'Cubre tus experiencias favoritas con la menor cantidad de paradas.',
    symbol: '✦',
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

    return (
      <main className="epcot-screen epcot-empty">
        <button
          autoFocus
          className="epcot-back"
          type="button"
          onClick={returnToMenu}
        >
          <span aria-hidden="true">←</span> Regresar al menú
        </button>
      </main>
    )
  }

  return (
    <main className="epcot-screen">
      <header className="epcot-header">
        <span className="epcot-mark" aria-hidden="true">✦</span>
        <span>Cuaderno de aventuras</span>
      </header>

      <section className="epcot-hero" aria-labelledby="epcot-title">
        <div className="epcot-hero-inner">
          <div className="epcot-intro">
            <h1 id="epcot-title">Misión <em>EPCOT</em></h1>
            <p>Planea tu ruta, prepara tu mochila y elige qué experiencias vivir en el parque.</p>
            <a className="epcot-cta" href="#misiones">
              Ver misiones <span aria-hidden="true">↓</span>
            </a>
          </div>

          <button
            className="epcot-map"
            type="button"
            aria-label="Ampliar mapa de EPCOT"
            onClick={() => mapDialog.current?.showModal()}
          >
            <img src={mapImage} alt="Mapa de EPCOT con sus atracciones y áreas principales" />
            <span>Ampliar mapa <span aria-hidden="true">↗</span></span>
          </button>
        </div>
      </section>

      <section className="epcot-missions" id="misiones" aria-labelledby="epcot-missions-title">
        <h2 id="epcot-missions-title">Elige una misión</h2>
        <div className="epcot-cards">
          {missions.map(({ id, label, title, description, symbol }) => (
            <button
              className={`epcot-card epcot-card-${id}`}
              id={`epcot-mission-${id}`}
              key={id}
              type="button"
              onClick={() => {
                setActiveMission(id)
                window.scrollTo(0, 0)
              }}
            >
              <span className="epcot-card-label">{label}</span>
              <span className="epcot-card-symbol" aria-hidden="true">{symbol}</span>
              <strong>{title}</strong>
              <span className="epcot-card-description">{description}</span>
              <span className="epcot-card-action">Abrir misión <span aria-hidden="true">→</span></span>
            </button>
          ))}
        </div>
      </section>

      <dialog className="epcot-map-dialog" ref={mapDialog} aria-label="Mapa ampliado de EPCOT">
        <form method="dialog">
          <button className="epcot-back" type="submit">Cerrar mapa</button>
        </form>
        <img src={mapImage} alt="Mapa ampliado de las atracciones y áreas de EPCOT" />
      </dialog>
    </main>
  )
}
