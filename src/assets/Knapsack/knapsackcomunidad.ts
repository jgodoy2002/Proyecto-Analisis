import type { Item, KnapsackResult } from "./knapsack";

export function knapsackComunidad(
  items: Item[],
  capacityKg: number,
): KnapsackResult {
  // 1. VALIDACIONES

  if (!Number.isSafeInteger(capacityKg) || capacityKg < 0) {
    throw new Error("La capacidad debe ser un número entero de kilogramos.");
  }

  const capacity = capacityKg;

  items.forEach((item) => {
    if (!Number.isSafeInteger(item.weightKg) || item.weightKg <= 0) {
      throw new Error(
        `El peso de ${item.name} debe ser un número entero de kilogramos.`,
      );
    }

    if (!Number.isInteger(item.value) || item.value < 0 || item.value > 100) {
      throw new Error(
        `La utilidad de ${item.name} debe ser un número entero entre 0 y 100.`,
      );
    }
  });

  // 2. INICIALIZAR PROGRAMACIÓN DINÁMICA

  const n = items.length;

  const dp: number[] = new Array(capacity + 1).fill(0);

  const decisions: boolean[][] = Array.from({ length: n }, () =>
    new Array<boolean>(capacity + 1).fill(false),
  );

  // 3. ALGORITMO KNAPSACK 0/1

  for (let i = 0; i < n; i++) {
    const weight = items[i].weightKg;
    const value = items[i].value;

    for (let j = capacity; j >= weight; j--) {
      const pick = dp[j - weight] + value;
      const notPick = dp[j];

      if (pick > notPick) {
        dp[j] = pick;
        decisions[i][j] = true;
      }
    }
  }

  // 4. RECONSTRUIR ARTÍCULOS SELECCIONADOS

  const selectedItems: Item[] = [];
  let remainingCapacity = capacity;

  for (let i = n - 1; i >= 0; i--) {
    if (decisions[i][remainingCapacity]) {
      selectedItems.push(items[i]);
      remainingCapacity -= items[i].weightKg;
    }
  }

  selectedItems.reverse();

  // 5. CALCULAR RESULTADOS

  const totalWeightKg = selectedItems.reduce(
    (sum, item) => sum + item.weightKg,
    0,
  );

  const totalUtility = selectedItems.reduce((sum, item) => sum + item.value, 0);

  // 6. DEVOLVER RESULTADO

  return {
    selectedItems,
    totalWeightKg,
    totalUtility,
    capacityKg,
    remainingCapacityKg: capacity - totalWeightKg,
  };
}
