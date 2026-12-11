import { useState } from "react";

import { setCoverFuerzaBruta, type Conjuntos } from "../SetCover/setcover";
import { setCoverComunidad } from "../SetCover/setcovercomunidad";
import "../SetCover.css";

// ---------- Datos del problema ----------

const universo: number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

const conjuntos: Conjuntos = {
  A: new Set([1, 2, 3, 4, 5, 6]),
  B: new Set([5, 6, 7, 8]),
  C: new Set([1, 4, 7, 10]),
  D: new Set([2, 5, 7, 8, 9]),
  E: new Set([3, 6, 9, 10]),
};

// ---------- Tipos y utilidades ----------

type Algoritmo = "fuerzaBruta" | "comunidad";

interface Resultado {
  solucion: string[] | null;
  tiempoMs: number; // promedio por ejecución
  repeticiones: number;
  valida: boolean;
}

const nombres: Record<Algoritmo, string> = {
  fuerzaBruta: "Fuerza bruta",
  comunidad: "Comunidad (greedy)",
};

const algoritmos: Record<
  Algoritmo,
  (u: number[], c: Conjuntos) => string[] | null
> = {
  fuerzaBruta: setCoverFuerzaBruta,
  comunidad: setCoverComunidad,
};

function cubreTodo(solucion: string[] | null): boolean {
  if (!solucion) return false;
  const cubierto = new Set<number>();
  for (const nombre of solucion) {
    for (const x of conjuntos[nombre]) cubierto.add(x);
  }
  return universo.every((x) => cubierto.has(x));
}

function formatearTiempo(ms: number): string {
  return ms < 1 ? `${(ms * 1000).toFixed(1)} µs` : `${ms.toFixed(3)} ms`;
}

function formatearPorcentaje(valor: number): string {
  return `${valor.toFixed(2)} %`;
}

/** Ejecuta el algoritmo `repeticiones` veces y devuelve el tiempo promedio. */
function medir(algoritmo: Algoritmo, repeticiones: number): Resultado {
  const fn = algoritmos[algoritmo];

  let solucion = fn(universo, conjuntos); // calentamiento

  const inicio = performance.now();
  for (let i = 0; i < repeticiones; i++) {
    solucion = fn(universo, conjuntos);
  }
  const tiempoMs = (performance.now() - inicio) / repeticiones;

  return { solucion, tiempoMs, repeticiones, valida: cubreTodo(solucion) };
}

// ---------- Componente ----------

