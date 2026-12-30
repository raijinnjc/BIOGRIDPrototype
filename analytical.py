"""R06 scenario evaluator. Amounts are decimal; presentation is a separate concern."""
from decimal import Decimal, ROUND_CEILING, localcontext
import re

SCHEMA = 'biogrid.route/1'
VERSION = 'r06.1'
ZERO = Decimal(0)
ONE = Decimal(1)
DISPATCH = ('generated', 'releasable', 'loading_limit')
PRODUCTION = ('process_capacity', 'generator_headroom_gross', 'export_headroom',
              'primary_billable_cap', 'surplus_billable_cap')
VECTORS = DISPATCH + ('arrival_capacity',) + PRODUCTION
SCALARS = ('gross_yield', 'own_use', 'quality_volume_factor', 'transit_windows', 'lag_windows',
           'primary_rate', 'surplus_rate', 'cash_fraction', 'own_site_value', 'donor_cost',
           'donor_avoided', 'receiver_cost', 'fixed_trip_cost', 'payload', 'transfer_price')
PERMISSIONS = {'VERIFIED_ALLOWED', 'VERIFIED_BLOCKED', 'UNKNOWN', 'ASSUMED_FOR_SCENARIO'}
EVIDENCE = {'PUBLISHED_HISTORICAL_DATA', 'RECONSTRUCTED_DATA', 'HYPOTHETICAL_SCENARIO',
            'UNVERIFIED_PARAMETER', 'VERIFIED_FOR_WINDOW'}
UNITS = {'volume': 'm³ per jendela', 'energy': 'kWh per jendela', 'money': 'Rp',
         'unit_price': 'Rp/m³', 'energy_price': 'Rp/kWh', 'trip_cost': 'Rp/rit'}


def quantity(value, field):
    if value is None:
        return None
    if type(value) not in (int, float, str) or (
        isinstance(value, str) and not re.fullmatch(r'-?\d{1,13}(?:\.\d{1,24})?', value)
    ):
        raise ValueError(f'{field}: gunakan angka desimal yang valid.')
    number = Decimal(str(value))
    precision = 24 if field == 'fixed_trip_cost' else 12
    if not number.is_finite() or number.as_tuple().exponent < -precision:
        raise ValueError(f'{field}: maksimal {precision} angka pecahan.')
    if number < 0 or number > 10 ** 12:
        raise ValueError(f'{field}: gunakan nilai dari 0 hingga 10¹².')
    return number


