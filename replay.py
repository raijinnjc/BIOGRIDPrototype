"""Verify a downloaded BIOGRID JSON export against this local engine."""
from pathlib import Path
import json
import sys
from scenarios import simulate


def verify(doc):
    expected=simulate(doc['inputs'])
    return all(doc.get(k)==expected[k] for k in ('version','reference','threshold','active',
                                                  'results','fixed_blocks','physical_gap',
                                                  'fixed_minus_adaptive','useful_cap','joint_cost'))


if __name__=='__main__':
    if len(sys.argv)!=2:
        sys.exit('Usage: python3 replay.py scenario.json')
    path=Path(sys.argv[1])
    if path.stat().st_size>100000:
        sys.exit('Export too large')
    doc=json.loads(path.read_bytes())
    if not verify(doc):
        sys.exit('Mismatch: check the inputs, results and model version')
    print('All four strategies and decision data reproduced, engine',doc['version'])
