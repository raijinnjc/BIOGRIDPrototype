import unittest
import json
from test_vercel import invoke
from riau import ROOT, REGISTRY, scenario, evaluate


class Essay(unittest.TestCase):
    def run_trial(self, status='200 OK', **kw):
        return invoke('/essay',dict(dict(volume=2000,tss=0,road=15,heat=600,price=6500,extra=0),**kw),status)

    def test_study(self):
        study=self.run_trial()
        self.assertAlmostEqual(study['annual'],232491.48)
        self.assertEqual(study['months'][3][1],6388)
        self.assertAlmostEqual(study['mix'],28095.3)
        self.assertAlmostEqual(study['dilution'],36.1914,4)
        self.assertEqual(self.run_trial(volume=1590)['headroom'],0)
        self.assertIsNone(self.run_trial(tss=21000)['dilution'])

    def test_trip(self):
        s=self.run_trial()
        self.assertIsNone(s['netEmissions'])
        self.assertEqual(s['actual'],'TUNDA')
        self.assertAlmostEqual(s['useful'],1870.363,3)
        self.assertEqual([round(t['net']) for t in s['examples']],[-513666,47443,-27482])
        t=s['trial']
        self.assertEqual(round(t['threshold'],2),574.63)
        self.assertEqual(round(t['maximum'],2),7372.13)
        self.assertEqual(round(t['transportCO2'],1),26.9)
        self.assertLess(self.run_trial(extra=47443)['trial']['net'],0)
        for price in (5000,6500,7500):
            row=self.run_trial(price=price)['trial']
            self.assertAlmostEqual(row['donor']+row['receiver'],t['net'])
            self.assertEqual(row['bilateral'],price<=7372)

    def test_pairs(self):
        network=REGISTRY['network']
        self.assertEqual(len(network['sites']),12)
        self.assertEqual(len(network['cases']),30)
        for key in network['cases']:
            self.assertNotIn('GA',key)
            self.assertEqual(evaluate(scenario(key,'research','day'))['status'],'TUNDA')
            evaluate(scenario(key,'simulation','day'))

    def test_templates(self):
        fields=json.loads((ROOT/'web/r07-fields.json').read_text())
        for key in REGISTRY['cases'] | REGISTRY['network']['cases']:
            for mode in ('research','simulation'):
                self.assertEqual(fields['templates'][key][mode],scenario(key,mode,'day'))

    def test_validation(self):
        for change in ({'price':-1},{'heat':True},{'extra':None},{'road':float('nan')},{'volume':2001}):
            self.run_trial('400 Bad Request', **change)
