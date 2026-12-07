export interface Item {
  id: number;
  name: string;
  weightKg: number;
  value: number; // Utilidad del objeto para Disney
}

export interface KnapsackResult {
  selectedItems: Item[];
  totalWeightKg: number;
  totalUtility: number;
  capacityKg: number;
  remainingCapacityKg: number;
}

export function knapsack(items: Item[], capacityKg: number): KnapsackResult {
  if (!Number.isFinite(capacityKg) || capacityKg < 0) {
    throw new Error("La capacidad debe ser un número válido y no negativo.");
  }

  // Convertir a centesimas de kilogramo
  const capacity = Math.round(capacityKg * 100);

  const weights = items.map((item) => Math.round(item.weightKg * 100));

  // Validar articulos
  items.forEach((item, index) => {
    if (
      !Number.isFinite(item.weightKg) ||
      !Number.isFinite(item.value) ||
      item.weightKg <= 0 ||
      item.value < 0 ||
      weights[index] <= 0
    ) {
      throw new Error(`Artículo inválido: ${item.name}`);
    }
  });

  const n = items.length;

  // dp[c] guarda la utilidad maxima para capacidad c
  const dp = new Array<number>(capacity + 1).fill(0);

  // Guardar las decisiones de cada articulo y capacidad
  const decisions = Array.from({ length: n }, () =>
    new Array<boolean>(capacity + 1).fill(false),
  );

  for (let i = 0; i < n; i++) {
    const weight = weights[i];
    const value = items[i].value;

    // Recorrer de mayor a menor: Knapsack 0/1
    for (let c = capacity; c >= weight; c--) {
      const newValue = dp[c - weight] + value;

      if (newValue > dp[c]) {
        dp[c] = newValue;
        decisions[i][c] = true;
      }
    }
  }

  // Reconstruccion usando las decisiones guardadas
  const selectedItems: Item[] = [];
  let remainingCapacity = capacity;

  for (let i = n - 1; i >= 0; i--) {
    if (decisions[i][remainingCapacity]) {
      selectedItems.push(items[i]);
      remainingCapacity -= weights[i];
    }
  }

  selectedItems.reverse();

  const totalWeightKg = selectedItems.reduce(
    (sum, item) => sum + item.weightKg,
    0,
  );

  const totalUtility = selectedItems.reduce((sum, item) => sum + item.value, 0);

  return {
    selectedItems,
    totalWeightKg,
    totalUtility,
    capacityKg,
    remainingCapacityKg: Number((capacityKg - totalWeightKg).toFixed(2)),
  };
}

// ========================================
// PRUEBA: VIAJE A DISNEY
// ========================================

const itemsDisney: Item[] = [
  { id: 1, name: "Botella de agua", weightKg: 0.5, value: 90 },
  { id: 2, name: "Cargador portátil", weightKg: 0.3, value: 100 },
  { id: 3, name: "Cámara", weightKg: 1.2, value: 75 },
  { id: 4, name: "Protector solar", weightKg: 0.2, value: 95 },
  { id: 5, name: "Audífonos", weightKg: 0.2, value: 60 },
  { id: 6, name: "Suéter", weightKg: 0.8, value: 70 },
  { id: 7, name: "Snacks", weightKg: 0.4, value: 80 },
  { id: 8, name: "Gorra", weightKg: 0.15, value: 65 },
];

const capacityDisney = 2;

const resultado = knapsack(itemsDisney, capacityDisney);

console.log("\n===== KNAPSACK 0/1 - DISNEY =====");

console.log("Capacidad máxima:", resultado.capacityKg, "kg");

console.log("\nArtículos seleccionados:");

resultado.selectedItems.forEach((item) => {
  console.log(`${item.name} | ${item.weightKg} kg | Utilidad: ${item.value}`);
});

console.log("\n===== RESULTADOS =====");

console.log("Artículos disponibles:", itemsDisney.length);
console.log("Artículos seleccionados:", resultado.selectedItems.length);
console.log("Peso total:", resultado.totalWeightKg, "kg");
console.log("Utilidad total:", resultado.totalUtility);
console.log("Capacidad restante:", resultado.remainingCapacityKg, "kg");

console.log("\nArtículos no seleccionados:");

const selectedIds = new Set(resultado.selectedItems.map((item) => item.id));

itemsDisney
  .filter((item) => !selectedIds.has(item.id))
  .forEach((item) => console.log(item.name));
