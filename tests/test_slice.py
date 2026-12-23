import io
import json
import unittest
from app import application, FIELD


def request(price, expected='200 OK'):
    data = json.dumps({FIELD: price}).encode()
    env = dict(REQUEST_METHOD='POST', PATH_INFO='/simulate', CONTENT_TYPE='application/json',
               CONTENT_LENGTH=str(len(data)), **{'wsgi.input':io.BytesIO(data)})
    status = []
    response = application(env, lambda s,h: status.append(s))
    assert status == [expected], status
    return json.loads(response[0])


class TestSlice(unittest.TestCase):
    def test_reference(self):
        response = request(0)
        rows = response['results']
        self.assertEqual(response['version'], '1.1.0')
        self.assertAlmostEqual(response['threshold'], 421.204429637238)
        self.assertEqual(rows['A']['sale_kwh'], 7936260)
        self.assertEqual(rows['B']['purchase_m3'], 62388)
        self.assertEqual(rows['C'], rows['D'])
        self.assertEqual(rows['D']['sale_kwh'], 10512000)
        self.assertAlmostEqual(rows['D']['purchase_m3'],38854.47425228927)
        self.assertAlmostEqual(rows['B']['joint_increment_cost_rp']-
                               rows['D']['joint_increment_cost_rp'],657114291.40618,4)
        self.assertAlmostEqual(1-rows['D']['purchase_m3']/62388,0.37721238)
        for p, key in [(421,'C'), (422,'B'), (1575,'B')]:
            self.assertEqual(request(p)['results']['D']['purchase_m3'], rows[key]['purchase_m3'])

    def test_invalid(self):
        for p in [-1, True, None, '0', float('inf'), float('nan'),2001]:
            request(p,'400 Bad Request')
