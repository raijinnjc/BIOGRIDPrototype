"""One hypothetical shipment plan, never an optimization across suppliers."""
import json
from decimal import Decimal, ROUND_CEILING
from scenarios import DEFAULT, ROOT, simulate

SITES = {r['id']: r for r in json.loads((ROOT/'web/facilities.json').read_text())['sites']}
COSTS = {'volume', 'payload', 'purchase', 'trip', 'handling', 'testing', 'processing',
         'donor', 'yield', 'process', 'machine', 'delivery', 'km', 'hours'}
ECONOMY = {'base_kwh', 'target_kwh', 'target_value_rp_kwh', 'surplus_value_rp_kwh'}
EXTRAS = ECONOMY | {'km_rate'}
OPTIONAL = {'km', 'hours', 'process', 'machine', 'delivery', 'trip'} | EXTRAS


def evaluate_pair(plan):
    required = COSTS | {'supplier', 'receiver', 'accepted'}
    if not isinstance(plan, dict) or not required <= plan.keys() <= required | EXTRAS:
        raise ValueError('Parameter tidak lengkap.')
    a, b = plan['supplier'], plan['receiver']
    if (type(a) is not str or type(b) is not str or a == b or
            'mill' not in SITES.get(a, {}).get('roles', []) or
            'plant' not in SITES.get(b, {}).get('roles', []) or plan['accepted'] is not True):
        raise ValueError('Pasangan atau persetujuan asumsi tidak valid.')
    for k in COSTS | EXTRAS:
        n = plan.get(k)
        if n is None and k in OPTIONAL:
            continue
        if type(n) not in (float, int) or not 0 <= n <= 1e9 or (n and n < 1e-8):
            raise ValueError('Nilai di luar batas.')
        if k in {'payload','volume','km','hours'} and n <= 0:
            raise ValueError('Besaran harus positif.')
    q = plan['volume']
    rate = plan.get('km_rate')
    flat_trip = plan['trip']
    if (flat_trip is None) == (rate is None) or (rate is not None and plan['km'] is None):
        raise ValueError('Pilih biaya per rit atau tarif per km dengan jarak satu arah.')
    transport = flat_trip if rate is None else 2 * plan['km'] * rate
    trip_unit = transport + plan['handling'] + plan['testing']
    # The analytical handoff uses original trip units and keeps tariff × distance in decimal.
    transport_decimal = Decimal(str(flat_trip)) if rate is None else (
        2 * Decimal(str(plan['km'])) * Decimal(str(rate))
    )
    trip_decimal = transport_decimal + Decimal(str(plan['handling'])) + Decimal(str(plan['testing']))

    def trip_count(volume):
        # Avoid an extra trip when the entered decimal volumes divide exactly.
        volume = Decimal(str(volume))
        payload = Decimal(str(plan['payload']))
        # Energy-derived volumes are floats. Ignore a final fraction below engine precision.
        ratio = volume / payload
        if volume != Decimal(str(q)):
            ratio = max(Decimal(0), (volume - Decimal('1e-7')) / payload)
        count = max(int(volume > 0), int(ratio.to_integral_value(rounding=ROUND_CEILING)))
        if count > 1_000_000_000:
            raise ValueError('Terlalu banyak perjalanan.')
        return count

    trips = trip_count(q)
    logistics = trips * trip_unit
    delivered = plan['purchase'] + logistics / q
    # Joint resource cost excludes the payment between the two parties.
    inputs = dict(DEFAULT, supply_cap_m3=q, admissible_m3=plan['process'],
                  machine_cap_kwh=plan['machine'], sale_cap_kwh=plan['delivery'],
                  cost_rp_m3=logistics/q + plan['processing'],
                  donor_opportunity_rp_m3=plan['donor'], yield_kwh_m3=plan['yield'])
    inputs.update({key: plan[key] for key in ECONOMY if plan.get(key) is not None})
    result = simulate(inputs)
    d = result['results']['D']
    volume = d['purchase_m3']
    extra = d['sale_kwh'] - result['results']['A']['sale_kwh']

    # Check the actual modeled volume against integer trips, without claiming a discrete optimum.
    chosen_trips = trip_count(volume)
    chosen_logistics = chosen_trips * trip_unit
    transfer = volume * plan['purchase']
    receiver_cost = chosen_logistics + volume * plan['processing'] + transfer
    receiver_net = d['increment_value_rp'] - receiver_cost
    supplier_net = transfer - volume * plan['donor']
    return dict(plan=plan, trips=trips, logistics_rp=logistics, delivered_rp_m3=delivered,
                additional_kwh=extra, transport_per_trip_rp=transport, fixed_trip_cost_rp=format(trip_decimal, 'f'), cost_per_kwh=receiver_cost/extra if extra > 0 else None,
                at_model_volume=dict(trips=chosen_trips, logistics_rp=chosen_logistics,
                                     receiver_net_rp=receiver_net, supplier_net_rp=supplier_net,
                                     joint_net_rp=receiver_net + supplier_net),
                scenario=result)
