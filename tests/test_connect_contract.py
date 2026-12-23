"""Connect regressions run against the real WSGI and Python model in memory."""
import io
import json
import unittest

from app import application
from connect import SITES, evaluate_pair
from replay import verify


PLAN = {
    'supplier': 'BG05', 'receiver': 'BG01', 'accepted': True,
    'volume': 100, 'payload': 25, 'purchase': 2_000, 'trip': 50_000,
    'handling': 10_000, 'testing': 5_000, 'processing': 1_000,
    'donor': 500, 'yield': 65, 'process': 100, 'machine': None,
    'delivery': None, 'km': None, 'hours': None,
}


def request(method, path, payload=None):
    data = b'' if payload is None else json.dumps(payload).encode()
    status = []
    body = b''.join(application({
        'REQUEST_METHOD': method, 'PATH_INFO': path,
        'CONTENT_LENGTH': str(len(data)), 'CONTENT_TYPE': 'application/json',
        'wsgi.input': io.BytesIO(data),
    }, lambda value, headers: status.append(value)))
    return status[0], body


class ConnectContract(unittest.TestCase):
    def test_directory_keeps_unknowns_and_coordinates_separate(self):
        self.assertGreaterEqual(len(SITES), 9)
        self.assertIsNone(SITES['BG09']['coordinates'])
        self.assertTrue(all(site['availability'] is None for site in SITES.values()))
        for site in SITES.values():
            if site['coordinates'] is not None:
                lon, lat = site['coordinates']
                self.assertTrue(105 < lon < 107 and -4 < lat < -1)

    def test_costs_and_replay(self):
        status, body = request('POST', '/pair', PLAN)
        self.assertEqual(status, '200 OK')
        pair = json.loads(body)
        self.assertEqual(pair['trips'], 4)
        self.assertEqual(pair['logistics_rp'], 260_000)
        self.assertEqual(pair['delivered_rp_m3'], 4_600)
        self.assertTrue(verify(pair['scenario']))
        self.assertEqual(pair['additional_kwh'], 6500)

    def test_exact_decimal_payload_does_not_add_trip(self):
        result = evaluate_pair({**PLAN, 'volume': .3, 'payload': .1})
        self.assertEqual(result['trips'], 3)

    def test_unverified_location_does_not_become_zero_distance(self):
        result = evaluate_pair({**PLAN, 'receiver': 'BG09'})
        self.assertIsNone(result['plan']['km'])

    def test_explicit_zero_penyaluran_blocks_increment(self):
        result = evaluate_pair({**PLAN, 'delivery': 0})
        self.assertEqual(result['scenario']['results']['D']['purchase_m3'], 0)
        self.assertEqual(result['additional_kwh'], 0)
        self.assertIsNone(result['cost_per_kwh'])

    def test_connect_routes_and_local_assets(self):
        for path in ('/connect', '/connect/'):
            status, page = request('GET', path)
            self.assertEqual(status, '200 OK')
            self.assertIn(b'BIOGRID', page)
        for path in ('/facilities.json', '/bangka.geojson', '/province.geojson'):
            status, body = request('GET', path)
            self.assertEqual(status, '200 OK')
            self.assertIsInstance(json.loads(body), dict)

    def test_route_assumption_and_flat_tariff_are_exclusive(self):
        inputs = {**PLAN, 'trip': None, 'km': 12, 'km_rate': 1250}
        result = evaluate_pair(inputs)
        self.assertEqual(result['transport_per_trip_rp'], 30_000)
        self.assertEqual(result['logistics_rp'], 180_000)
        self.assertEqual(request('POST', '/pair', {**inputs, 'trip': 90})[0], '400 Bad Request')
        self.assertEqual(request('POST', '/pair', {**inputs, 'km': None})[0], '400 Bad Request')

    def test_transfer_shifts_each_party_not_joint_value(self):
        a = evaluate_pair(PLAN)
        b = evaluate_pair({**PLAN, 'purchase': PLAN['purchase'] + 10})
        self.assertEqual(a['scenario']['results'], b['scenario']['results'])
        self.assertEqual(a['at_model_volume']['joint_net_rp'], b['at_model_volume']['joint_net_rp'])
        self.assertEqual(b['at_model_volume']['supplier_net_rp'] - a['at_model_volume']['supplier_net_rp'], 1000)
        self.assertEqual(a['at_model_volume']['receiver_net_rp'] - b['at_model_volume']['receiver_net_rp'], 1000)

    def test_rechecks_trips_for_modeled_volume(self):
        outcome = evaluate_pair({**PLAN, 'base_kwh': 0, 'target_kwh': 700, 'yield': 65})
        self.assertEqual(outcome['trips'], 4)
        self.assertEqual(outcome['at_model_volume']['trips'], 1)
        self.assertEqual(outcome['at_model_volume']['logistics_rp'], 65_000)
        self.assertEqual(outcome['additional_kwh'], 700)

    def test_bad_pair_fails_closed(self):
        for changes in [{'accepted': False}, {'supplier': 'BG01'}, {'receiver': 'BG05'},
                        {'receiver': 'absent'}, {'payload': 0}, {'volume': float('inf')},
                        {'purchase': True}]:
            with self.subTest(changes=changes):
                self.assertEqual(request('POST', '/pair', {**PLAN, **changes})[0],
                                 '400 Bad Request')