function SetCover() {
  const [resultados, setResultados] = useState<
    Partial<Record<Algoritmo, Resultado>>
  >({});
  const [repeticiones, setRepeticiones] = useState(1000);
  const [error, setError] = useState<string | null>(null);

  const calcular = (cuales: Algoritmo[]) => {
    try {
      setError(null);
      const reps = Math.max(1, Math.floor(repeticiones) || 1);
      const nuevos: Partial<Record<Algoritmo, Resultado>> = {};
      for (const a of cuales) nuevos[a] = medir(a, reps);
      setResultados((previos) => ({ ...previos, ...nuevos }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error inesperado");
    }
  };

  const limpiar = () => {
    setResultados({});
    setError(null);
  };

  const fb = resultados.fuerzaBruta;
  const co = resultados.comunidad;
  const hayResultados = fb !== undefined || co !== undefined;

  // Comparación (solo cuando ya existen los dos resultados)
  let comparacion: {
    pctFb: number;
    pctCo: number;
    veces: number;
    ahorro: number;
    exceso: number | null;
  } | null = null;

  if (fb && co) {
    const total = fb.tiempoMs + co.tiempoMs;
    const tamFb = fb.solucion?.length;
    const tamCo = co.solucion?.length;
    comparacion = {
      pctFb: (fb.tiempoMs / total) * 100,
      pctCo: (co.tiempoMs / total) * 100,
      veces: fb.tiempoMs / co.tiempoMs,
      ahorro: (1 - co.tiempoMs / fb.tiempoMs) * 100,
      exceso:
        tamFb && tamCo !== undefined ? ((tamCo - tamFb) / tamFb) * 100 : null,
    };
  }

  const tarjeta = (algoritmo: Algoritmo, r: Resultado | undefined) => (
    <div className="sc-tarjeta" key={algoritmo}>
      <h3>{nombres[algoritmo]}</h3>
      {r === undefined ? (
        <p className="sc-vacio">Sin ejecutar.</p>
      ) : r.solucion === null ? (
        <p>No existe una combinación que cubra todo el universo.</p>
      ) : (
        <dl>
          <dt>Conjuntos elegidos</dt>
          <dd>{r.solucion.length > 0 ? r.solucion.join(", ") : "Ninguno"}</dd>
          <dt>Cantidad</dt>
          <dd>{r.solucion.length}</dd>
          <dt>Tiempo promedio</dt>
          <dd>
            {formatearTiempo(r.tiempoMs)}{" "}
            <span className="sc-vacio">({r.repeticiones} repeticiones)</span>
          </dd>
          <dt>Cubre todo el universo</dt>
          <dd className={r.valida ? "sc-ok" : "sc-mal"}>
            {r.valida ? "Sí" : "No"}
          </dd>
          {comparacion && (
            <>
              <dt>Parte del tiempo total</dt>
              <dd>
                {formatearPorcentaje(
                  algoritmo === "fuerzaBruta"
                    ? comparacion.pctFb
                    : comparacion.pctCo,
                )}
              </dd>
            </>
          )}
        </dl>
      )}
    </div>
  );

  return (
    <div className="sc">
      <h1>Set Cover Problem</h1>

      <section>
        <h2>Universo</h2>
        <p className="sc-datos">{`{ ${universo.join(", ")} }`}</p>

        <h2>Conjuntos disponibles</h2>
        {Object.entries(conjuntos).map(([nombre, elementos]) => (
          <p key={nombre} className="sc-datos">
            <strong>{nombre}:</strong> {`{ ${[...elementos].join(", ")} }`}
          </p>
        ))}
      </section>

      <section>
        <h2>Calcular</h2>

        <label className="sc-reps">
          Repeticiones por algoritmo
          <input
            type="number"
            min={1}
            value={repeticiones}
            onChange={(e) => setRepeticiones(Number(e.target.value))}
          />
        </label>

        <div className="sc-botones">
          <button onClick={() => calcular(["fuerzaBruta"])}>
            Calcular fuerza bruta
          </button>
          <button onClick={() => calcular(["comunidad"])}>
            Calcular comunidad
          </button>
          <button
            className="sc-primario"
            onClick={() => calcular(["fuerzaBruta", "comunidad"])}
          >
            Calcular ambos
          </button>
          <button
            className="sc-secundario"
            onClick={limpiar}
            disabled={!hayResultados}
          >
            Limpiar
          </button>
        </div>

        {error && <p className="sc-error">{error}</p>}
      </section>

      <section>
        <h2>Resultados</h2>

        {!hayResultados && (
          <p className="sc-vacio">
            Elige un algoritmo para calcular, o ambos para compararlos.
          </p>
        )}

        <div className="sc-tarjetas">
          {tarjeta("fuerzaBruta", fb)}
          {tarjeta("comunidad", co)}
        </div>

        {comparacion && (
          <div className="sc-comparacion">
            <h3>Comparación</h3>

            <div
              className="sc-barra"
              role="img"
              aria-label={`Fuerza bruta ${formatearPorcentaje(comparacion.pctFb)}, comunidad ${formatearPorcentaje(comparacion.pctCo)} del tiempo total`}
            >
              <span
                className="sc-barra-fb"
                style={{ width: `${comparacion.pctFb}%` }}
              >
                {formatearPorcentaje(comparacion.pctFb)}
              </span>
              <span
                className="sc-barra-co"
                style={{ width: `${comparacion.pctCo}%` }}
              >
                {comparacion.pctCo >= 8
                  ? formatearPorcentaje(comparacion.pctCo)
                  : ""}
              </span>
            </div>
            <p className="sc-leyenda">
              <span className="sc-punto sc-barra-fb" /> Fuerza bruta{" "}
              <span className="sc-punto sc-barra-co" /> Comunidad
            </p>

            <ul>
              <li>
                Comunidad es {comparacion.veces.toFixed(1)} veces más rápida
                que fuerza bruta.
              </li>
              <li>
                Comunidad ahorra {formatearPorcentaje(comparacion.ahorro)} del
                tiempo de fuerza bruta.
              </li>
              {comparacion.exceso !== null && (
                <li>
                  {comparacion.exceso === 0
                    ? "Comunidad encontró la solución óptima (misma cantidad de conjuntos)."
                    : `Comunidad usa ${formatearPorcentaje(comparacion.exceso)} más conjuntos que el óptimo.`}
                </li>
              )}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}

export default SetCover;
