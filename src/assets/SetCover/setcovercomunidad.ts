import type { Conjuntos } from "../../SetCover/setcover";

//Set Cover Greedy de https://www.tutorialspoint.com/data_structures_algorithms/dsa_set_cover_problem.htm

export function setCoverComunidad(universo: number[], conjuntos: Conjuntos): string[] | null{
    const pendientes = new Set(universo);
    const elegidos: string[] = [];
    while(pendientes.size > 0){
        let maxInterseccion = 0;
        let seleccionado: string | null = null;
        for (const [nombre, conjunto] of Object.entries(conjuntos)){
            let interseccion = 0;
            for (const x of conjunto){
                if(pendientes.has(x)) 
                    interseccion++;
            }
            if (interseccion > maxInterseccion){
                maxInterseccion = interseccion;
                seleccionado = nombre;
            }
        }

        if(seleccionado === null) 
            return null;

        for(const x of conjuntos[seleccionado]) 
            pendientes.delete(x);
        elegidos.push(seleccionado);
    }
    return elegidos;
    
}