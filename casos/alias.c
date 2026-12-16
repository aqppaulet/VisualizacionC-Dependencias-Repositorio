int main(void) {
    int x = 5;           // @ int x
    int *p = &x;         // @ ptr p
    int *q = p;          // @ ptr q | p
    *q = 10;             // @ int *q | q
    int y = *p + 3;      // @ int y | p *p
    return y != 13;
}
