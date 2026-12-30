import json
import unittest
from riau import evaluate, scenario, lot, ROOT
from test_analytical import request


class Riau(unittest.TestCase):
    def run_case(self,case='A',**changes):
        s=scenario(case,'simulation','day')
        s['inputs'].update(changes)
        return evaluate(s)

    def test_research(self):
        for case in 'ABC':
            s=scenario(case,'research','day')
            self.assertEqual(evaluate(s)['status'],'TUNDA')
            s['inputs']['required']=1
            self.assertRaises(ValueError,evaluate,s)

    def test_heat(self):
        p=scenario('A','simulation','day')['inputs']
        for q,n,value in [(0,0,0),(20,1,120000),(21,2,-206500),(30,2,5000),(40,2,240000)]:
            row=lot(p,q)
            self.assertEqual((row['trips'],row['joint']),(n,value))
        self.assertIsNone(lot(p,0)['minimum'])
        self.assertEqual([row[k] for k in ('minimum','maximum','donor','receiver')],[4000,10000,120000,120000])
        result=self.run_case(trip=500000)
        self.assertEqual(result['preferred'],0)
        self.assertEqual(result['status'],'NO TRANSFER')
        self.assertEqual(result['strategies'][2]['status'],'TOLAK')
        self.assertEqual(result['strategies'][2]['joint'],-60000)
        self.assertEqual(self.run_case(heat=168)['demand'],1)

    def test_power(self):
        p=scenario('B','simulation','day')['inputs']
        for q,n,value in [(100,4,100000),(101,5,-475000),(125,5,125000)]:
            row=lot(p,q)
            self.assertEqual((row['trips'],row['joint']),(n,value))
        row=lot(p,100)
        self.assertEqual([row[k] for k in ('minimum','maximum','donor','receiver')],[12000,13000,50000,50000])
        self.assertEqual(lot(dict(p,price=0),100)['joint'],row['joint'])
        self.assertEqual(lot(dict(p,billing=5700),100)['joint'],-125000)
        self.assertEqual(self.run_case('B',export=600)['demand'],10)
        self.assertEqual(lot(p,96)['joint'],0)

    def test_gates(self):
        for k in ('available','required','ready','heat','shell','trips'):
            self.assertEqual(self.run_case(**{k:0})['preferred'],0)
        for k in ('available','required','leak','permit'):
            self.assertEqual(self.run_case(**{k:None})['status'],'TUNDA')
        for change in [dict(quality=0),dict(permit=0),dict(start=8),dict(leak=100),dict(price=1),dict(trip=500000)]:
            self.assertEqual(self.run_case(**change)['strategies'][2]['status'],'TOLAK')
        self.assertEqual(self.run_case(organic=50)['demand'],1)
        self.assertEqual(self.run_case(start=8,storage=20,hold=5)['preferred'],20)
        self.assertRaises(ValueError,self.run_case,trip=-1)
        self.assertEqual(self.run_case(local=300000)['preferred'],0)

    def test_handoff(self):
        for case in 'AB':
            s=json.loads((ROOT/f'docs/R07/example-{case}.json').read_text())
            self.assertEqual(request(s,'/allocate'),('200 OK',evaluate(s)))
            s['units']['required']='t/year'
            self.assertEqual(request(s,'/allocate')[0],'400 Bad Request')

    def test_matched_periods(self):
        for supplies,expected in [([100,0],100),([0,100],0)]:
            matched=0
            for supply,demand in zip(supplies,[100,0]):
                matched+=self.run_case('B',produced=supply,required=demand)['capacity']
            self.assertEqual(matched,expected)

    def test_fixture_consistency(self):
        import riau
        fields=json.loads((ROOT/'web/r07-fields.json').read_text())
        for case in riau.REGISTRY['cases']:
            for mode in ('simulation','research'):
                self.assertEqual(fields['templates'][case][mode],scenario(case,mode,'day'))

    def test_invalid_contract(self):
        for key,value in [('period','month'),('version','R06'),('donor','unknown'),('technology','electric')]:
            s=scenario('A','simulation','week')
            s[key]=value
            self.assertRaises(ValueError,evaluate,s)
        self.assertRaises(ValueError,self.run_case,payload=0)
        self.assertRaises(ValueError,self.run_case,trip=float('nan'))
        self.assertEqual(self.run_case(lot=41)['strategies'][1]['status'],'TOLAK')
        row=self.run_case(lot=21)['strategies'][1]
        self.assertGreater(row['minimum'],row['maximum'])
        self.assertEqual(row['status'],'TOLAK')

    def test_vercel_route(self):
        from test_vercel import invoke
        s=scenario('A','simulation','day')
        self.assertEqual(invoke('/allocate',s),evaluate(s))
        invoke('/allocate',{},'400 Bad Request')
