"""Conformance fixtures from R05 and contract cases introduced in R06."""
import copy
from decimal import Decimal
from io import BytesIO
import json
from pathlib import Path
import unittest

from analytical import evaluate
from app import application

ROOT = Path(__file__).resolve().parents[1]
BASE = json.loads((ROOT / 'web/analytical-case.json').read_text())


def scenario(proposed=None, **updates):
    result = copy.deepcopy(BASE)
    if proposed is not None:
        result['proposed_lot'] = proposed
    result['parameters'].update(updates)
    for key, value in updates.items():
        if value is None or isinstance(value, list) and None in value:
            result['evidence'][key]['status'] = 'UNVERIFIED_PARAMETER'
    return result


def request(payload, path='/evaluate-route'):
    raw = json.dumps(payload).encode()
    statuses = []
    body = b''.join(application({
        'REQUEST_METHOD': 'POST', 'PATH_INFO': path, 'CONTENT_LENGTH': str(len(raw)),
        'CONTENT_TYPE': 'application/json', 'wsgi.input': BytesIO(raw)
    }, lambda status, _: statuses.append(status)))
    return statuses[0], json.loads(body)


class AnalyticalContract(unittest.TestCase):
    def test_r05_frontier_and_rit_precision(self):
        fixtures = ((75, 3, 75000), (95, 4, -25000), (96, 4, 0),
                    (100, 4, 100000), (101, 5, -475000), (120, 5, 0), (125, 5, 125000))
        result = evaluate(BASE)
        sample = {row['volume']: (row['trips'], row['joint_net_rp']) for row in result['frontier']['samples']}
        for q, trips, joint in fixtures:
            with self.subTest(volume=q):
                totals = evaluate(scenario([q, 0]))['lot']['results']
                self.assertEqual((totals['trips'], totals['joint_net_rp']), (trips, joint))
                self.assertEqual(sample[q], (trips, joint))
        result = evaluate(scenario(['100.000000000001', 0]))
        self.assertEqual(result['lot']['results']['trips'], 5)

    def test_r05_commercial_separation(self):
        for billed, cash_fraction, expected in [(6000, 1, 100000), (5700, 1, -125000),
                                                  (0, 1, -4400000), (6000, 0.5, -2150000)]:
            r = evaluate(scenario(primary_billable_cap=[0, billed, 0], cash_fraction=cash_fraction))['lot']['results']
            self.assertEqual((r['exported'], r['billed'], r['bill_rp'], r['cash_rp'], r['joint_net_rp']),
                             (6000, billed, billed * 750, billed * 750 * cash_fraction, expected))
        zero_offtake = evaluate(scenario(export_headroom=[0, 0, 0]))['lot']['results']
        self.assertEqual((zero_offtake['net'], zero_offtake['exported']), (6000, 0))

    def test_r05_offer_distribution_and_optional_price(self):
        for price, donor, receiver in [(11000, -100000, 200000), (12500, 50000, 50000),
                                        (14000, 200000, -100000), (None, None, None)]:
            result = evaluate(scenario(transfer_price=price))['lot']
            self.assertEqual(result['results']['joint_net_rp'], 100000)
            self.assertEqual(result['offer']['interval'], [12000, 13000])
            self.assertEqual(result['offer'].get('donor_net_rp'), donor)
            self.assertEqual(result['offer'].get('receiver_net_rp'), receiver)
        self.assertEqual(evaluate(scenario(transfer_price=None))['lot']['offer']['status'], 'UNKNOWN')

    def test_r05_temporal_shift(self):
        before = evaluate(BASE)
        later = evaluate(scenario([0, 100], generated=[25, 125], releasable=[0, 125]), 1)
        self.assertEqual(before['lot']['evaluated_m3'], 100)
        self.assertEqual(later['lot']['status'], 'PHYSICALLY_UNFULFILLED')
        self.assertEqual(later['alternative']['evaluated_m3'], 0)

    def test_explicit_alternative_and_route_scope(self):
        r = evaluate(scenario([101, 0], arrival_capacity=[100, 0, 0]))
        self.assertEqual(r['lot']['unacceptable_m3'], 1)
        self.assertEqual(r['lot']['evaluated_m3'], 0)
        self.assertIsNone(r['lot']['results'])
        self.assertEqual(r['alternative']['results']['volume'], 100)
        self.assertEqual(r['alternative']['results']['joint_net_rp'], 100000)
        self.assertEqual(r['route']['status'], 'POSITIVE_SAMPLE')
        r = evaluate(scenario([101, 0]))
        self.assertEqual(r['route']['status'], 'POSITIVE_SAMPLE')
        self.assertEqual(r['lot']['status'], 'NEGATIVE')
        self.assertIsNone(r['lot']['offer']['interval'])

    def test_missing_zero_and_legal_status(self):
        unknown = scenario(primary_rate=None)
        self.assertEqual(evaluate(unknown)['evidence']['missing'], ['primary_rate'])
        self.assertEqual(evaluate(scenario(primary_rate=0))['lot']['results']['cash_rp'], 0)
        unknown['route_clearance'] = 'UNKNOWN'
        unknown['evidence']['route_clearance']['status'] = 'UNVERIFIED_PARAMETER'
        unknown['assumption_consent'] = False
        self.assertEqual(evaluate(unknown)['route']['status'], 'ASSUMPTION_CONSENT_REQUIRED')
        unknown['route_clearance'] = 'VERIFIED_BLOCKED'
        unknown['evidence']['route_clearance']['status'] = 'VERIFIED_FOR_WINDOW'
        self.assertEqual(evaluate(unknown)['route']['status'], 'BLOCKED')
        self.assertFalse(evaluate(BASE)['evidence']['implementation_verified'])
        for invalid in ('false', False, 1, [], None):
            with self.subTest(clearance=invalid):
                with self.assertRaises(ValueError):
                    evaluate(dict(BASE, route_clearance=invalid))
        with self.assertRaises(ValueError):
            evaluate(scenario(transfer_price=True))

    def test_two_shipping_windows_use_two_separate_rit_counts(self):
        r = evaluate(scenario([1, 1], releasable=[1, 1], arrival_capacity=[1, 1, 0],
                              process_capacity=[0, 1, 1]))
        self.assertEqual(r['lot']['results']['trips'], 2)
        self.assertEqual(r['lot']['results']['transport'], 1200000)

    def test_wire_round_trip_and_legacy_shape(self):
        original = scenario(['100.000000000001', 0], transfer_price=None)
        original['profiles']['logistics']['road_km'] = '0'
        code, r = request({'scenario': original, 'dispatch': 0})
        self.assertEqual(code, '200 OK')
        payload = json.loads(json.dumps({'scenario': original, 'derived_results': r}))
        self.assertEqual(request({'scenario': payload['scenario'], 'dispatch': 0}), (code, r))
        self.assertEqual(r['lot']['results']['volume'], '100.000000000001')
        self.assertEqual(r['lot']['results']['trips'], 5)
        self.assertIsNone(payload['scenario']['parameters']['transfer_price'])
        self.assertEqual(request({'scenario': {'schema_version': 'annual'}})[0], '400 Bad Request')

    def test_projection_marks_break_even(self):
        r = evaluate(scenario([96, 0]))
        self.assertEqual(r['lot']['status'], 'BREAK_EVEN')
        self.assertEqual(r['lot']['offer']['interval'], [Decimal(12000), Decimal(12000)])


if __name__ == '__main__':
    unittest.main()
