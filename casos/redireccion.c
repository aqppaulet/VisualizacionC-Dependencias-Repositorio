int main(void) {
    int a = 4;           // @ int a
    int b = 9;           // @ int b
    int *p = &a;         // @ ptr p
    int *q = p;          // @ ptr q | p
    p = &b;              // @ ptr p
    *q = 7;              // @ int *q | q
    int total = *p + *q; // @ int total | p *p q *q
    return total != 16;
}