def validate(scenario):
    if not isinstance(scenario, dict) or (
        scenario.get('schema_version'), scenario.get('model_version')
    ) != (SCHEMA, VERSION):
        raise ValueError('Versi skenario analitis tidak didukung. Gunakan mode tahunan untuk ekspor lama.')
    if scenario.get('scenario_type') not in ('anonymous_research', 'facility_context'):
        raise ValueError('Jenis skenario tidak valid.')
    if not isinstance(scenario.get('scenario_id'), str) or not scenario['scenario_id'].strip():
        raise ValueError('Identitas skenario wajib tersedia.')
    if scenario.get('units') != UNITS:
        raise ValueError('Satuan analitis berbeda dari kontrak skenario.')
    profiles = scenario.get('profiles')
    logistics = profiles.get('logistics') if isinstance(profiles, dict) else None
    if (not isinstance(logistics, dict) or
        any(key not in profiles for key in ('donor', 'receiver')) or
        not isinstance(scenario.get('assumptions'), list) or
        not all(isinstance(item, str) for item in scenario['assumptions'])):
        raise ValueError('Profil, logistik dan asumsi wajib tersedia.')
    for key in ('donor', 'receiver'):
        profile = profiles[key]
        if profile is not None and (not isinstance(profile, dict) or
           not all(isinstance(profile.get(field), str) for field in ('id', 'name')) or
           profile.get('observed') is not None and not isinstance(profile['observed'], str)):
            raise ValueError(f'Profil {key} tidak valid.')
    if scenario['scenario_type'] == 'facility_context' and any(profiles[k] is None for k in ('donor', 'receiver')):
        raise ValueError('Konteks fasilitas memerlukan dua identitas sumber.')
    for key in ('road_km', 'travel_hours'):
        quantity(logistics.get(key), key)
    windows = scenario.get('windows')
    if (not isinstance(windows, list) or not 1 <= len(windows) <= 24 or
        any(not isinstance(label, str) or not label.strip() for label in windows) or
        len(set(windows)) != len(windows)):
        raise ValueError('Gunakan 1–24 jendela setara dan label unik.')
    raw = scenario.get('parameters')
    if not isinstance(raw, dict) or set(raw) != set(VECTORS + SCALARS):
        raise ValueError('Kelengkapan kolom parameter analitis tidak sesuai versi skenario.')
    evidence = scenario.get('evidence')
    fields = set(raw) | {'proposed_lot', 'route_clearance'}
    if not isinstance(evidence, dict) or set(evidence) != fields:
        raise ValueError('Status bukti wajib tersedia untuk tiap parameter material.')
    for field, record in evidence.items():
        if (not isinstance(record, dict) or not isinstance(record.get('status'), str)
            or record['status'] not in EVIDENCE or not isinstance(record.get('source'), str)
            or not record['source'].strip()):
            raise ValueError(f'Status dan sumber bukti tidak valid: {field}.')
    clearance = scenario.get('route_clearance')
    if not isinstance(clearance, str) or clearance not in PERMISSIONS:
        raise ValueError('Status izin harus dinyatakan secara eksplisit.')
    if clearance == 'UNKNOWN' and evidence['route_clearance']['status'] != 'UNVERIFIED_PARAMETER':
        raise ValueError('Izin yang belum diketahui perlu status bukti belum terverifikasi.')
    if clearance == 'ASSUMED_FOR_SCENARIO' and evidence['route_clearance']['status'] != 'HYPOTHETICAL_SCENARIO':
        raise ValueError('Izin asumsi perlu bukti berlabel skenario hipotetis.')
    if clearance.startswith('VERIFIED_') and evidence['route_clearance']['status'] != 'VERIFIED_FOR_WINDOW':
        raise ValueError('Status izin terverifikasi memerlukan bukti untuk jendela yang sama.')
    consent = scenario.get('assumption_consent')
    if type(consent) is not bool:
        raise ValueError('Persetujuan asumsi wajib bernilai boolean.')
    p = {key: quantity(raw[key], key) for key in SCALARS}
    for key in ('transit_windows', 'lag_windows'):
        if p[key] is not None and (p[key] != int(p[key]) or p[key] >= len(windows)):
            raise ValueError(f'{key}: pergeseran harus bilangan bulat dalam cakupan jendela.')
    proposal = scenario.get('proposed_lot')
    if not isinstance(proposal, list) or not 1 <= len(proposal) <= len(windows):
        raise ValueError('Ajukan volume untuk setiap jendela pengiriman.')
    proposed = [quantity(item, 'proposed_lot') for item in proposal]
    if p['payload'] == 0:
        raise ValueError('Kapasitas per rit harus lebih besar dari nol.')
    if any(p[k] is not None and p[k] > ONE for k in ('cash_fraction', 'quality_volume_factor')):
        raise ValueError('Fraksi harus berada di antara 0 dan 1.')
    if p['own_use'] is not None and p['gross_yield'] is not None and p['own_use'] > p['gross_yield']:
        raise ValueError('Energi sendiri melebihi rendemen bruto.')
    shift, lag = p['transit_windows'], p['lag_windows']
    if shift is not None and lag is not None and len(proposed) + shift + lag > len(windows):
        raise ValueError('Tambahkan jendela hingga seluruh produksi tercakup.')
    for key in VECTORS:
        values = raw[key]
        if not isinstance(values, list) or len(values) != (len(proposed) if key in DISPATCH else len(windows)):
            raise ValueError(f'{key}: panjang daftar tidak sesuai jendela.')
        p[key] = [quantity(item, key) for item in values]
    for key, value in (p | {'proposed_lot': proposed}).items():
        if (value is None or isinstance(value, list) and None in value) and evidence[key]['status'] != 'UNVERIFIED_PARAMETER':
            raise ValueError(f'{key}: tandai parameter kosong sebagai belum terverifikasi.')
    return p, proposed


