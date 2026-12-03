//Algoritmo Knapsack usando programacion dinamica
function knapsack(W: number, val: number[], wt: number[]) {
  // Validaciones de el valor de el objeto y el peso del objeto
  if (!Number.isSafeInteger(W) || W < 0) {
    throw new Error("La capacidad debe ser un entero no negativo.");
  }

  if (val.length !== wt.length) {
    throw new Error("Los arreglos deben tener la misma longitud.");
  }

  for (let i = 0; i < wt.length; i++) {
    if (!Number.isSafeInteger(wt[i]) || wt[i] <= 0) {
      throw new Error("Los pesos deben ser enteros positivos.");
    }

    if (!Number.isFinite(val[i]) || val[i] < 0) {
      throw new Error("Los valores deben ser no negativos.");
    }
  }

  const n = wt.length;

  const dp: number[][] = Array.from({ length: n + 1 }, () =>
    Array(W + 1).fill(0),
  );

  // Construir tabla de programacion dinamica
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= W; j++) {
      // Casos base
      if (i === 0 || j === 0) {
        dp[i][j] = 0;
      } else {
        let pick = 0;

        // Incluir el elemento SOLAMENTE si cabe
        if (wt[i - 1] <= j) {
          pick = val[i - 1] + dp[i - 1][j - wt[i - 1]];
        }

        // No incluir el elemento, en caso de que no se pueda incluir o si no es óptimo incluirlo
        const notPick = dp[i - 1][j];

        // Elegir el mayor valor de los objetos
        dp[i][j] = Math.max(pick, notPick);
      }
    }
  }

  // Reconstruir los elementos seleccionados
  const selectedItems: number[] = [];

  let remainingCapacity = W; // Para saber cuánto espacio queda en la mochila después de seleccionar los elementos

  for (let i = n; i > 0; i--) {
    // Si el valor cambio, el elemento fue seleccionado
    if (dp[i][remainingCapacity] > dp[i - 1][remainingCapacity]) {
      selectedItems.push(i - 1);

      remainingCapacity -= wt[i - 1];
    }
  }

  // Restaurar orden original
  selectedItems.reverse();

  // Calcular peso total
  const totalWeight = selectedItems.reduce((sum, index) => sum + wt[index], 0);

  // Calcular valor total
  const totalValue = selectedItems.reduce((sum, index) => sum + val[index], 0);

  // Retornar resultados de la mochila
  return {
    maxValue: dp[n][W],
    selectedItems,
    totalWeight,
    totalValue,
    remainingCapacity: W - totalWeight,
    dp,
  };
}

export default knapsack;
