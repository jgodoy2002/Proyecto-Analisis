//Set Cover hecho con fuerza bruta
export type Conjuntos = Record<string,Set<number>>;

function* combinaciones(arreglo:string[], k: number, 
    inicio:number=0, actual: string[] = []
): Generator<string[]>{
    if(actual.at.length === k){
        yield[...actual];
        return;
    }
    for(let i = inicio; i<arreglo.length; i++){
        actual.push(arreglo[i]);
        yield* combinaciones(arreglo,k,i+1,actual);
        actual.pop();
    }
}


export function setCoverFuerzaBruta(universo:number[], conjuntos:Conjuntos): string[]|null{
    const nombres = Object.keys(conjuntos);
    for(let k = 0; k <= nombres.length; k++){
        for(const combo of combinaciones(nombres,k)){
            const cubierto = new Set(
                combo.flatMap((nombre) => [...conjuntos[nombre]]));
            if (universo.every((x) => cubierto.has(x))){
                return combo;
            }
        }
    }
    return null;
}