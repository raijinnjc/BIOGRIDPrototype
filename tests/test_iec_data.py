"""Regression against the four CSV files accompanying the Cortex–Connect essay."""
import csv
from pathlib import Path
import unittest

from test_vercel import invoke
from riau import REGISTRY


def fixture(prefix):
    path = next((Path(__file__).parent/'fixtures'/'iec').glob(prefix+'_*.csv'))
    with path.open(encoding='utf-8-sig') as stream:
        return list(csv.reader(stream))[1:]


class EssayData(unittest.TestCase):
    def run_iec(self, status='200 OK', **changes):
        inputs = dict(version='IEC-L1-L6.1', volume=2000, tss=0, roundKm=26.934686,
                      price=6500, extra=0, basis=1, offer=1)
        inputs.update(changes)
        return invoke('/essay', inputs, status)

    def test_lubuk_dalam(self):
        study = self.run_iec()['study']
        years = [row for row in study['feeding'] if 'through' not in row]
        self.assertEqual(len(years), 2)
        for row, (year, amount, ref, pct) in zip(years, fixture('01')):
            self.assertEqual((row['year'],row['m3'],study['referenceM3']), (int(year),int(amount),int(ref)))
            self.assertEqual(round(100*row['m3']/study['referenceM3'],2), float(pct))
        self.assertEqual(study['feeding'][2]['through'], '2024-11-18')
        self.assertIsNone(study['donor']['availableM3'])

    def test_rohul(self):
        months = self.run_iec()['months']
        for index,(period,feed,energy) in zip([3,9,10],fixture('02')):
            label,m3,_,mwh = months[index]
            self.assertEqual((label,m3,mwh),(period.split()[0],float(feed),float(energy)))
        self.assertEqual(months[10][1]-months[9][1],-926)
        self.assertAlmostEqual(months[10][3]-months[9][3],81.50)

    def test_all_offers_and_conversion_bases(self):
        for j,(price,calories,*values) in enumerate(fixture('04')):
            for i,value in enumerate(values):
                result = self.run_iec(basis=i,offer=j)
                self.assertEqual(result['study']['offers'][j],dict(rpKg=int(price),kcalKg=int(calories)))
                self.assertEqual(round(result['benchmark'][j][i]),int(value))
                self.assertEqual(round(result['trial']['net']),int(value))
                self.assertAlmostEqual(result['trial']['net'],result['trial']['donor']+result['trial']['receiver'])
                self.assertEqual(result['actual'],'TUNDA')
                self.assertIsNone(result['netEmissions'])
                self.assertEqual(result['trial']['bilateral'],i==0)

    def test_road_and_price_ceiling(self):
        route = REGISTRY['network']['roads']['SB-LD']
        for k,ceiling in [(1,627202),(2,583267)]:
            row=self.run_iec(basis=k)['trial']
            self.assertAlmostEqual(row['roundKm'],route['outKm']+route['backKm'],places=3)
            self.assertEqual(round(row['costs']),1051808)
            self.assertEqual(round(row['freightLimit']),ceiling)
            self.assertLess(row['maximum'],row['minimum'])

    def test_custom_isolated_and_repeatable(self):
        base=self.run_iec()
        change=self.run_iec(price=0,extra=25000,roundKm=40,heat=0)
        self.assertTrue(change['custom'])
        self.assertEqual(change['benchmark'],base['benchmark'])
        self.assertEqual(invoke('/essay',change['inputs']),change)
        self.assertEqual(change['trial']['value'],0)
        self.assertEqual(change['trial']['freight'],949700)
        self.assertEqual(change['trial']['net'],-1174700)
        self.assertEqual(base['trial']['net'],self.run_iec(price=9900)['trial']['net'])

    def test_input_validation(self):
        for change in (dict(version='old'),dict(basis=True),dict(basis=3),dict(offer=-1),
                       dict(offer=1.5),dict(roundKm=None),dict(heat=-2),dict(road=15)):
            self.run_iec('400 Bad Request',**change)
