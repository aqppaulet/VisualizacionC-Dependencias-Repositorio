#include <stdlib.h>

int main(void) {
    int *p = malloc(sizeof *p); // @ alloc p
    if (!p) return 2;
    *p = 6;                     // @ int *p | p
    int *q = p;                 // @ ptr q | p
    *q = 12;                    // @ int *q | q
    int resultado = *p + 1;     // @ int resultado | p *p
    free(p);                    // @ free p
    return resultado != 13;
}
