import type { Item, KnapsackResult } from "./knapsack";

export function knapsackComunidad(
  items: Item[],
  capacityKg: number,
): KnapsackResult {
  // ========================================
  // 1. VALIDACIONES
  // ========================================

  if (
    !Number.isFinite(capacityKg) ||
    capacityKg < 0 ||
    Math.abs(capacityKg * 100 - Math.round(capacityKg * 100)) > 1e-8
  ) {
    throw new Error(
      "La capacidad debe ser válida y tener máximo dos decimales.",
    );
  }

  // Convertir capacidad a centésimas de kilogramo
  const capacity = Math.round(capacityKg * 100);

  if (!Number.isSafeInteger(capacity)) {
    throw new Error("La capacidad ingresada es demasiado grande.");
  }

  // Convertir pesos a centésimas de kilogramo
  const weights = items.map((item) => Math.round(item.weightKg * 100));

  // Validar artículos
  items.forEach((item, index) => {
    if (
      !Number.isFinite(item.weightKg) ||
      item.weightKg <= 0 ||
      Math.abs(item.weightKg * 100 - weights[index]) > 1e-8
    ) {
      throw new Error(
        `Peso inválido para el artículo: ${item.name}. Debe tener máximo dos decimales.`,
      );
    }

    if (!Number.isInteger(item.value) || item.value < 1 || item.value > 100) {
      throw new Error(
        `Utilidad inválida para el artículo: ${item.name}. Debe estar entre 1 y 100.`,
      );
    }

    if (!Number.isSafeInteger(weights[index])) {
      throw new Error(`El peso del artículo ${item.name} es demasiado grande.`);
    }
  });

  // ========================================
  // 2. INICIALIZAR PROGRAMACIÓN DINÁMICA
  // ========================================

  const n = items.length;

  /*
   * dp[c] almacena la utilidad máxima
   * que se puede obtener con capacidad c.
   *
   * Se utiliza un arreglo unidimensional
   * para optimizar el espacio.
   */

  const dp: number[] = new Array(capacity + 1).fill(0);

  /*
   * Matriz adicional para registrar las decisiones.
   * Permite reconstruir los artículos seleccionados
   * sin modificar el arreglo DP principal.
   */

  const decisions: boolean[][] = Array.from({ length: n }, () =>
    new Array<boolean>(capacity + 1).fill(false),
  );

  // ========================================
  // 3. ALGORITMO KNAPSACK 0/1
  // ========================================

  /*
   * Se recorren todos los artículos.
   *
   * Para cada artículo se evalúan las capacidades
   * desde la capacidad máxima hasta su propio peso.
   *
   * El recorrido descendente evita seleccionar
   * un mismo artículo más de una vez.
   */

  for (let i = 0; i < n; i++) {
    const weight = weights[i];
    const value = items[i].value;

    // Recorrer capacidades de mayor a menor
    for (let j = capacity; j >= weight; j--) {
      // Utilidad al incluir el artículo actual
      const pick = dp[j - weight] + value;

      // Utilidad al no incluir el artículo
      const notPick = dp[j];

      // Elegir la alternativa de mayor utilidad
      if (pick > notPick) {
        dp[j] = pick;

        // Registrar que se seleccionó este artículo
        decisions[i][j] = true;
      }
    }
  }

  // ========================================
  // 4. RECONSTRUIR ARTÍCULOS SELECCIONADOS
  // ========================================

  const selectedItems: Item[] = [];

  let remainingCapacity = capacity;

  /*
   * Se recorren las decisiones en orden inverso
   * para identificar los artículos seleccionados.
   */

  for (let i = n - 1; i >= 0; i--) {
    if (decisions[i][remainingCapacity]) {
      selectedItems.push(items[i]);

      // Restar el peso del artículo seleccionado
      remainingCapacity -= weights[i];
    }
  }

  // Restaurar el orden original
  selectedItems.reverse();

  // ========================================
  // 5. CALCULAR RESULTADOS
  // ========================================

  const totalWeightKg = selectedItems.reduce(
    (sum, item) => sum + item.weightKg,
    0,
  );

  const totalUtility = selectedItems.reduce((sum, item) => sum + item.value, 0);

  // ========================================
  // 6. DEVOLVER RESULTADO
  // ========================================

  return {
    selectedItems,

    totalWeightKg: Number(totalWeightKg.toFixed(2)),

    totalUtility,

    capacityKg,

    remainingCapacityKg: Number((capacityKg - totalWeightKg).toFixed(2)),
  };
}
