"""Local-only WSGI server. Only the static web directory is exposed."""
import json
from wsgiref.simple_server import make_server
from scenarios import ROOT, FIELD, CONFIG, simulate

WEB = ROOT/'web'
TYPES = {'.json':'application/json','.geojson':'application/geo+json','.svg':'image/svg+xml','.html':'text/html','.css':'text/css','.js':'text/javascript',
         '.mjs':'text/javascript','.woff2':'font/woff2','.LICENSE':'text/plain'}
FILES = {'/'+p.relative_to(WEB).as_posix():p for p in WEB.rglob('*') if p.suffix in TYPES}
FILES['/'] = WEB/'index.html'
FILES['/connect'] = FILES['/connect/'] = WEB/'connect.html'


def encode(value):
    return json.dumps(value, allow_nan=False, separators=(',', ':')).encode()


def application(env, start):
    status, mime = '200 OK', 'application/json'
    route = env['REQUEST_METHOD'], env['PATH_INFO']
    try:
        if route in [('POST','/simulate'), ('POST','/pair')]:
            length = int(env.get('CONTENT_LENGTH') or 0)
            if not 0 < length <= 4096 or env.get('CONTENT_TYPE') != mime:
                raise ValueError
            payload = json.loads(env['wsgi.input'].read(length))
            if route[1] == '/pair':
                from connect import evaluate_pair
                body = encode(evaluate_pair(payload))
            else:
                body = encode(simulate(payload))
        elif route == ('GET','/config'):
            body = encode(CONFIG)
        elif route[0]=='GET' and route[1] in FILES:
            path = FILES[route[1]]
            mime, body = TYPES[path.suffix], path.read_bytes()
        else:
            status, body = '404 Not Found', b'{}'
    except (ValueError, RecursionError, ArithmeticError, AssertionError):
        status, body = '400 Bad Request', encode({'error':'Periksa nilai, batas dan biaya gabungan.'})
    start(status, [('Content-Type',mime+('; charset=utf-8' if mime!='font/woff2' else '')),
                   ('X-Content-Type-Options','nosniff'),('Cache-Control','no-store'),
                   ('Content-Length',str(len(body)))])
    return [body]


if __name__ == '__main__':
    import sys
    with make_server('127.0.0.1',8765,application) as server:
        print('http://127.0.0.1:8765', flush=True)
        if '--open' in sys.argv:
            import webbrowser
            webbrowser.open('http://127.0.0.1:8765/')
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
