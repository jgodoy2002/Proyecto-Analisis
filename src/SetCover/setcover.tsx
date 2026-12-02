
import { useState } from "react";

import {
  setCoverFuerzaBruta,
  type Conjuntos
} from "../SetCover/setcover";

// Datos del problema
const universo: number[] = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10
];

const conjuntos: Conjuntos = {
  A: new Set([1, 2, 3, 4, 5, 6]),
  B: new Set([5, 6, 7, 8]),
  C: new Set([1, 4, 7, 10]),
  D: new Set([2, 5, 7, 8, 9]),
  E: new Set([3, 6, 9, 10])
};

function SetCover() {

  const [resultado, setResultado] =
    useState<string[] | null | undefined>(undefined);

  const [error, setError] = useState<string | null>(null);

  // Ejecutar Fuerza Bruta
  const ejecutarAlgoritmo = () => {

    try {
      setError(null);

      const solucion = setCoverFuerzaBruta(
        universo,
        conjuntos
      );

      setResultado(solucion);

    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error inesperado"
      );
    }
  };

  return (
    <div>

      <h1>Set Cover Problem</h1>

      <h2>Universo</h2>

      <p>
        {`{ ${universo.join(", ")} }`}
      </p>

      <h2>Conjuntos disponibles</h2>

      {Object.entries(conjuntos).map(([nombre, elementos]) => (
        <p key={nombre}>
          <strong>{nombre}:</strong>{" "}
          {`{ ${[...elementos].join(", ")} }`}
        </p>
      ))}

      <hr />

      <h2>Algoritmo: Fuerza Bruta</h2>

      <button onClick={ejecutarAlgoritmo}>
        Ejecutar algoritmo
      </button>

      {error && (
        <p style={{ color: "red" }}>
          {error}
        </p>
      )}

      <hr />

      <h2>Resultado</h2>

      {resultado === undefined && (
        <p>
          Presiona el botón para ejecutar el algoritmo.
        </p>
      )}

      {resultado === null && (
        <p>
          No existe una combinación que cubra todo el universo.
        </p>
      )}

      {resultado !== undefined && resultado !== null && (
        <div>

          <h3>Solución encontrada</h3>

          <p>
            Conjuntos seleccionados:{" "}
            {resultado.length > 0
              ? resultado.join(", ")
              : "Ninguno"}
          </p>

          <p>
            Cantidad de conjuntos: {resultado.length}
          </p>

        </div>
      )}

    </div>
  );
}

export default SetCover;
