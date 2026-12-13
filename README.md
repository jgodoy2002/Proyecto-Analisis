# Misión EPCOT

Planea un día en EPCOT en tres misiones. Elige tu recorrido, prepara la mochila y decide dónde parar. En cada misión puedes comparar las soluciones de dos algoritmos.

## Cómo correr el proyecto

Necesitas Node.js 24 y pnpm 11. Desde la carpeta donde está `package.json`, ejecuta

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Abre el enlace que aparece en la terminal, normalmente `http://localhost:5173`.

## Cómo jugar

Elige una misión en el menú principal.

- **Recorre las atracciones (TSP).** Elige una atracción y toca el sendero que quieras seguir. Visita las demás y regresa a la entrada. Pulsa **Comparar ambos** para ver si puedes acortar tu ruta.
- **Prepara tu mochila (Mochila 0/1).** Fija el peso máximo en kilos. Usa los artículos iniciales o agrega los tuyos con su peso y utilidad. Pulsa **Comparar ambos** para ver qué combinación suma más puntos sin pasarse del límite.
- **Vive más con menos paradas (Set Cover).** Marca las experiencias que te interesan y elige lugares en el mapa hasta cubrirlas todas. Pulsa **Ambos** y compara cuántas paradas usaste con las que propone cada algoritmo.
