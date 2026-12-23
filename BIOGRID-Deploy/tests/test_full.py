import io
import json
import unittest
from app import application, encode
from scenarios import DEFAULT, PRESETS, FIELD, simulate
from replay import verify


def post(values, length=None, status=200):
    body = json.dumps(values).encode()
    env = dict(REQUEST_METHOD='POST',PATH_INFO='/simulate',CONTENT_TYPE='application/json',
               CONTENT_LENGTH=str(length or len(body)), **{'wsgi.input':io.BytesIO(body)})
    codes = []
    result = application(env,lambda s,h:codes.append(int(s.split()[0])))
    assert codes == [status], codes
    return json.loads(result[0])


class Full(unittest.TestCase):
    def test_replay(self):
        for name, _, overrides in PRESETS:
            r = post({**DEFAULT, **overrides})
            self.assertEqual(r, post(json.loads(encode(r))['inputs']), name)
            self.assertTrue(verify(r))
            self.assertFalse(verify(dict(r, version="wrong")))
        self.assertEqual(post({**DEFAULT, **PRESETS[5][2]})['physical_gap'],1404992)

    def test_constraints(self):
        limited = post(dict(DEFAULT,admissible_m3=31194))
        self.assertEqual(limited['physical_gap'],507828)
        self.assertIsNone(limited['results']['B']['sale_kwh'])
        for key,tag in [('machine_cap_kwh','machine'),('sale_cap_kwh','grid')]:
            r=post({**DEFAULT,key:0})
            self.assertEqual(r['active'],[tag])
            self.assertEqual(r['results']['D']['purchase_m3'],0)
            self.assertGreater(r['results']['B']['unused_energy_equivalent_kwh'],0)
        for key in ('supply_cap_m3','yield_kwh_m3'):
            self.assertEqual(post({**DEFAULT,key:0})['results']['D']['purchase_m3'],0)
        self.assertEqual(post(dict(DEFAULT,donor_opportunity_rp_m3=90000))['results']['D']['purchase_m3'],0)

    def test_economics(self):
        r=post(dict(DEFAULT,yield_kwh_m3=50,cost_rp_m3=10000,donor_opportunity_rp_m3=5000))
        self.assertEqual(r['threshold'],300)
        self.assertAlmostEqual(post(DEFAULT)['fixed_minus_adaptive']['fraction'],0.37721238)
        self.assertEqual(post(dict(DEFAULT,target_value_rp_kwh=0))['results']['D']['purchase_m3'],0)
        self.assertEqual(post(dict(DEFAULT,supply_cap_m3=80000,surplus_value_rp_kwh=3000))['results']['D']['purchase_m3'],80000)

    def test_boundary(self):
        for key in DEFAULT:
            for x in (True, '0', float('nan'), float('inf'), -1e10,1e18):
                post({**DEFAULT,key:x},status=400)
        for value in ([],{},dict(DEFAULT,bad=0),dict(DEFAULT,donor_opportunity_rp_m3=-30000)):
            post(value,status=400)
        post(DEFAULT,4097,400)
