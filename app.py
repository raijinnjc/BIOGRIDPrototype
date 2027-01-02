"""Local-only WSGI server. Only the static web directory is exposed."""
import json
from socketserver import ThreadingMixIn
from wsgiref.simple_server import WSGIServer, make_server as wsgi_server
from scenarios import ROOT, FIELD, CONFIG, simulate

class LocalServer(ThreadingMixIn, WSGIServer):
    # A browser opens several connections before it requests every stylesheet.
    request_queue_size = 32
    daemon_threads = True


def make_server(host, port, application):
    return wsgi_server(host, port, application, server_class=LocalServer)


WEB = ROOT/'web'
TYPES = {'.png':'image/png','.json':'application/json','.geojson':'application/geo+json','.svg':'image/svg+xml','.html':'text/html','.css':'text/css','.js':'text/javascript',
         '.mjs':'text/javascript','.woff2':'font/woff2','.LICENSE':'text/plain'}
FILES = {'/'+p.relative_to(WEB).as_posix():p for p in WEB.rglob('*') if p.suffix in TYPES}
FILES['/'] = WEB/'index.html'
FILES['/analytical'] = WEB/'analytical.html'
FILES['/connect'] = FILES['/connect/'] = WEB/'connect.html'


def encode(value):
    return json.dumps(value, allow_nan=False, separators=(',', ':')).encode()


def application(env, start):
    status, mime = '200 OK', 'application/json'
    route = env['REQUEST_METHOD'], env['PATH_INFO']
    try:
        if route in [('POST','/essay'), ('POST','/simulate'), ('POST','/pair'), ('POST','/evaluate-route'), ('POST','/allocate')]:
            length = int(env.get('CONTENT_LENGTH') or 0)
            if not 0 < length <= (32768 if route[1] in ('/evaluate-route','/allocate') else 4096) or env.get('CONTENT_TYPE') != mime:
                raise ValueError('Ukuran atau tipe payload tidak didukung.')
            payload = json.loads(env['wsgi.input'].read(length))
            if route[1] == '/essay':
                from essay import evaluate as experiment
                body = encode(experiment(payload))
            elif route[1] == '/allocate':
                from riau import evaluate as allocate
                body = encode(allocate(payload))
            elif route[1] == '/pair':
                from connect import evaluate_pair
                body = encode(evaluate_pair(payload))
            elif route[1] == '/evaluate-route':
                from analytical import encode_decimal, evaluate
                if not isinstance(payload, dict) or 'scenario' not in payload:
                    raise ValueError('Skenario analitis wajib disertakan.')
                result = evaluate(payload['scenario'], payload.get('dispatch', 0))
                body = json.dumps(result, ensure_ascii=False, allow_nan=False,
                                  separators=(',', ':'), default=encode_decimal).encode()
            else:
                body = encode(simulate(payload))
        elif route == ('GET','/config'):
            body = encode(CONFIG)
        elif route[0]=='GET' and route[1] in FILES:
            path = FILES[route[1]]
            mime, body = TYPES[path.suffix], path.read_bytes()
        else:
            status, body = '404 Not Found', b'{}'
    except (ValueError, RecursionError, ArithmeticError, AssertionError) as error:
        status, body = '400 Bad Request', encode({'error': str(error) if route[1] in ('/evaluate-route','/allocate') and isinstance(error, ValueError)
                                               else 'Periksa nilai, batas dan biaya gabungan.'})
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