def physical_limits(p, dispatch):
    arrival = dispatch + int(p['transit_windows'])
    production = arrival + int(p['lag_windows'])
    supply = p['releasable'][dispatch]
    limits = {'generated': p['generated'][dispatch], 'releasable': supply,
              'loading': p['loading_limit'][dispatch], 'quality': supply * p['quality_volume_factor'],
              'receiving': p['arrival_capacity'][arrival], 'process': p['process_capacity'][production]}
    return arrival, production, limits


def window_output(p, quantity_m3, t):
    arrival, production, limits = physical_limits(p, t)
    q = quantity_m3
    gross = min(q * p['gross_yield'], p['generator_headroom_gross'][production])
    own = min(q * p['own_use'], gross)
    net = gross - own
    exported = min(net, p['export_headroom'][production])
    primary = min(exported, p['primary_billable_cap'][production])
    surplus = min(exported - primary, p['surplus_billable_cap'][production])
    billed = primary + surplus
    bill = primary * p['primary_rate'] + surplus * p['surplus_rate']
    cash = bill * p['cash_fraction']
    trips = int((q / p['payload']).to_integral_value(rounding=ROUND_CEILING))
    transport = trips * p['fixed_trip_cost']
    donor_cost = q * (p['own_site_value'] + p['donor_cost'] - p['donor_avoided'])
    receiver_cost = transport + q * p['receiver_cost']
    return dict(dispatch=t, arrival=arrival, production=production, volume=q,
                physical_max=min(limits.values()), limits=limits, gross=gross, own=own, net=net,
                exported=exported, billed=billed, bill_rp=bill, cash_rp=cash, trips=trips,
                transport=transport, donor_cost=donor_cost, receiver_cost=receiver_cost,
                joint_net_rp=cash - receiver_cost - donor_cost)


def lot(p, proposal, maxima):
    if any(q > cap for q, cap in zip(proposal, maxima)):
        return {'status': 'PHYSICALLY_UNFULFILLED', 'evaluated_m3': ZERO, 'results': None}
    rows = [window_output(p, q, t) for t, q in enumerate(proposal)]
    totals = {key: sum(row[key] for row in rows) for key in (
        'volume', 'gross', 'own', 'net', 'exported', 'billed', 'bill_rp', 'cash_rp', 'trips',
        'transport', 'donor_cost', 'receiver_cost', 'joint_net_rp')}
    q = totals['volume']
    if not q:
        return dict(status='NO_VOLUME', evaluated_m3=q, results=totals, windows=rows,
                    offer={'status': 'NOT_APPLICABLE'})
    joint = totals['joint_net_rp']
    donor_floor = totals['donor_cost'] / q
    receiver_ceiling = (totals['cash_rp'] - totals['receiver_cost']) / q
    # Nonnegative offer prices are supported. The economic floor may nevertheless be negative.
    lower = max(ZERO, donor_floor)
    possible = receiver_ceiling >= lower
    price = p['transfer_price']
    offer = {'status': 'UNKNOWN' if price is None else 'OUTSIDE_INTERVAL',
             'price': price, 'min_price': donor_floor, 'max_price': receiver_ceiling,
             'interval': [lower, receiver_ceiling] if possible else None}
    if price is not None:
        donor_net = q * price - totals['donor_cost']
        receiver_net = joint - donor_net
        offer.update(donor_net_rp=donor_net, receiver_net_rp=receiver_net)
        if min(donor_net, receiver_net) >= ZERO:
            offer['status'] = 'WITHIN_INTERVAL'
    status = 'NEGATIVE' if joint < ZERO else 'BREAK_EVEN' if joint == ZERO else 'POSITIVE'
    return dict(status=status, evaluated_m3=q, results=totals, windows=rows, offer=offer)


