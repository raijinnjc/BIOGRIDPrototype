from app import application as serve


def application(environ, start_response):
    return serve(dict(environ, PATH_INFO='/essay'), start_response)
