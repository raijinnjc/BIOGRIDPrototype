"""Run analytical interactions against the local WSGI application in Chrome."""
import os
from pathlib import Path
import subprocess
import sys
from threading import Thread
from wsgiref.simple_server import make_server

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from app import application


if __name__ == '__main__':
    with make_server('127.0.0.1', 0, application) as server:
        worker = Thread(target=server.serve_forever, daemon=True)
        worker.start()
        try:
            env = os.environ | {'BIOGRID_URL': f'http://127.0.0.1:{server.server_port}'}
            subprocess.run(['node', 'tests/analytical_browser.cjs'], cwd=ROOT, env=env, check=True)
        finally:
            server.shutdown()
            worker.join()
