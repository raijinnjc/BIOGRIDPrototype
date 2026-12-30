import io
import json
import unittest
from importlib.util import spec_from_file_location, module_from_spec
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONFIG = json.loads((ROOT / 'vercel.json').read_text())


def invoke(path, data=None, status='200 OK'):
    dest = next(r['destination'] for r in CONFIG['rewrites'] if r['source'] == path)
    spec = spec_from_file_location('entry', ROOT / (dest.lstrip('/') + '.py'))
    entry = module_from_spec(spec)
    spec.loader.exec_module(entry)
    raw = json.dumps(data).encode() if data is not None else b''
    env = dict(REQUEST_METHOD='POST' if raw else 'GET', PATH_INFO=dest,
               CONTENT_TYPE='application/json', CONTENT_LENGTH=str(len(raw)),
               **{'wsgi.input': io.BytesIO(raw)})
    codes = []
    result = b''.join(entry.application(env, lambda code, headers: codes.append(code)))
    assert codes == [status], codes
    return json.loads(result)


class VercelContract(unittest.TestCase):
    def test_root_and_assets(self):
        static = ROOT / CONFIG['outputDirectory']
        self.assertEqual(static, ROOT / 'web')
        for name in ('index.html', 'style.css', 'app.js', 'model.mjs', 'view.mjs',
                     'vendor/three.mjs', 'vendor/Inter.woff2', 'initial-tab.js', 'roll.mjs', 'essay.mjs', 'riau.json', 'r07-fields.json'):
            self.assertTrue((static / name).is_file(), name)
        self.assertNotIn('biogridEmbeddedCases=', (static / 'index.html').read_text())

    def test_dynamic(self):
        defaults = invoke('/config')['defaults']
        self.assertEqual(len(defaults), 11)
        for n, expected in [(421, 38854.47425228927), (422, 62388)]:
            result = invoke('/simulate', dict(defaults, surplus_value_rp_kwh=n))
            self.assertAlmostEqual(result['results']['D']['purchase_m3'], expected)
        result = invoke('/simulate', dict(defaults, machine_cap_kwh=0))
        self.assertEqual(result['results']['D']['purchase_m3'], 0)

    def test_invalid(self):
        invoke('/simulate', {'bad': 1}, '400 Bad Request')
        invoke('/simulate', {'bad': 'z' * 5000}, '400 Bad Request')

    def test_connect_pair(self):
        from test_connect_contract import PLAN
        from connect import evaluate_pair
        self.assertEqual(invoke('/pair', PLAN), json.loads(json.dumps(evaluate_pair(PLAN))))
        invoke('/pair', {}, '400 Bad Request')
        route = next(r for r in CONFIG['rewrites'] if r['source']=='/connect')
        self.assertTrue((ROOT / CONFIG['outputDirectory'] / route['destination'].lstrip('/')).is_file())
