#include <stdlib.h>

static int *crear_total(void) {   // @ enter crear_total
    int cantidad = 6;              // @ int cantidad
    int *bloque = malloc(sizeof *bloque); // @ alloc bloque
    *bloque = cantidad * 4;        // @ int *bloque | bloque cantidad
    return bloque;                 // @ leave crear_total | bloque
}

int main(void) {
    static int ajuste = 2;         // @ data ajuste
    static int visitas;            // @ bss visitas
    int *total = crear_total();    // @ ptr total
    int resultado = *total + ajuste + visitas; // @ int resultado | total *total ajuste visitas
    free(total);                   // @ free total
    return resultado != 26;
}
