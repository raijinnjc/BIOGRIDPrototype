"""Compare every portable case after the browser merge to the original scenario."""
import base64
import gzip
import json
import re
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from scenarios import DEFAULT, PRESETS, ROOT, FIELD, simulate
html=(ROOT/'public/index.html').read_text()
def unpack(name):
    return gzip.decompress(base64.b64decode(re.search(name+r"\('([^']+)'\)",html)[1]))
assert unpack('new Blob\\(\\[await unpack')==(ROOT/'web/vendor/three.mjs').read_bytes()
raw=unpack('JSON.parse\\(await unpack')
published=json.loads((ROOT/'web/preset-results.json').read_text())
assert gzip.decompress(base64.b64decode(published))==raw
payload=json.loads(raw)
for (_,_,override),(base,cases) in zip(PRESETS,payload['series']):
    assert len(cases)==2001
    for i,entry in enumerate(cases):
        x={**DEFAULT,**override,FIELD:i}
        replay={**base,**entry,'inputs':x}
        assert replay==json.loads(json.dumps(simulate(x),allow_nan=False))
print('14,007 portable responses reproduced')
