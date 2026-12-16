"""Compila únicamente los ejemplos locales anotados, ejecuta y normaliza la traza."""
import json
import os
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def trace(path, tmp):
    code, instrumented, operations = [], ['#include <stdio.h>', '#include <stdlib.h>'], {}
    for number, line in enumerate(path.read_text().splitlines(), 1):
        statement, marker, tag = line.partition('// @')
        code.append(statement.rstrip())
        if not marker:
            instrumented.append(line)
            continue
        left, _, right = tag.partition('|')
        kind, target = left.split()
        reads = right.split()
        if kind == 'free':
            reads = [target]
        operations[number] = (kind, target, reads)
        if kind in ('alloc', 'enter', 'data', 'bss') or (kind == 'ptr' and not reads):
            instrumented.append(statement)
        instrumented.append(f'puts("S {number}");')
        for expr in reads:
            instrumented.append(f'printf("R %p\\n", (void*)&({expr}));')
        if kind == 'free':
            instrumented.append(f'printf("F %p\\n", (void*){target});')
        if kind not in ('alloc', 'enter', 'data', 'bss') and not (kind == 'ptr' and not reads):
            instrumented.append(statement)
        if kind in ('int', 'data', 'bss'):
            instrumented.append(f'printf("I %p %zu %d\\n",(void*)&({target}),sizeof({target}),{target});')
        elif kind in ('ptr', 'alloc'):
            if kind == 'alloc':
                instrumented.append(f'if (!{target}) exit(2);')
                instrumented.append(f'printf("A %p %zu\\n",(void*){target},sizeof(*{target}));')
            instrumented.append(f'printf("P %p %zu %p\\n",(void*)&{target},sizeof {target},(void*){target});')
    source = tmp / 'program.c'
    source.write_text('\n'.join(instrumented))
    binary = tmp / 'program'
    subprocess.run([os.environ.get('CC', 'cc'), '-std=c11', '-Wall', '-Wextra', '-Werror',
                    '-O0', str(source), '-o', str(binary)], check=True)
    records = iter(subprocess.check_output([str(binary)], text=True).splitlines())
    live, last, steps = {}, {}, []
    generation = 0
    frames = [('main', [])]
    returned_inputs = []
    while (record := next(records, None)) is not None:
        op, marker = record.split()
        assert op == 'S'
        line = int(marker)
        kind, target, reads = operations[line]
        step = len(steps) + 1
        if kind == 'enter':
            frames.append((target, []))
            steps.append(dict(step=step, line=line, reads=[], action='enter', object=target))
            continue
        inputs = []
        for expr in reads:
            op, addr = next(records).split()
            assert op == 'R'
            obj = live[addr]
            inputs.append(dict(expr=expr, object=obj, producer=last[obj]))
        if kind == 'leave':
            frame, addresses = frames.pop()
            assert frame == target
            dead = [live.pop(addr) for addr in addresses]
            steps.append(dict(step=step, line=line, reads=inputs, action='leave', object=frame,
                              expired=dead))
            returned_inputs = inputs
            continue
        new = None
        if kind == 'alloc':
            op, addr, width = next(records).split()
            assert op == 'A'
            generation += 1
            new = dict(object=f'reserva {generation}', bytes=int(width))
            live[addr] = new['object']
        parts = next(records).split()
        if kind == 'free':
            assert parts[0] == 'F'
            obj = live.pop(parts[1])
            event = dict(action='free', object=obj)
        else:
            op, addr, width, raw = parts
            assert op == ('I' if kind in ('int', 'data', 'bss') else 'P')
            obj = live[addr] if target.startswith('*') else target
            if addr not in live and kind not in ('data', 'bss'):
                frames[-1][1].append(addr)
            live[addr] = obj
            value = int(raw) if op == 'I' else '&' + live[raw]
            last[obj] = step
            event = dict(action='write', object=obj, value=value, bytes=int(width))
            if op == 'P' and returned_inputs:
                inputs.extend(returned_inputs)
                returned_inputs = []
            if kind in ('data', 'bss'):
                event['region'] = kind
        steps.append(dict(step=step, line=line, reads=inputs, allocation=new, **event))
    return dict(code=code, steps=steps)


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as tmp:
        cases = {p.stem: trace(p, Path(tmp)) for p in sorted((ROOT/'casos').glob('*.c'))}
    out = ROOT/'trazas.js'
    data = 'const CASOS = ' + json.dumps(cases, ensure_ascii=False, indent=2) + ';\n'
    stage = out.with_suffix('.tmp')
    stage.write_text(data)
    stage.replace(out)
