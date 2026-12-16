import io
import json
import tempfile
import unittest
from pathlib import Path
from generar import ROOT, trace
from servidor import load_cases, consult, choices


class Prototipo(unittest.TestCase):
    def test_reproduccion(self):
        cases=load_cases()
        with tempfile.TemporaryDirectory() as tmp:
            self.assertEqual(cases,{p.stem:trace(p,Path(tmp)) for p in (ROOT/'casos').glob('*.c')})

    def test_lectura_indirecta(self):
        e=load_cases()['alias']['steps'][-1]
        self.assertEqual((e['object'],e['value']),('y',13))
        self.assertEqual([(r['object'],r['producer']) for r in e['reads']],[('p',2),('x',4)])

    def test_redireccion(self):
        e=load_cases()['redireccion']['steps'][-1]
        self.assertEqual(e['value'],16)
        self.assertEqual([r['producer'] for r in e['reads']],[5,2,4,6])

    def test_reserva(self):
        steps=load_cases()['reserva']['steps']
        self.assertEqual(steps[-2]['value'],13)
        self.assertEqual(steps[-2]['reads'][-1]['producer'],4)
        self.assertEqual(steps[0]['allocation']['object'],steps[-1]['object'])
        self.assertEqual(steps[-1]['action'],'free')

    def test_retorno_conserva_la_reserva(self):
        steps = load_cases()['retorno']['steps']
        self.assertEqual([e['region'] for e in steps[:2]], ['data', 'bss'])
        self.assertEqual(steps[2]['action'], 'enter')
        self.assertEqual(steps[6]['expired'], ['cantidad', 'bloque'])
        self.assertEqual(steps[7]['value'], '&reserva 1')
        self.assertEqual(steps[8]['value'], 26)
        self.assertEqual(steps[8]['reads'][1]['producer'], 6)
        self.assertEqual(steps[9]['action'], 'free')
        self.assertTrue(choices(steps[2]))
        self.assertTrue(choices(steps[6]))

    def test_pistas_acotadas(self):
        event=load_cases()['alias']['steps'][-1]
        def fake(idx):
            return lambda *a,**kw:io.BytesIO(json.dumps({'message':{'content':json.dumps({'indice':idx})}}).encode())
        self.assertEqual(consult(event,'No entiendo el alias',fake(1))['hint'],choices(event)[1])
        for idx in [-1,20,True,'2']:
            with self.assertRaises(ValueError):consult(event,'',fake(idx))
