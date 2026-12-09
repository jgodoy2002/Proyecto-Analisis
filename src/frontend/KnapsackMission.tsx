import { useRef, useState, type FormEvent } from "react";
import {
  knapsack,
  type Item,
  type KnapsackResult,
} from "../assets/Knapsack/knapsack";

import { measure } from "../shared/statistics";
import type { Measurement } from "../shared/contracts";

import "./planning-missions.css";
import "./knapsack-mission.css";

// ========================================
// ARTÍCULOS DE EJEMPLO
// ========================================

const starterItems: Item[] = [
  { id: 1, name: "Botella de agua", weightKg: 0.5, value: 90 },
  { id: 2, name: "Cargador portátil", weightKg: 0.3, value: 100 },
  { id: 3, name: "Cámara", weightKg: 1.2, value: 75 },
  { id: 4, name: "Protector solar", weightKg: 0.2, value: 95 },
  { id: 5, name: "Audífonos", weightKg: 0.2, value: 60 },
  { id: 6, name: "Suéter", weightKg: 0.8, value: 70 },
  { id: 7, name: "Snacks", weightKg: 0.4, value: 80 },
  { id: 8, name: "Gorra", weightKg: 0.15, value: 65 },
];

const kilograms = new Intl.NumberFormat("es-HN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

// ========================================
// TIPOS
// ========================================

export type KnapsackSolver = (
  items: Item[],
  capacityKg: number,
) => KnapsackResult;

type SolverMeasurement = Measurement<KnapsackResult>;

type SolverKey = "own" | "community";

interface Props {
  onBack: () => void;
  communitySolver?: KnapsackSolver;
}

// ========================================
// FUNCIONES AUXILIARES
// ========================================

function formatTime(elapsedMs: number) {
  return `${elapsedMs.toFixed(4)} ms`;
}

// ========================================
// COMPONENTE DE RESULTADOS
// ========================================

function SolverResult({
  title,
  measurement,
  problemSize,
}: {
  title: string;
  measurement: SolverMeasurement | null;
  problemSize: number;
}) {
  return (
    <section
      className="knapsack-solver-card"
      aria-label={`Resultado: ${title}`}
    >
      <div className="knapsack-solver-heading">
        <h3>{title}</h3>
        <span className="knapsack-solver-size">n = {problemSize}</span>
      </div>

      {!measurement && (
        <p className="knapsack-empty-result">
          Ejecuta este algoritmo para ver sus resultados.
        </p>
      )}

      {measurement?.status === "error" && (
        <p className="knapsack-error" role="alert">
          No se pudo ejecutar: {measurement.message}
        </p>
      )}

      {measurement?.status === "ok" && (
        <>
          <dl className="planning-metrics knapsack-result-metrics">
            <div>
              <dt>Tiempo T(n)</dt>
              <dd>{formatTime(measurement.elapsedMs)}</dd>
            </div>

            <div>
              <dt>Utilidad total</dt>
              <dd>{measurement.result.totalUtility} pts</dd>
            </div>

            <div>
              <dt>Peso utilizado</dt>
              <dd>{kilograms.format(measurement.result.totalWeightKg)} kg</dd>
            </div>

            <div>
              <dt>Capacidad libre</dt>
              <dd>
                {kilograms.format(measurement.result.remainingCapacityKg)} kg
              </dd>
            </div>
          </dl>

          <p className="knapsack-fit-status">
            {measurement.result.totalWeightKg <= measurement.result.capacityKg
              ? "La selección respeta la capacidad máxima."
              : "La selección supera la capacidad máxima."}
          </p>

          <details>
            <summary>
              Ver artículos seleccionados (
              {measurement.result.selectedItems.length})
            </summary>

            {measurement.result.selectedItems.length > 0 ? (
              <ul className="planning-result-list">
                {measurement.result.selectedItems.map((item: Item) => (
                  <li key={item.id}>
                    {item.name} · {kilograms.format(item.weightKg)} kg ·{" "}
                    {item.value} pts
                  </li>
                ))}
              </ul>
            ) : (
              <p>No se seleccionaron artículos.</p>
            )}
          </details>
        </>
      )}
    </section>
  );
}

// ========================================
// MISIÓN MOCHILA 0/1
// ========================================

export default function KnapsackMission({ onBack, communitySolver }: Props) {
  // --------------------------------------
  // ESTADOS
  // --------------------------------------

  const [items, setItems] = useState<Item[]>(starterItems);

  const [capacityKg, setCapacityKg] = useState("2");

  const [newName, setNewName] = useState("");
  const [newWeight, setNewWeight] = useState("");
  const [newUtility, setNewUtility] = useState("");

  const [measurements, setMeasurements] = useState<
    Record<SolverKey, SolverMeasurement | null>
  >({
    own: null,
    community: null,
  });

  const [isRunning, setIsRunning] = useState(false);
  const [formError, setFormError] = useState("");
  const [runMessage, setRunMessage] = useState("");

  const runningRef = useRef(false);
  const resultHeading = useRef<HTMLHeadingElement>(null);

  // --------------------------------------
  // VALIDACIÓN DE CAPACIDAD
  // --------------------------------------

  const parsedCapacity = Number(capacityKg);

  const validCapacity =
    capacityKg.trim() !== "" &&
    Number.isFinite(parsedCapacity) &&
    parsedCapacity > 0 &&
    /^\d+(\.\d{1,2})?$/.test(capacityKg);

  const problemSize = items.length;

  // --------------------------------------
  // AGREGAR ARTÍCULO
  // --------------------------------------

  function addItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const weightKg = Number(newWeight);
    const value = Number(newUtility);

    setFormError("");

    if (!newName.trim()) {
      setFormError("Escribe el nombre del artículo.");
      return;
    }

    // Validar peso
    if (
      newWeight.trim() === "" ||
      !Number.isFinite(weightKg) ||
      weightKg <= 0 ||
      !/^\d+(\.\d{1,2})?$/.test(newWeight)
    ) {
      setFormError(
        "El peso debe ser mayor que cero y tener máximo dos decimales. Ejemplo: 0.50 kg.",
      );
      return;
    }

    // Validar utilidad entre 1 y 100
    if (
      newUtility.trim() === "" ||
      !Number.isInteger(value) ||
      value < 1 ||
      value > 100
    ) {
      setFormError("La utilidad debe ser un número entero entre 1 y 100.");
      return;
    }

    // Generar identificador
    const nextId =
      items.reduce((maxId: number, item: Item) => Math.max(maxId, item.id), 0) +
      1;

    const newItem: Item = {
      id: nextId,
      name: newName.trim(),
      weightKg,
      value,
    };

    setItems((current) => [...current, newItem]);

    setNewName("");
    setNewWeight("");
    setNewUtility("");

    setMeasurements({
      own: null,
      community: null,
    });

    setRunMessage(
      "Artículo agregado. Ejecuta nuevamente los algoritmos para comparar la nueva entrada.",
    );
  }

  // --------------------------------------
  // ELIMINAR ARTÍCULO
  // --------------------------------------

  function removeItem(id: number) {
    setItems((current) => current.filter((item: Item) => item.id !== id));

    setMeasurements({
      own: null,
      community: null,
    });

    setRunMessage(
      "La lista cambió. Ejecuta nuevamente los algoritmos para comparar la nueva entrada.",
    );
  }

  // --------------------------------------
  // VACIAR LISTA
  // --------------------------------------

  function resetItems() {
    setItems([]);

    setMeasurements({
      own: null,
      community: null,
    });

    setRunMessage("Lista vacía. Agrega artículos para comenzar.");
  }

  // --------------------------------------
  // EJECUTAR ALGORITMOS
  // --------------------------------------

  async function runSelectedSolver(solver: SolverKey | "both") {
    if (runningRef.current) return;

    setFormError("");

    if (!validCapacity) {
      setFormError(
        "Ingresa una capacidad máxima mayor que cero y con máximo dos decimales.",
      );
      return;
    }

    if (items.length === 0) {
      setFormError(
        "Agrega al menos un artículo antes de ejecutar el algoritmo.",
      );
      return;
    }

    if ((solver === "community" || solver === "both") && !communitySolver) {
      setRunMessage(
        "La implementación de la comunidad todavía no está conectada. El algoritmo propio sí está disponible.",
      );

      if (solver === "community") return;
    }

    runningRef.current = true;
    setIsRunning(true);

    setRunMessage(
      "Calculando con la misma lista de artículos y capacidad máxima...",
    );

    // Permite mostrar el estado de ejecución
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => resolve()),
    );

    const nextMeasurements: Record<SolverKey, SolverMeasurement | null> = {
      own: measurements.own,
      community: measurements.community,
    };

    // Ejecutar algoritmo propio
    if (solver === "own" || solver === "both") {
      nextMeasurements.own = measure(() => knapsack(items, parsedCapacity));
    }

    // Ejecutar algoritmo de la comunidad
    if ((solver === "community" || solver === "both") && communitySolver) {
      nextMeasurements.community = measure(() =>
        communitySolver(items, parsedCapacity),
      );
    }

    setMeasurements(nextMeasurements);

    setRunMessage(
      solver === "both" && !communitySolver
        ? "Resultado propio calculado. Falta conectar la función de la comunidad para completar la comparación."
        : "Ejecución finalizada. Ambos algoritmos recibieron la misma entrada.",
    );

    runningRef.current = false;
    setIsRunning(false);

    requestAnimationFrame(() => resultHeading.current?.focus());
  }

  // --------------------------------------
  // COMPARACIÓN DE RESULTADOS
  // --------------------------------------

  const ownResult =
    measurements.own?.status === "ok" ? measurements.own.result : null;

  const communityResult =
    measurements.community?.status === "ok"
      ? measurements.community.result
      : null;

  const resultsMatch =
    ownResult && communityResult
      ? ownResult.totalUtility === communityResult.totalUtility
      : null;

  const ownTime =
    measurements.own?.status === "ok" ? measurements.own.elapsedMs : null;

  const communityTime =
    measurements.community?.status === "ok"
      ? measurements.community.elapsedMs
      : null;

  let speedVerdict: string | null = null;

  if (ownTime !== null && communityTime !== null) {
    if (Math.abs(ownTime - communityTime) < 0.0001) {
      speedVerdict = "Los tiempos medidos fueron prácticamente iguales.";
    } else if (ownTime < communityTime) {
      const improvement =
        communityTime > 0
          ? ((communityTime - ownTime) / communityTime) * 100
          : 0;

      speedVerdict = `Nuestra implementación fue ${improvement.toFixed(2)}% más rápida en esta ejecución.`;
    } else {
      const improvement =
        ownTime > 0 ? ((ownTime - communityTime) / ownTime) * 100 : 0;

      speedVerdict = `La implementación de la comunidad fue ${improvement.toFixed(2)}% más rápida en esta ejecución.`;
    }
  }

  // ======================================
  // INTERFAZ
  // ======================================

  return (
    <main className="epcot-screen">
      <section
        className="epcot-planning epcot-knapsack"
        aria-labelledby="knapsack-title"
      >
        {/* REGRESAR */}

        <button
          autoFocus
          className="planning-back"
          type="button"
          onClick={onBack}
        >
          <span aria-hidden="true">←</span> Regresar al menú
        </button>

        {/* ENCABEZADO */}

        <header className="planning-heading">
          <span className="planning-kicker">
            Mochila 0/1 · Programación dinámica
          </span>

          <h1 id="knapsack-title">Prepara tu mochila</h1>

          <p>
            Agrega los artículos de tu viaje y define cuánto peso puedes llevar.
          </p>
        </header>

        {/* INSTRUCCIONES */}

        <details className="planning-help">
          <summary>Cómo jugar</summary>

          <ol>
            <li>Define la capacidad máxima de tu mochila en kilogramos.</li>
            <li>Agrega artículos indicando su peso y utilidad.</li>
            <li>La utilidad debe estar entre 1 y 100 puntos.</li>
            <li>
              Ejecuta los algoritmos para comparar utilidad, peso y tiempo de
              cálculo.
            </li>
          </ol>
        </details>

        {/* CONFIGURACIÓN */}

        <div className="knapsack-config-grid">
          {/* CAPACIDAD */}

          <section
            className="knapsack-capacity-panel"
            aria-labelledby="knapsack-capacity-title"
          >
            <div>
              <span className="planning-kicker">01 · Límite de carga</span>

              <h2 id="knapsack-capacity-title">Capacidad máxima</h2>

              <p>Elige el peso máximo permitido para tu mochila.</p>
            </div>

            <label className="knapsack-field knapsack-capacity-field">
              <span>Capacidad (kg)</span>

              <input
                type="number"
                min="0.01"
                step="0.01"
                inputMode="decimal"
                value={capacityKg}
                onChange={(event) => {
                  const nextValue = event.target.value;

                  if (/^\d*\.?\d{0,2}$/.test(nextValue)) {
                    setCapacityKg(nextValue);

                    setMeasurements({
                      own: null,
                      community: null,
                    });
                  }
                }}
                aria-describedby="knapsack-capacity-help"
              />

              <small id="knapsack-capacity-help">
                Debe ser mayor que cero. Máximo dos decimales. Ejemplo: 2.50 kg.
              </small>
            </label>
          </section>

          {/* AGREGAR ARTÍCULOS */}

          <section
            className="knapsack-add-panel"
            aria-labelledby="knapsack-add-title"
          >
            <span className="planning-kicker">02 · Inventario</span>

            <h2 id="knapsack-add-title">Agrega un artículo</h2>

            <form className="knapsack-add-form" onSubmit={addItem}>
              <label className="knapsack-field knapsack-name-field">
                <span>Nombre</span>

                <input
                  value={newName}
                  onChange={(event) => setNewName(event.target.value)}
                  placeholder="Ej. Botella de agua"
                  maxLength={60}
                />
              </label>

              <label className="knapsack-field">
                <span>Peso (kg)</span>

                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  inputMode="decimal"
                  value={newWeight}
                  onChange={(event) => {
                    const nextValue = event.target.value;

                    if (/^\d*\.?\d{0,2}$/.test(nextValue)) {
                      setNewWeight(nextValue);
                    }
                  }}
                  placeholder="0.50"
                />
              </label>

              <label className="knapsack-field">
                <span>Utilidad (1-100)</span>

                <input
                  type="number"
                  min="1"
                  max="100"
                  step="1"
                  inputMode="numeric"
                  value={newUtility}
                  onChange={(event) => setNewUtility(event.target.value)}
                  placeholder="90"
                />
              </label>

              <button
                className="epcot-back planning-primary knapsack-add-button"
                type="submit"
              >
                Agregar artículo <span aria-hidden="true">+</span>
              </button>
            </form>

            {formError && (
              <p className="knapsack-error" role="alert">
                {formError}
              </p>
            )}
          </section>
        </div>

        {/* ESPACIO DE TRABAJO */}

        <div className="planning-layout knapsack-layout knapsack-workspace">
          {/* LISTA DE ARTÍCULOS */}

          <section
            className="knapsack-options"
            aria-labelledby="knapsack-items-title"
          >
            <div className="knapsack-section-heading">
              <div>
                <span className="planning-kicker">
                  03 · Objetos disponibles
                </span>

                <h2 id="knapsack-items-title">Artículos de tu viaje</h2>
              </div>

              <span className="knapsack-count">
                {items.length} {items.length === 1 ? "artículo" : "artículos"}
              </span>
            </div>

            {items.length > 0 ? (
              <ul className="planning-list knapsack-editable-list">
                {items.map((item: Item, index: number) => (
                  <li key={item.id}>
                    <div className="planning-row knapsack-item knapsack-editable-item">
                      <span className="knapsack-mark" aria-hidden="true">
                        {String(index + 1).padStart(2, "0")}
                      </span>

                      <span className="knapsack-item-name">
                        <strong>{item.name}</strong>

                        <small>
                          {kilograms.format(item.weightKg)} kg · {item.value}{" "}
                          puntos de utilidad
                        </small>
                      </span>

                      <button
                        className="knapsack-remove"
                        type="button"
                        onClick={() => removeItem(item.id)}
                        aria-label={`Eliminar ${item.name}`}
                      >
                        Eliminar
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="knapsack-empty-list">
                Todavía no hay artículos. Usa el formulario para agregar el
                primero.
              </p>
            )}

            <div className="knapsack-list-actions">
              <button
                className="epcot-back"
                type="button"
                onClick={resetItems}
                disabled={items.length === 0}
              >
                Vaciar lista
              </button>
            </div>
          </section>

          {/* RESUMEN */}

          <section
            className="knapsack-dashboard"
            aria-labelledby="knapsack-dashboard-title"
          >
            <span className="planning-kicker">Resumen de entrada</span>

            <h2 id="knapsack-dashboard-title">Tu mochila</h2>

            <dl className="planning-metrics knapsack-stats">
              <div>
                <dt>Artículos</dt>
                <dd>{items.length}</dd>
              </div>

              <div>
                <dt>Capacidad</dt>
                <dd>
                  {validCapacity
                    ? `${kilograms.format(parsedCapacity)} kg`
                    : "—"}
                </dd>
              </div>

              <div>
                <dt>Peso disponible total</dt>
                <dd>
                  {kilograms.format(
                    items.reduce(
                      (sum: number, item: Item) => sum + item.weightKg,
                      0,
                    ),
                  )}{" "}
                  kg
                </dd>
              </div>
            </dl>

            <p>
              El algoritmo elegirá la combinación que maximice la utilidad sin
              exceder la capacidad indicada.
            </p>
          </section>

          {/* COMPARACIÓN */}

          <section
            className="knapsack-comparison"
            aria-labelledby="knapsack-comparison-title"
          >
            <div className="knapsack-comparison-heading">
              <div>
                <span className="planning-kicker">04 · Experimentación</span>

                <h2 id="knapsack-comparison-title">Compara los algoritmos</h2>
              </div>

              <span className="knapsack-problem-size">
                Tamaño del problema: n = {problemSize}
              </span>
            </div>

            {/* BOTONES */}

            <div className="planning-actions knapsack-run-actions">
              <button
                className="epcot-back planning-primary"
                type="button"
                onClick={() => runSelectedSolver("own")}
                disabled={isRunning || !validCapacity || items.length === 0}
              >
                Ejecutar nuestro algoritmo
              </button>

              <button
                className="epcot-back"
                type="button"
                onClick={() => runSelectedSolver("community")}
                disabled={
                  isRunning ||
                  !communitySolver ||
                  !validCapacity ||
                  items.length === 0
                }
              >
                Ejecutar comunidad
              </button>

              <button
                className="epcot-back"
                type="button"
                onClick={() => runSelectedSolver("both")}
                disabled={
                  isRunning ||
                  !communitySolver ||
                  !validCapacity ||
                  items.length === 0
                }
              >
                {isRunning ? "Calculando…" : "Comparar ambos"}
              </button>
            </div>

            {!communitySolver && (
              <p className="knapsack-integration-note">
                Pendiente: conectar la función de GeeksforGeeks. El panel de
                comunidad se activará cuando se proporcione esa función.
              </p>
            )}

            {runMessage && (
              <p className="knapsack-run-message" role="status">
                {runMessage}
              </p>
            )}

            {/* RESULTADOS */}

            <div className="knapsack-results-grid" aria-busy={isRunning}>
              <div>
                <h3 className="knapsack-result-label">
                  Nuestra implementación
                </h3>

                <SolverResult
                  title="Programación dinámica propia"
                  measurement={measurements.own}
                  problemSize={problemSize}
                />
              </div>

              <div>
                <h3 className="knapsack-result-label">
                  Implementación de la comunidad
                </h3>

                {communitySolver ? (
                  <SolverResult
                    title="GeeksforGeeks · DP"
                    measurement={measurements.community}
                    problemSize={problemSize}
                  />
                ) : (
                  <section
                    className="knapsack-solver-card knapsack-pending-card"
                    aria-label="Algoritmo de la comunidad pendiente"
                  >
                    <h3>GeeksforGeeks · DP</h3>

                    <span className="knapsack-pending-tag">
                      Pendiente de conexión
                    </span>

                    <p>
                      Se espera una función que reciba la lista de artículos y
                      la capacidad en kg, y devuelva la utilidad máxima y los
                      artículos seleccionados.
                    </p>
                  </section>
                )}
              </div>
            </div>

            {/* VALIDACIÓN Y COMPARACIÓN */}

            {resultsMatch !== null && (
              <section className="knapsack-consistency" aria-live="polite">
                <h3 ref={resultHeading} tabIndex={-1}>
                  Validación de resultados
                </h3>

                <p>
                  {resultsMatch
                    ? "Ambas implementaciones obtuvieron la misma utilidad máxima."
                    : "Las utilidades obtenidas son diferentes. Revisa que ambas implementaciones resuelvan el mismo problema y utilicen las mismas unidades."}
                </p>

                {speedVerdict && (
                  <p className="knapsack-speed-verdict">{speedVerdict}</p>
                )}
              </section>
            )}

            {resultsMatch === null &&
              (measurements.own || measurements.community) && (
                <h3
                  className="knapsack-visually-hidden"
                  ref={resultHeading}
                  tabIndex={-1}
                >
                  Resultados actualizados
                </h3>
              )}
          </section>
        </div>
      </section>
    </main>
  );
}
