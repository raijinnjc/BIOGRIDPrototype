from app import application as serve


def application(environ, start_response):
    return serve(dict(environ, PATH_INFO='/allocate'), start_response)
