"""Isolated IEC essay experiments. No operational inputs or authorization."""
from math import isfinite

VERSION = 'IEC-2026.12'


def evaluate(p):
    from riau import REGISTRY
    study = REGISTRY['iec']
    # Month, inlet m³, COD kg/m³, net MWh. L2 highlights three of these 12 observations.
    months = study['rsiMonths']
    legacy = isinstance(p, dict) and 'version' not in p
    bounds = dict(volume=(1590,2000), tss=(0,100000), price=(0,50000), extra=(0,10000000))
    if legacy:
        # Archived IEC-2026.12 reports specify a one-way distance and heat price.
        bounds.update(road=(1,150), heat=(0,2000))
    else:
        if not isinstance(p, dict) or p.get('version') != study['version']:
            raise ValueError('Versi percobaan tidak sesuai.')
        p = p.copy()
        p.pop('version')
        bounds.update(roundKm=(1,300), basis=(0,2), offer=(0,2))
        if any(type(p.get(k)) is not int for k in ('offer','basis')):
            raise ValueError('Pilih penawaran dan dasar energi.')
        if 'heat' in p:
            bounds['heat'] = (0,2000)
    if p.keys()!=bounds.keys():
        raise ValueError('Periksa kelengkapan asumsi.')
    for k,(low,high) in bounds.items():
        if type(p[k]) not in (int,float) or not low<=p[k]<=high or not isfinite(p[k]):
            raise ValueError('Nilai di luar rentang.')
    x = p['volume']/30-53
    mix = (53*35340+x*p['tss'])/(53+x)
    dilution = 53*(35340-21000)/(21000-p['tss']) if p['tss']<21000 else None
    cfg = study['assumed']
    lot, cod = study['loadM3'], study['donor']['codKgM3']
    kwh = cfg['mjNm3']*cfg['gasEfficiency']/3.6
    theoretical = lot*cod*cfg['removal']*cfg['methaneNm3PerKg']*kwh
    # L1/L5. Only measured burner years, scaled to the donor's historical COD.
    def proxy(row):
        gas = row['gasM3']/row['m3'] * 273.15/(273.15+cfg['temperatureC'])
        return lot*gas*cfg['methaneFraction']*kwh*cod/row['codKgM3']

    energy = [theoretical]+[proxy(row) for row in study['feeding'] if not row.get('imputedGas')]
    def trial(km, heat, useful):
        diesel = km/cfg['kmL']
        freight = diesel*cfg['rpL']+cfg['fixedRp']
        value = useful*heat
        minimum = cfg['opportunityRpM3']
        other = lot*(minimum+cfg['processRpM3'])+p['extra']
        costs = freight+other
        donor = lot*(p['price']-minimum)
        receiver = value-freight-lot*cfg['processRpM3']-p['extra']-lot*p['price']
        return dict(roundKm=km,heat=heat,useful=useful,diesel=diesel,transportCO2=diesel*10.18/3.785,
                    freight=freight,value=value,costs=costs,net=value-costs,donor=donor,
                    receiver=receiver,minimum=minimum,maximum=minimum+(value-costs)/lot,
                    threshold=costs/useful,freightLimit=value-other,bilateral=min(donor,receiver)>=0)

    base = dict(actual='TUNDA',netEmissions=None,months=months,annual=sum(m[1] for m in months),
                reference=238000,headroom=x,mix=mix,dilution=dilution)
    if legacy:
        useful = lot*42.1*cfg['removal']*cfg['methaneNm3PerKg']*kwh
        def archived(road, heat):
            return dict(trial(2*road, heat, useful), road=road)
        return dict(base,version=VERSION,inputs=p,useful=useful,trial=archived(p['road'],p['heat']),
                    examples=[archived(15,300),archived(15,600),archived(20,600)])

    # L6 is a fixed benchmark. A custom distance or fee never edits this reference.
    prices = [o['rpKg']/(o['kcalKg']*.001163*cfg['shellEfficiency']) for o in study['offers']]
    reference_cost = cfg['fixedRp']+study['roundKm']/cfg['kmL']*cfg['rpL']+lot*(cfg['processRpM3']+cfg['opportunityRpM3'])
    benchmark = [[v*rate-reference_cost for v in energy] for rate in prices]
    rate = p.get('heat',prices[p['offer']])
    trials = [trial(p['roundKm'],rate,v) for v in energy]
    selected = trials[p['basis']]
    return dict(base,version=study['version'],inputs=dict(p,version=study['version']),study=study,
                benchmark=benchmark,trial=selected,useful=selected['useful'],trials=trials,
                custom='heat' in p or p['extra']!=0 or p['roundKm']!=study['roundKm'])
