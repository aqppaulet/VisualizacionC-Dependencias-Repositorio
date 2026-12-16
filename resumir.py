"""Una fila por sesión completa. Uso: python3 resumir.py sesion-*.json > resultados.csv"""
import csv
import json
import sys

writer=csv.writer(sys.stdout)
writer.writerow(['sesion','grupo','exploracion_previa','pre_valor','pre_linea','post_valor','post_linea','pistas','fallos_tutor'])
seen=set()
for name in sys.argv[1:]:
    with open(name,encoding='utf-8') as f:
        s=json.load(f)
    if s['phase']!='completo' or s['id'] in seen:
        print('Sesión incompleta o repetida:',name,file=sys.stderr)
        continue
    seen.add(s['id'])
    a,b=s['answers']['pre'],s['answers']['post']
    writer.writerow([s['id'],s['group'],int(s['priorExploration']),int(a['value']==9),int(a['line']==4),
                     int(b['value']==8),int(b['line']==5),sum(e['action']=='pista' for e in s['events']),
                     sum(e['action']=='tutor_no_disponible' for e in s['events'])])
