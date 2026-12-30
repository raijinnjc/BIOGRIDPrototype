"""Build a portable 3D demo with seven independent, engine-evaluated price sweeps."""
import base64
import gzip
from app import encode
from scenarios import CONFIG, DEFAULT, FIELD, PRESETS, ROOT, simulate

web = ROOT/'web'


def packed(raw):
    return base64.b64encode(gzip.compress(raw, compresslevel=6, mtime=0)).decode()


def build_cases():
    series = []
    for _, _, override in PRESETS:
        inputs = {**DEFAULT, **override}
        base = simulate(inputs)
        rows = []
        for price in range(2001):
            current = simulate({**inputs, FIELD:price})
            rows.append({k:v for k,v in current.items() if k!='inputs' and v!=base[k]})
        series.append((base,rows))
    return packed(encode(dict(config=CONFIG,series=series)))


def build():
    payload = build_cases()
    (web/'preset-results.json').write_bytes(encode(payload))
    three = packed((web/'vendor/three.mjs').read_bytes())
    body = (web/'bangka.html').read_text()
    css = '\n'.join((web/name).read_text() for name in ['tokens.css','base.css','style.css'])
    css = '\n'.join(line for line in css.splitlines() if not line.startswith('@import'))
    css = css.replace('vendor/Inter.woff2','data:font/woff2;base64,'+base64.b64encode((web/'vendor/Inter.woff2').read_bytes()).decode())
    body = body.replace('<a id="connectLink" href="/connect?dataset=bangka">Connect</a>', '')
    body = body.replace('<a id="analyticalLink" href="/analytical">Batas POME</a>', '')
    icon = 'logo_biogrid_pome_20261223_lime.svg'
    body = body.replace('<link rel="stylesheet" href="shell.css">','<style>'+(web/'shell.css').read_text()+'</style>')
    body = body.replace('<script defer src="vendor/motion.js"></script>', '<script>'+(web/'vendor/motion.js').read_text()+'</script>')
    body = body.replace(icon, 'data:image/svg+xml;base64,'+base64.b64encode((web/icon).read_bytes()).decode())
    body = body.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
    model = '\n'.join(line for name in ['model.mjs','view.mjs'] for line in (web/name).read_text().splitlines() if not line.startswith('import '))
    code = (web/'app.js').read_text().replace("import('./view.mjs')","loadViewer()")
    script = """
async function unpack(encoded){
  const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
}
async function loadViewer(){
  const url=URL.createObjectURL(new Blob([await unpack('THREE_SOURCE')],{type:'text/javascript'}))
  const T=await import(url)
  URL.revokeObjectURL(url)
  MODEL_SOURCE
  return {viewport}
}
window.biogridEmbeddedCases=JSON.parse(await unpack('CASES'))
""".replace('THREE_SOURCE',three).replace('MODEL_SOURCE',model.replace('export ', '')).replace('CASES',payload)
    body=body.replace('<script type="module" src="app.js"></script>', '<script type="module">'+script+code+'</script>')
    notices='\n'.join(p.read_text() for p in sorted((web/'vendor').glob('*.LICENSE')))
    (ROOT/'public/index.html').write_text(body+'\n<!--\n'+notices+'\n-->\n')


if __name__=='__main__':
    build()
