import unittest
from riau import REGISTRY


class ReferenceSites(unittest.TestCase):
    def test_geography_and_provenance(self):
        refs = [s for s in REGISTRY['sites'] if s.get('reference')]
        self.assertEqual(len(refs), 6)
        self.assertEqual(len({s['uml'] for s in refs}), 6)
        self.assertEqual(len({s['id'] for s in REGISTRY['sites']}), len(REGISTRY['sites']))
        for site in refs:
            lon, lat = site['coordinates']
            self.assertTrue(100 < lon < 102 and 0 < lat < 2)
            self.assertIn(site['coordinateSource'], site['sources'])
            for key in site['sources']:
                self.assertTrue(REGISTRY['sources'][key][1].startswith('https://'))
            if site['technology'] != 'PKS':
                self.assertIn('R32', site['sources'])

    def test_no_assumed_assignment(self):
        paired = {s for pair in REGISTRY['cases'].values() for s in pair[:2]}
        for site in REGISTRY['sites']:
            if not site.get('reference'):
                continue
            self.assertFalse(site['roles'])
            self.assertNotIn(site['id'], paired)
            for field in ('operational', 'effectiveDemand', 'transferable', 'capacity'):
                self.assertIsNone(site[field])
