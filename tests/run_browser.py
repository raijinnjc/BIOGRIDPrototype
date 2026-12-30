"""Exercise both builds with the installed local Playwright and Chrome."""
import os
from pathlib import Path
import subprocess
import sys
from threading import Thread
from wsgiref.simple_server import make_server

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from app import application


def run():
    env = os.environ.copy()
    env.pop('BIOGRID_URL', None)
    command = ['node', 'tests/browser.cjs']
    print('Uji demo portabel', flush=True)
    subprocess.run(command, cwd=ROOT, env=env, check=True)
    with make_server('127.0.0.1', 0, application) as server:
        env['BIOGRID_URL'] = f'http://127.0.0.1:{server.server_port}/bangka.html'
        print('Uji aplikasi lokal', flush=True)
        worker = Thread(target=server.serve_forever, daemon=True)
        worker.start()
        try:
            subprocess.run(command, cwd=ROOT, env=env, check=True)
            subprocess.run(['node', 'tests/connect_browser.cjs'], cwd=ROOT, env=env, check=True)
        finally:
            server.shutdown()
            worker.join()
    print('Uji otomatis selesai. Tinjau tangkapan layar di docs/screens/.')


if __name__ == '__main__':
    try:
        run()
    except (OSError, subprocess.CalledProcessError) as error:
        sys.exit(f'Pemeriksaan belum selesai. {error}')
