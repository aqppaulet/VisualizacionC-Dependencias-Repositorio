const CASOS = {
  "alias": {
    "code": [
      "int main(void) {",
      "    int x = 5;",
      "    int *p = &x;",
      "    int *q = p;",
      "    *q = 10;",
      "    int y = *p + 3;",
      "    return y != 13;",
      "}"
    ],
    "steps": [
      {
        "step": 1,
        "line": 2,
        "reads": [],
        "allocation": null,
        "action": "write",
        "object": "x",
        "value": 5,
        "bytes": 4
      },
      {
        "step": 2,
        "line": 3,
        "reads": [],
        "allocation": null,
        "action": "write",
        "object": "p",
        "value": "&x",
        "bytes": 8
      },
      {
        "step": 3,
        "line": 4,
        "reads": [
          {
            "expr": "p",
            "object": "p",
            "producer": 2
          }
        ],
        "allocation": null,
        "action": "write",
        "object": "q",
        "value": "&x",
        "bytes": 8
      },
      {
        "step": 4,
        "line": 5,
        "reads": [
          {
            "expr": "q",
            "object": "q",
            "producer": 3
          }
        ],
        "allocation": null,
        "action": "write",
        "object": "x",
        "value": 10,
        "bytes": 4
      },
      {
        "step": 5,
        "line": 6,
        "reads": [
          {
            "expr": "p",
            "object": "p",
            "producer": 2
          },
          {
            "expr": "*p",
            "object": "x",
            "producer": 4
          }
        ],
        "allocation": null,
        "action": "write",
        "object": "y",
        "value": 13,
        "bytes": 4
      }
    ]
  },
  "redireccion": {
    "code": [
      "int main(void) {",
      "    int a = 4;",
      "    int b = 9;",
      "    int *p = &a;",
      "    int *q = p;",
      "    p = &b;",
      "    *q = 7;",
      "    int total = *p + *q;",
      "    return total != 16;",
      "}"
    ],
    "steps": [
      {
        "step": 1,
        "line": 2,
        "reads": [],
        "allocation": null,
        "action": "write",
        "object": "a",
        "value": 4,
        "bytes": 4
      },
      {
        "step": 2,
        "line": 3,
        "reads": [],
        "allocation": null,
        "action": "write",
        "object": "b",
        "value": 9,
        "bytes": 4
      },
      {
        "step": 3,
        "line": 4,
        "reads": [],
        "allocation": null,
        "action": "write",
        "object": "p",
        "value": "&a",
        "bytes": 8
      },
      {
        "step": 4,
        "line": 5,
        "reads": [
          {
            "expr": "p",
            "object": "p",
            "producer": 3
          }
        ],
        "allocation": null,
        "action": "write",
        "object": "q",
        "value": "&a",
        "bytes": 8
      },
      {
        "step": 5,
        "line": 6,
        "reads": [],
        "allocation": null,
        "action": "write",
        "object": "p",
        "value": "&b",
        "bytes": 8
      },
      {
        "step": 6,
        "line": 7,
        "reads": [
          {
            "expr": "q",
            "object": "q",
            "producer": 4
          }
        ],
        "allocation": null,
        "action": "write",
        "object": "a",
        "value": 7,
        "bytes": 4
      },
      {
        "step": 7,
        "line": 8,
        "reads": [
          {
            "expr": "p",
            "object": "p",
            "producer": 5
          },
          {
            "expr": "*p",
            "object": "b",
            "producer": 2
          },
          {
            "expr": "q",
            "object": "q",
            "producer": 4
          },
          {
            "expr": "*q",
            "object": "a",
            "producer": 6
          }
        ],
        "allocation": null,
        "action": "write",
        "object": "total",
        "value": 16,
        "bytes": 4
      }
    ]
  },
  "reserva": {
    "code": [
      "#include <stdlib.h>",
      "",
      "int main(void) {",
      "    int *p = malloc(sizeof *p);",
      "    if (!p) return 2;",
      "    *p = 6;",
      "    int *q = p;",
      "    *q = 12;",
      "    int resultado = *p + 1;",
      "    free(p);",
      "    return resultado != 13;",
      "}"
    ],
    "steps": [
      {
        "step": 1,
        "line": 4,
        "reads": [],
        "allocation": {
          "object": "reserva 1",
          "bytes": 4
        },
        "action": "write",
        "object": "p",
        "value": "&reserva 1",
        "bytes": 8
      },
      {
        "step": 2,
        "line": 6,
        "reads": [
          {
            "expr": "p",
            "object": "p",
            "producer": 1
          }
        ],
        "allocation": null,
        "action": "write",
        "object": "reserva 1",
        "value": 6,
        "bytes": 4
      },
      {
        "step": 3,
        "line": 7,
        "reads": [
          {
            "expr": "p",
            "object": "p",
            "producer": 1
          }
        ],
        "allocation": null,
        "action": "write",
        "object": "q",
        "value": "&reserva 1",
        "bytes": 8
      },
      {
        "step": 4,
        "line": 8,
        "reads": [
          {
            "expr": "q",
            "object": "q",
            "producer": 3
          }
        ],
        "allocation": null,
        "action": "write",
        "object": "reserva 1",
        "value": 12,
        "bytes": 4
      },
      {
        "step": 5,
        "line": 9,
        "reads": [
          {
            "expr": "p",
            "object": "p",
            "producer": 1
          },
          {
            "expr": "*p",
            "object": "reserva 1",
            "producer": 4
          }
        ],
        "allocation": null,
        "action": "write",
        "object": "resultado",
        "value": 13,
        "bytes": 4
      },
      {
        "step": 6,
        "line": 10,
        "reads": [
          {
            "expr": "p",
            "object": "p",
            "producer": 1
          }
        ],
        "allocation": null,
        "action": "free",
        "object": "reserva 1"
      }
    ]
  },
  "retorno": {
    "code": [
      "#include <stdlib.h>",
      "",
      "static int *crear_total(void) {",
      "    int cantidad = 6;",
      "    int *bloque = malloc(sizeof *bloque);",
      "    *bloque = cantidad * 4;",
      "    return bloque;",
      "}",
      "",
      "int main(void) {",
      "    static int ajuste = 2;",
      "    static int visitas;",
      "    int *total = crear_total();",
      "    int resultado = *total + ajuste + visitas;",
      "    free(total);",
      "    return resultado != 26;",
      "}"
    ],
    "steps": [
      {
        "step": 1,
        "line": 11,
        "reads": [],
        "allocation": null,
        "action": "write",
        "object": "ajuste",
        "value": 2,
        "bytes": 4,
        "region": "data"
      },
      {
        "step": 2,
        "line": 12,
        "reads": [],
        "allocation": null,
        "action": "write",
        "object": "visitas",
        "value": 0,
        "bytes": 4,
        "region": "bss"
      },
      {
        "step": 3,
        "line": 3,
        "reads": [],
        "action": "enter",
        "object": "crear_total"
      },
      {
        "step": 4,
        "line": 4,
        "reads": [],
        "allocation": null,
        "action": "write",
        "object": "cantidad",
        "value": 6,
        "bytes": 4
      },
      {
        "step": 5,
        "line": 5,
        "reads": [],
        "allocation": {
          "object": "reserva 1",
          "bytes": 4
        },
        "action": "write",
        "object": "bloque",
        "value": "&reserva 1",
        "bytes": 8
      },
      {
        "step": 6,
        "line": 6,
        "reads": [
          {
            "expr": "bloque",
            "object": "bloque",
            "producer": 5
          },
          {
            "expr": "cantidad",
            "object": "cantidad",
            "producer": 4
          }
        ],
        "allocation": null,
        "action": "write",
        "object": "reserva 1",
        "value": 24,
        "bytes": 4
      },
      {
        "step": 7,
        "line": 7,
        "reads": [
          {
            "expr": "bloque",
            "object": "bloque",
            "producer": 5
          }
        ],
        "action": "leave",
        "object": "crear_total",
        "expired": [
          "cantidad",
          "bloque"
        ]
      },
      {
        "step": 8,
        "line": 13,
        "reads": [
          {
            "expr": "bloque",
            "object": "bloque",
            "producer": 5
          }
        ],
        "allocation": null,
        "action": "write",
        "object": "total",
        "value": "&reserva 1",
        "bytes": 8
      },
      {
        "step": 9,
        "line": 14,
        "reads": [
          {
            "expr": "total",
            "object": "total",
            "producer": 8
          },
          {
            "expr": "*total",
            "object": "reserva 1",
            "producer": 6
          },
          {
            "expr": "ajuste",
            "object": "ajuste",
            "producer": 1
          },
          {
            "expr": "visitas",
            "object": "visitas",
            "producer": 2
          }
        ],
        "allocation": null,
        "action": "write",
        "object": "resultado",
        "value": 26,
        "bytes": 4
      },
      {
        "step": 10,
        "line": 15,
        "reads": [
          {
            "expr": "total",
            "object": "total",
            "producer": 8
          }
        ],
        "allocation": null,
        "action": "free",
        "object": "reserva 1"
      }
    ]
  }
};
