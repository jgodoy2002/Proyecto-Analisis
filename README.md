# Laboratorio de decisiones · Misión EPCOT

Aplicación educativa de análisis de algoritmos ambientada en EPCOT. Desde el menú puedes resolver tres misiones, ejecutar la implementación del equipo y la de la comunidad con la misma entrada y comparar sus resultados y tiempos de cálculo.

| Misión | Qué resuelve | Qué puedes comparar |
| --- | --- | --- |
| TSP | Busca el circuito más corto que sale de la entrada, visita las atracciones elegidas y regresa al inicio. | Dos variantes de Branch & Bound, duración del circuito, tiempo de cálculo y contadores de búsqueda. Puedes simular cada ruta en el mapa. |
| Mochila 0/1 | Elige artículos que maximicen la utilidad sin superar el peso permitido. | Dos implementaciones de programación dinámica, utilidad, peso y tiempo de cálculo. |
| Set Cover | Selecciona paradas que cubran las experiencias elegidas. | Dos implementaciones greedy, cobertura, cantidad de paradas y tiempo de cálculo. El método greedy puede usar más paradas que el mínimo. |

La aplicación usa React, TypeScript y Vite. Los cálculos se ejecutan en el navegador.

La aplicación descrita aquí está en la rama [`rama/frontend`](https://github.com/jgodoy2002/Proyecto-Analisis/tree/rama/frontend). Los pasos, las pruebas manuales y la estructura de archivos corresponden a esa rama.

## Cómo correr el proyecto

```sh
git fetch origin
git switch rama/frontend
```

Usa Node.js 24 y pnpm 11. Desde la raíz del repositorio, donde está `package.json`, ejecuta:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Abre la URL que Vite muestra en la terminal. Normalmente es `http://localhost:5173`.

## Cómo probar las misiones

1. **TSP — Recorre EPCOT.** Selecciona una atracción y confirma un sendero. Pulsa **Comparar ambos** y luego **Simular recorrido** en cada resultado. Comprueba que la ruta sale de la Entrada principal, visita la atracción y regresa al inicio. Repite con varias atracciones y con las once. Los dos algoritmos deben coincidir en el costo, aunque pueden recorrer las paradas en distinto orden.
2. **Mochila — Prepara tu mochila.** Con los artículos iniciales, fija la capacidad en `2` kg y pulsa **Comparar ambos**. Cada resultado debe mostrar `195` puntos con el cargador portátil y el protector solar. Cambia la capacidad o quita un artículo y comprueba que los resultados anteriores se limpian.
3. **Set Cover — Vive más con menos paradas.** Elige una o varias experiencias, marca paradas en el mapa o en la lista y revisa cuáles quedan cubiertas. Ejecuta ambos algoritmos desde **Compara los algoritmos**. Abre las paradas elegidas de cada resultado y comprueba que, en conjunto, cubran todas las experiencias seleccionadas.

## Verificaciones desde la terminal

```sh
pnpm lint
pnpm build
pnpm test
```

`pnpm lint` revisa el código. `pnpm build` comprueba los tipos y genera la compilación de producción en `dist/`. Puedes abrir esa compilación con `pnpm preview`.

En esta rama, `pnpm test` ejecuta el buscador de pruebas de Node.js y actualmente encuentra cero pruebas. Usa los pasos de la sección anterior para verificar cada misión.

## Estructura del proyecto

- `src/frontend/`: menú, pantallas, estilos y lógica del mapa.
- `src/assets/`: implementaciones de TSP, Mochila y Set Cover.
- `src/shared/`: contratos, medición de tiempo y componentes compartidos.
- `public/`: mapa de EPCOT y recursos públicos.