def frontier(p, cap, dispatch):
    # Display a bounded grid, with samples at and just above truck boundaries when practical.
    step = max(ONE, (cap / 125).to_integral_value(rounding=ROUND_CEILING))
    points = {ZERO, cap} | {step * n for n in range(1, int(cap / step) + 1)}
    if cap / p['payload'] <= 30:
        for n in range(1, int(cap / p['payload']) + 1):
            boundary = p['payload'] * n
            points.add(boundary)
            if boundary < cap:
                points.add(min(cap, boundary + min(ONE, p['payload'] / 10)))
    return [window_output(p, q, dispatch) for q in sorted(points)]


def evaluate(scenario, dispatch=0):
    with localcontext() as context:
        context.prec = 72
        p, proposed = validate(scenario)
        if type(dispatch) is not int or not 0 <= dispatch < len(proposed):
            raise ValueError('Pilih jendela pengiriman yang tersedia.')
        clearance = scenario['route_clearance']
        missing = sorted(key for key, value in (p | {'proposed_lot': proposed}).items()
                         if key != 'transfer_price' and
                         (value is None or isinstance(value, list) and None in value))
        evidence = {'status': scenario['scenario_type'], 'clearance': clearance,
                    'implementation_verified': False, 'missing': missing}
        result = dict(evidence=evidence, route={'status': 'INSUFFICIENT_INPUT'},
                      lot={'status': 'NOT_EVALUATED'}, alternative=None, frontier=None)
        if clearance == 'VERIFIED_BLOCKED':
            result['route']['status'] = 'BLOCKED'
        elif not scenario['assumption_consent'] and (clearance != 'VERIFIED_ALLOWED' or
                any(record['status'] != 'VERIFIED_FOR_WINDOW' for key, record in scenario['evidence'].items()
                    if key != 'transfer_price')):
            result['route']['status'] = 'ASSUMPTION_CONSENT_REQUIRED'
        elif not missing:
            windows = [physical_limits(p, t) for t in range(len(proposed))]
            maxima = [min(limits.values()) for _, _, limits in windows]
            clipped = [min(q, cap) for q, cap in zip(proposed, maxima)]
            evaluated = lot(p, proposed, maxima)
            if clipped != proposed:
                result['alternative'] = lot(p, clipped, maxima)
            result['lot'] = evaluated | {
                'proposed_m3': sum(proposed), 'physical_max_m3': sum(maxima),
                'unacceptable_m3': sum(q - a for q, a in zip(proposed, clipped)),
                'compatibility': [dict(dispatch=t, arrival=arr, production=prod,
                                       proposed=proposed[t], compatible=clipped[t], limits=limits)
                                  for t, (arr, prod, limits) in enumerate(windows)]}
            grid = frontier(p, maxima[dispatch], dispatch)
            witnessed = any(row['joint_net_rp'] > ZERO and row['cash_rp'] >= row['receiver_cost']
                            for row in grid) or bool(
                evaluated.get('offer', {}).get('interval') and evaluated['status'] == 'POSITIVE')
            route_status = 'POSITIVE_SAMPLE' if witnessed else 'NO_POSITIVE_SAMPLE'
            if not any(maxima):
                route_status = 'NO_PHYSICAL_OVERLAP'
            result['route'] = {'status': route_status, 'scope': 'selected_dispatch_grid_and_proposed_lot'}
            result['frontier'] = {'dispatch': dispatch, 'samples': grid}
        return result


def encode_decimal(value):
    if isinstance(value, Decimal):
        return format(value, 'f')
    raise TypeError('Expected Decimal.')
