export type Conjuntos = Record<string, Set<number>>;

export function setCover(universo: number[], conjuntos: Conjuntos): string[] | null {
    const nombres = Object.keys(conjuntos);
    const pendientes = new Set(universo);
    const contenidoEn = new Map<number, string[]>();
    const cuenta: Record<string, number> = {};
    for (const n of nombres) {
        cuenta[n] = 0;
        for (const x of conjuntos[n]) {
            if (!pendientes.has(x)) continue;
            cuenta[n]++;
            if (!contenidoEn.has(x)) contenidoEn.set(x, []);
            contenidoEn.get(x)!.push(n);
        }
    }
    const resultado: string[] = [];
    while (pendientes.size > 0) {
        let mejor: string | null = null;
        for (const n of nombres) {
            if (cuenta[n] > 0 && (mejor === null || cuenta[n] > cuenta[mejor])) mejor = n;
        }
        if (mejor === null) return null;
        resultado.push(mejor);
        for (const x of conjuntos[mejor]) {
            if (!pendientes.delete(x)) continue;
            for (const n of contenidoEn.get(x)!) cuenta[n]--;
        }
    }
    return resultado;
}
/*
function* combinaciones(
    arreglo: string[], k: number,
    inicio: number = 0, actual: string[] = []
): Generator<string[]> {
    if (actual.length === k) {
        yield [...actual];
        return;
    }
    for (let i = inicio; i < arreglo.length; i++) {
        actual.push(arreglo[i]);
        yield* combinaciones(arreglo, k, i + 1, actual);
        actual.pop();
    }
}

export function setCoverFuerzaBruta(universo: number[], conjuntos: Conjuntos): string[] | null {
    const nombres = Object.keys(conjuntos);
    for (let k = 1; k <= nombres.length; k++) {
        for (const combo of combinaciones(nombres, k)) {
            const cubierto = new Set(combo.flatMap((n) => [...conjuntos[n]]));
            if (universo.every((x) => cubierto.has(x))) return combo;
        }
    }
    return null;
}
*/