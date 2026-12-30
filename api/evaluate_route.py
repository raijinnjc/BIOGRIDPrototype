"""Route Vercel requests through the same WSGI contract as the local demo."""
from app import application as serve


def application(environ, start_response):
    return serve(dict(environ, PATH_INFO="/evaluate-route"), start_response)
