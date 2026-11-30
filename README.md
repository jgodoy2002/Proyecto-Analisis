# El problema del viajante

¿En qué orden podemos visitar cuatro atracciones de Magic Kingdom y volver a Cinderella Castle por el camino más corto? En esta primera versión, el módulo prueba todos los recorridos posibles.

## Cómo probarlo

En la carpeta `Proyecto-Analisis`, instala las dependencias la primera vez y arranca Vite.

```powershell
pnpm install --frozen-lockfile
pnpm dev
```

Abre la dirección que muestra Vite y pulsa **Calcular ruta**. Con las paradas precargadas, la longitud debe ser de 4 unidades.

```text
Cinderella Castle → Space Mountain → Astro Orbiter → Jungle Cruise → Cinderella Castle
```

Puedes comprobar la suma a mano. Las coordenadas de prueba forman un cuadrado de lado 1 y la ruta pasa por los cuatro lados. Las posiciones son inventadas. Los nombres de las atracciones vienen del catálogo del parque. [Catálogo de Walt Disney World](https://disneyworld.disney.go.com/attractions/)

Para probar otras paradas, escribe una por línea con el formato `ID, x, y`. La primera fila fija el origen. El formulario admite de 3 a 10 paradas, con IDs distintos y coordenadas finitas.

## Cómo elige la ruta

[La fuerza bruta](src/algorithms/tsp/bruteForce.ts) cambia el orden de las paradas que quedan después del origen. Suma las distancias en línea recta, calculadas con `Math.hypot`, a medida que añade paradas. Al final suma el regreso al origen y compara la longitud con la menor que ha encontrado. En caso de empate, conserva la primera ruta que probó.

Con cuatro paradas hay seis órdenes que probar porque el castillo queda fijo. Con diez hay 362.880. Añadir una undécima parada subiría la cuenta a 3.628.800 rutas. De ahí sale el límite de diez en el formulario.

## Qué hay en `src/shared`

[`src/shared`](src/shared) reúne piezas que los demas módulos del proyecto podrian usar. Las reglas del recorrido, como volver al origen y aceptar hasta diez paradas, viven en el módulo del viajante.

- [`contracts.ts`](src/shared/contracts.ts) define `Solver`, un tipo para funciones que reciben una entrada y devuelven un resultado. En el viajante, la entrada es la lista de paradas y el resultado contiene el circuito y su longitud. También define `Measurement`, que guarda el tiempo junto con el resultado o el mensaje de error.
- [`statistics.ts`](src/shared/statistics.ts) mide una operación con `performance.now()`. Al pulsar **Calcular ruta**, [`TspLab.tsx`](src/algorithms/tsp/TspLab.tsx) lo usa para medir cuánto tardan la lectura de las filas y la búsqueda del recorrido. Si los datos son inválidos, la función devuelve el mensaje para mostrarlo en pantalla.
- [`Panel.tsx`](src/shared/Panel.tsx) crea una sección con título. El formulario lo usa para agrupar las paradas y para mostrar el resultado en una sección aparte.
- [`theme.css`](src/shared/theme.css) fija la tipografía, los colores y el ancho de lectura de la app. [`main.tsx`](src/main.tsx) lo carga al iniciar.

Para verificar el proyecto, ejecuta `pnpm test`, `pnpm lint` y `pnpm build`.
