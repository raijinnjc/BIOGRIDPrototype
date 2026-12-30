"""Isolated IEC essay experiments. No operational inputs or authorization."""
from math import isfinite

VERSION = 'IEC-2026.12'
# Month, inlet m³, COD kg/m³, net MWh. Handoff §8.5, rounded monthly values.
RSI = [
    ('Mei 2023',17285.49,71.43,1616.72),('Juni',16166.99,71.88,1522.64),
    ('Juli',16760,63.87,1470.48),('Agustus',6388,59.30,366.29),
    ('September',12983,50.75,1077.01),('Oktober',16856,68.93,1303.64),
    ('November',24210,42.21,1790.78),('Desember',20596,77.61,1465.41),
    ('Januari 2024',26012,72,1608.53),('Februari',27107,59,1868.30),
    ('Maret',26181,88.64,1949.80),('April',21946,94.74,1766.57)
]


def evaluate(p):
    bounds = dict(volume=(1590,2000), tss=(0,100000), road=(1,150),
                  heat=(0,2000), price=(0,50000), extra=(0,10000000))
    if not isinstance(p,dict) or p.keys()!=bounds.keys():
        raise ValueError('Periksa kelengkapan asumsi.')
    for k,(low,high) in bounds.items():
        if type(p[k]) not in (int,float) or not low<=p[k]<=high or not isfinite(p[k]):
            raise ValueError('Nilai di luar rentang.')
    x = p['volume']/30-53
    mix = (53*35340+x*p['tss'])/(53+x)
    dilution = 53*(35340-21000)/(21000-p['tss']) if p['tss']<21000 else None
    # One fixed 20 m³ shipment, assumed density 1 t/m³. No double counting shell sales.
    useful = 20*42.1*.8*.35*35.7*.8/3.6
    def trial(road,heat):
        diesel = 2*road/3
        freight = diesel*22477.50+650000
        value = useful*heat
        costs = freight+200000+p['extra']
        donor = 20*(p['price']-5000)
        receiver = value-freight-100000-p['extra']-20*p['price']
        return dict(road=road,heat=heat,diesel=diesel,transportCO2=diesel*10.18/3.785,
                    freight=freight,value=value,costs=costs,net=value-costs,donor=donor,
                    receiver=receiver,minimum=5000,maximum=5000+(value-costs)/20,
                    threshold=costs/useful,bilateral=min(donor,receiver)>=0)
    return dict(version=VERSION,inputs=p,actual='TUNDA',netEmissions=None,months=RSI,
                annual=sum(m[1] for m in RSI),reference=238000,headroom=x,mix=mix,
                dilution=dilution,useful=useful,trial=trial(p['road'],p['heat']),
                examples=[trial(15,300),trial(15,600),trial(20,600)])
