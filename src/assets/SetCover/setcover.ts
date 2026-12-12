export type Conjuntos = Record<string, Set<number>>;

export function setCover(universo:number[], conjuntos:Conjuntos) : string[] | null{
    const falta = new Set(universo);
    const seleccionado: string[] = [];
    const disponibles = new Set(Object.keys(conjuntos));
    while (falta.size > 0){
        let mejor: string | null = null;
        let mejorCuenta = 0;
        for (const nombre of disponibles){
            let cuenta = 0;
            for (const x of conjuntos[nombre]){
                if(falta.has(x)) 
                    cuenta++;
            }
            if(cuenta>mejorCuenta){
                mejorCuenta = cuenta;
                mejor = nombre;
            }
        }
        if (mejor === null) return null;
        seleccionado.push(mejor);
        disponibles.delete(mejor);
        for(const x of conjuntos[mejor])
            falta.delete(x);
    }
    return seleccionado;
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