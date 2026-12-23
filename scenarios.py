"""Units are annual. None means an explicitly non-binding scenario limit."""
from dataclasses import asdict, replace
from math import isfinite, isclose
from pathlib import Path
import json
from engine.biogrid import compare, reconstruct, EPS

ROOT = Path(__file__).resolve().parent
SOURCE = json.loads((ROOT/'engine/inputs.json').read_text())
BASE, HISTORY, AUDIT = reconstruct(SOURCE)
FIELD = 'surplus_value_rp_kwh'
LIMITS = {'admissible_m3':'digester', 'machine_cap_kwh':'machine', 'sale_cap_kwh':'grid'}
DEFAULT = {**asdict(BASE), **dict.fromkeys(LIMITS), 'supply_cap_m3': BASE.available_supply}
del DEFAULT['reference_m3']
# Technical input guardrails, not estimates of site capacity.
BOUNDS = {k: 1_000_000_000 for k in DEFAULT}
BOUNDS.update(yield_kwh_m3=10000, target_value_rp_kwh=1000000, surplus_value_rp_kwh=1000000)
PRESETS = [
    ('Bangka neto', 'Rekonstruksi neto. Pasokan dibatasi volume acuan, kapasitas lain dianggap cukup.', {}),
    ('Surplus tanpa nilai', 'Sama dengan acuan. Surplus bisa disalurkan tanpa imbalan.', {FIELD:0}),
    ('Surplus bernilai', 'Andaikan listrik di atas target juga bernilai Rp1.575/kWh.', {FIELD:BASE.target_value_rp_kwh}),
    ('Proses terbatas', 'Kapasitas tambahan diasumsikan separuh volume acuan.', {'admissible_m3':BASE.reference_m3/2}),
    ('Mesin berhenti', 'Mesin diasumsikan tidak menghasilkan listrik sama sekali.', {'machine_cap_kwh':0}),
    ('Uji ulang 2019', 'Penjualan 2019 menjadi titik awal hipotetis. Kondisi mesin saat itu tidak diketahui.', {'base_kwh':next(r['sales_kwh'] for r in HISTORY if r['label']=='2019')}),
    ('Biaya donor tinggi', 'Nilai yang hilang di pabrik asal diasumsikan tiga kali proksi biaya per m³.', {'donor_opportunity_rp_m3':3*BASE.cost_rp_m3}),
]
CONFIG = dict(defaults=DEFAULT, bounds=BOUNDS, presets=PRESETS, source=SOURCE['source'],
              history=[(r['label'],r['sales_kwh']) for r in HISTORY], baseline=AUDIT['bau'],
              sufficient=AUDIT['sufficient'], costs=SOURCE['table8'], version=AUDIT['engine_version'])


def simulate(inputs):
    if not isinstance(inputs, dict):
        raise ValueError('Masukan harus berupa objek.')
    if set(inputs)=={FIELD}:  # Original portable-preview contract
        if type(inputs[FIELD]) not in (int,float) or not 0 <= inputs[FIELD] <= 2000:
            raise ValueError('Harga di luar rentang pratinjau.')
        inputs = {**DEFAULT, **inputs}
    if inputs.keys()!=DEFAULT.keys():
        raise ValueError('Periksa kelengkapan parameter.')
    values = {}
    for k,x in inputs.items():
        if x is None and k in LIMITS:
            values[k] = float('inf')
            continue
        low = -BOUNDS[k] if k=='donor_opportunity_rp_m3' else 0
        if type(x) not in (float,int) or not low <= x <= BOUNDS[k] or (x and abs(x)<1e-8):
            raise ValueError('Nilai di luar rentang numerik.')
        values[k] = x
    if values['donor_opportunity_rp_m3'] + values['cost_rp_m3'] < 0:
        raise ValueError('Biaya gabungan dan biaya peluang tidak boleh berjumlah negatif.')
    case = replace(BASE, **values)
    rows = compare(case)
    d, b, c = rows['D'], rows['B'], rows['C']
    q = d['purchase_m3']
    at = lambda x,y: isclose(x,y,rel_tol=1e-14,abs_tol=EPS)
    active = []
    if at(q,case.available_supply):
        active.append('supply')
    if at(q,case.admissible_m3):
        active.append('digester')
    if at(d['sale_kwh'],case.machine_cap_kwh):
        active.append('machine')
    if at(d['sale_kwh'],case.sale_cap_kwh):
        active.append('grid')
    if case.yield_kwh_m3 == 0:
        active.append('yield')
    fixed_blocks = [k for k,v in [('supply',case.available_supply),('digester',case.admissible_m3)]
                    if case.reference_m3 > v + EPS]
    diff = None if fixed_blocks else dict(
        less_m3=b['purchase_m3']-q, fraction=(b['purchase_m3']-q)/case.reference_m3,
        cost_rp=b['joint_increment_cost_rp']-d['joint_increment_cost_rp'])
    return dict(inputs=inputs, results=rows, version=AUDIT['engine_version'], history=CONFIG['history'],
                threshold=case.marginal_boundary, target=case.target_kwh, reference=case.reference_m3,
                active=active, fixed_blocks=fixed_blocks, fixed_minus_adaptive=diff,
                physical_gap=c['gap_kwh'], useful_cap=case.useful_volume_cap,
                joint_cost=case.joint_unit_cost, source=CONFIG['source'])
