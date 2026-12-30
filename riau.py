"""R07. One candidate, one dispatch window. All volumes per selected period."""
import json
from math import ceil, floor
from decimal import Decimal, ROUND_CEILING
from pathlib import Path

ROOT = Path(__file__).resolve().parent
REGISTRY = json.loads((ROOT/'web/riau.json').read_text())
VERSION = REGISTRY['version']
PERIODS = {'day':24, 'week':168, 'year':8760}
GROUPS = {
    'Kebutuhan penerima': [
        ('required','Kebutuhan umpan total','m³',40), ('internal','Umpan internal kompatibel','m³',0),
        ('ready','Mesin atau boiler siap','0/1',1), ('reactor','Batas reaktor total','m³',40),
        ('hydraulic','Batas waktu tinggal total','m³',40), ('organic','Beban organik maksimum','kg COD',2000),
        ('gasLimit','Batas penanganan gas setara','m³ POME',40), ('effluent','Batas pengolahan residu total','m³',40)],
    'Pasokan dan mutu': [
        ('produced','POME mentah','m³',55), ('committed','Kebutuhan lokal','m³',0),
        ('available','Volume dilepas asal','m³',55), ('cod','COD umpan setara','mg/L',50000),
        ('minimum','COD minimum','mg/L',30000), ('maximum','COD maksimum','mg/L',60000),
        ('quality','Mutu lain sesuai','0/1',1), ('permit','Izin dan persyaratan terpenuhi','0/1',1)],
    'Perjalanan dan waktu sejak awal periode': [
        ('road','Jarak jalan asumsi','km',15), ('dispatch','Muatan tersedia dan berangkat','jam',1),
        ('travel','Waktu jalan satu arah','jam',1), ('handlingTime','Muat dan bongkar','jam',1),
        ('lag','Jeda proses','jam',0), ('start','Mulai penerimaan','jam',3), ('end','Tutup penerimaan','jam',18),
        ('storage','Kapasitas simpan','m³',0), ('hold','Lama simpan maksimum','jam',0),
        ('loss','Susut volume','%',0), ('payload','Muatan efektif','m³/rit',20),
        ('trips','Rit tersedia dalam jendela','rit',5), ('trip','Biaya pulang pergi','Rp/rit',350000)],
    'Nilai dan biaya': [
        ('lot','Lot tetap B','m³',21), ('price','Harga pengalihan','Rp/m³',7000),
        ('opportunity','Peluang donor','Rp/m³',4000), ('avoided','Biaya asal dihindari','Rp/m³',0),
        ('process','Biaya proses penerima','Rp/m³ diterima',2500), ('handling','Penanganan','Rp/rit',0),
        ('testing','Uji kualitas','Rp/rit',0), ('fixed','Biaya tetap tambahan','Rp',0),
        ('modification','Modifikasi teralokasi','Rp',0), ('local','Manfaat bersih alternatif lokal terbaik','Rp',0)],
    'Panas boiler':[
        ('gas','Biogas','Nm³/m³',10), ('methane','Fraksi metana','%',60),
        ('lhv','Kalor bawah CH₄','MJ/Nm³',35), ('efficiency','Efisiensi boiler gas','%',80),
        ('heat','Sisa kebutuhan panas','MJ',16800), ('shell','Konsumsi cangkang tergantikan','kg',2000),
        ('shellLhv','Kalor bawah cangkang','MJ/kg',14), ('shellEff','Efisiensi cangkang','%',60),
        ('value','Nilai cangkang','Rp/kg',1500)],
    'Listrik':[
        ('gross','Produksi bruto','kWh/m³',65), ('aux','Beban bantu','kWh/m³',5),
        ('onsite','Kebutuhan sendiri','kWh',0), ('onsitePrice','Nilai internal','Rp/kWh',750),
        ('export','Batas ekspor','kWh',9000), ('accepted','Batas diterima','kWh',9000),
        ('billing','Batas tertagih','kWh',9000), ('target','Target tagih','kWh',7500),
        ('value','Nilai hingga target','Rp/kWh',750), ('surplus','Nilai lebih','Rp/kWh',0)],
    'Emisi tambahan untuk lot yang sama':[
        ('donorBase','Acuan asal','kg CO₂e/m³',8), ('receiverBase','Acuan penerima','kg CO₂e/m³',2),
        ('donorProject','Proyek asal','kg CO₂e/m³',1), ('receiverProject','Proyek penerima','kg CO₂e/m³',2),
        ('residual','Residu','kg CO₂e/m³',1), ('storageEmission','Penyimpanan','kg CO₂e/m³',0),
        ('leak','Kebocoran terpisah','kg CO₂e/m³',1), ('transport','Angkutan','kg CO₂e/rit',10)]
}
ELECTRIC = dict(required=125,reactor=125,hydraulic=125,organic=6250,gasLimit=125,effluent=125,
                produced=125,available=125,payload=25,trip=600000,price=12500,process=8000,opportunity=12000,lot=100)
BASELINES = ['Kolam terbuka','Penangkapan metana','Flare','Energi lokal']


def schema(tech):
    exclude = 'Listrik' if tech=='heat' else 'Panas boiler'
    return {group: fields for group,fields in GROUPS.items() if group!=exclude}


def scenario(case, mode, period):
    group = REGISTRY['network'] if case in REGISTRY['network']['cases'] else REGISTRY
    if case not in group['cases'] or mode not in ('research','simulation') or period not in PERIODS:
        raise ValueError('Kasus, mode atau periode tidak dikenal.')
    donor,receiver,tech = group['cases'][case]
    fields = [field for group in schema(tech).values() for field in group]
    values = {k:v for k,_,_,v in fields}
    if tech=='electric':
        values.update(ELECTRIC)
    research = mode=='research'
    return dict(version=VERSION,case=case,mode=mode,period=period,technology=tech,
                donor=donor,receiver=receiver,name='Kandidat '+case if research else 'Simulasi '+case,
                baseline=None if research else BASELINES[0],internalGroup=False,
                evidence='unverified_hypothesis' if research else 'simulation_assumption',
                sources={s['id']:s['sources'] for s in group['sites'] if s['id'] in (donor,receiver)},
                units={k:u for k,_,u,_ in fields},inputs=dict.fromkeys(values) if research else values)


def validate(s):
    if not isinstance(s,dict) or not all(isinstance(s.get(k),str) for k in ('case','mode','period','name')):
        raise ValueError('Berkas R07 tidak lengkap.')
    ref = scenario(s['case'],s['mode'],s['period'])
    editable = {'name','inputs','baseline','internalGroup'}
    if (s.keys()!=ref.keys() or any(s[k]!=ref[k] for k in ref.keys()-editable)
            or not isinstance(s['inputs'],dict) or s['inputs'].keys()!=ref['inputs'].keys()
            or type(s['internalGroup']) is not bool or len(s['name'])>100 or not s['name'].strip()
            or s['baseline'] not in [None,*BASELINES]):
        raise ValueError('Periksa versi R07, satuan, periode dan asal data.')
    if s['mode']=='research' and (s['inputs']!=ref['inputs'] or s['baseline'] is not None):
        raise ValueError('Data aktual memerlukan verifikasi. Gunakan mode simulasi.')
    for key,v in s['inputs'].items():
        if v is None:
            continue
        unit=s['units'][key]
        if (type(v) not in (float,int) or not 0<=v<=1e10 or (0<v<1e-6)
                or (unit=='%' and v>100) or (unit=='0/1' and v not in (0,1))
                or (key=='trips' and (v!=int(v) or v>10000))
                or (unit=='jam' and v>PERIODS[s['period']])
                or (key in ('payload','shellEff','shellLhv') and not v)):
            raise ValueError('Di luar batas atau satuan salah: '+key)


def energy(p, q):
    if 'gas' in p:
        gas=q*p['gas']
        heat=gas*p['methane']/100*p['lhv']*p['efficiency']/100
        per_kg=p['shellLhv']*p['shellEff']/100
        useful=min(heat,p['heat'],p['shell']*per_kg)
        return dict(gas=gas,useful=useful,unused=heat-useful,shell=useful/per_kg,value=useful/per_kg*p['value'])
    gross=q*p['gross']
    net=gross-q*p['aux']
    own=min(net,p['onsite'])
    sent=min(net-own,p['export'])
    accepted=min(sent,p['accepted'])
    paid=min(accepted,p['billing'])
    value=own*p['onsitePrice']+min(paid,p['target'])*p['value']+max(0,paid-p['target'])*p['surplus']
    return dict(gross=gross,net=net,onsite=own,export=sent,accepted=accepted,billable=paid,
                useful=own+accepted,unused=net-own-accepted,value=value)


def lot(p,q):
    trips=int((Decimal(str(q))/Decimal(str(p['payload']))).to_integral_value(rounding=ROUND_CEILING))
    received=q*(1-p['loss']/100)
    flow=energy(p,received)
    costs=trips*(p['trip']+p['handling']+p['testing'])+received*p['process']
    if q:
        costs+=p['fixed']+p['modification']
    low=p['opportunity']-p['avoided']
    pool=flow['value']-costs
    baseline=q*(p['donorBase']+p['receiverBase'])
    project=q*sum(p[k] for k in ('donorProject','receiverProject','storageEmission','residual','leak'))+trips*p['transport']
    return dict(volume=q,trips=trips,received=received,flow=flow,cost=costs,
                minimum=low if q else None,maximum=pool/q if q else None,
                donor=q*(p['price']-low),receiver=pool-q*p['price'],joint=pool-q*low,
                baseline=baseline,project=project,avoided=baseline-project)


def evaluate(s):
    validate(s)
    p=s['inputs']
    groups=schema(s['technology'])
    missing=[label for fields in groups.values() for k,label,_,_ in fields if p[k] is None]
    if s['baseline'] is None:
        missing.append('Jalur pengolahan asal')
    result=dict(status='TUNDA',actual='TUNDA',missing=missing,total=len(p)+1,
                reason='Data operasional berpasangan belum lengkap.',action='Minta catatan umpan, mutu, jam operasi, biaya, izin dan emisi untuk periode yang sama.',
                demand=None,supply=None,preferred=None)
    result['gaps'] = {
        group: [label for k,label,_,_ in fields if p[k] is None]
        for group,fields in groups.items() if any(p[k] is None for k,_,_,_ in fields)
    }
    if missing:
        return result
    if p['minimum']>p['maximum'] or p['start']>p['end'] or p.get('aux',0)>p.get('gross',0):
        raise ValueError('Periksa rentang COD, waktu dan beban bantu.')
    supply=min(p['available'],max(0,p['produced']-p['committed']))
    limits={'Umpan yang diperlukan':p['required'],'Reaktor':p['reactor'],'Waktu tinggal':p['hydraulic'],
            'Beban organik':p['organic']*1000/p['cod'] if p['cod'] else 0,
            'Penanganan gas':p['gasLimit'],'Residu':p['effluent']}
    if 'gas' in p:
        unit=p['gas']*p['methane']/100*p['lhv']*p['efficiency']/100
        usable=min(p['heat'],p['shell']*p['shellLhv']*p['shellEff']/100)
    else:
        unit=p['gross']-p['aux']
        usable=p['onsite']+min(p['export'],p['accepted'])
    limits['Kebutuhan energi berguna']=p['internal']+(usable/unit if unit else 0)
    demand=p['ready']*max(0,min(limits.values())-p['internal'])
    arrival=p['dispatch']+p['travel']+p['handlingTime']
    processing=max(p['start'],arrival)+p['lag']
    wait=max(0,p['start']-arrival)
    ratio=1-p['loss']/100
    target=demand/ratio if ratio else 0
    bounds={'Pasokan':supply,'Rit tersedia':p['payload']*p['trips'],'Kebutuhan efektif':target}
    if wait:
        bounds['Penyimpanan']=p['storage']
    cap=min(bounds.values())
    block=None
    if not p['permit']:
        block='Persyaratan izin gagal'
    elif not p['quality'] or not p['minimum']<=p['cod']<=p['maximum']:
        block='Mutu atau COD tidak sesuai'
    elif processing>p['end'] or wait>p['hold'] or (wait and not p['storage']):
        block='Jendela proses dan simpan tidak cocok'
    if block:
        cap=0
    binding=min(bounds,key=bounds.get)
    cause=min(limits,key=limits.get)
    if not usable or not unit:
        cause='Tidak ada energi berguna tambahan'
    elif demand==0 and p['internal']>=p['required']:
        cause='Umpan internal mencukupi'
    if not p['ready']:
        cause='Peralatan berhenti'
    result.update(demand=demand,supply=supply,capacity=cap,arrival=arrival,processing=processing,
                  binding=block or binding,diagnosis=cause,unitValue=energy(p,min(1,demand))['value']/min(1,demand) if demand else 0)
    def assess(q):
        if q>cap:
            return dict(volume=q,status='TOLAK',reason=block or binding)
        row=lot(p,q)
        reason=None
        if q and min(row['donor'],row['receiver']) < -1e-7:
            reason='Tawaran merugikan salah satu pihak'
        elif q and row['avoided']<=0:
            reason='Mitigasi tambahan tidak positif'
        elif q and row['flow']['value']<=0:
            reason='Energi tambahan tidak bernilai'
        row.update(status='TOLAK' if reason else 'LAYAK DIKAJI' if q else 'NO TRANSFER',
                   reason=reason,deficit=max(0,demand-row['received']))
        return row
    # Whole m³ plus exact trip endpoints, physical endpoint and commercial kinks.
    if cap>10000:
        raise ValueError('Batas enumerasi 10.000 m³ per jendela. Pilih jendela lebih kecil.')
    points=set(range(floor(cap)+1))|{cap}
    for n in range(1,int(p['trips'])+1):
        edge=float(n*Decimal(str(p['payload'])))
        if edge>cap:
            break
        points.update((edge,min(cap,edge+1)))
    if unit and ratio and 'gross' in p:
        for k in (0,p['target'],p['billing']):
            points.add(min(cap,(p['onsite']+k)/unit/ratio))
    if p['lot']<=cap:
        points.add(p['lot'])
    rows=[assess(q) for q in sorted(points)]
    best=max((r for r in rows if r['status']!='TOLAK'),key=lambda r:r['joint'])
    if best['joint']<=p['local']:
        best=rows[0]
    chosen=best['volume']
    reason=block or ('Periksa '+cause if not demand else 'Pasokan tidak tersedia' if not supply else
        'Nilai bersih terbaik setelah penyaringan' if chosen else 'Alternatif lokal atau tanpa transfer lebih baik atau setara')
    status='LAYAK DIKAJI' if chosen else 'TOLAK' if block else 'NO TRANSFER'
    if not chosen and not block and cap>0:
        positive=[row for row in rows if row['volume']>0]
        if max(row['joint'] for row in positive)<=p['local']:
            reason='Alternatif lokal atau tanpa transfer lebih baik atau setara'
        elif all(row['avoided']<=0 for row in positive):
            reason='Mitigasi bersih gagal pada seluruh lot positif yang diuji'
        elif all(row['flow']['value']<=0 for row in positive):
            reason='Energi tidak dapat dimanfaatkan atau ditagih'
        elif all(row['status']=='TOLAK' for row in positive):
            reason='Tidak ada lot yang lolos syarat kedua pihak dan emisi'
        if reason.startswith(('Mitigasi','Tidak ada lot')):
            status='TOLAK'
    comparison=[rows[0],assess(p['lot']),assess(target) if ratio else dict(volume=None,status='TOLAK',reason='Susut total'),best]
    sample=rows[::max(1,ceil(len(rows)/250))]
    if sample[-1]!=rows[-1]:
        sample.append(rows[-1])
    fixed=comparison[1]
    if fixed.get('minimum') is not None:
        result['sensitivityLot']=fixed['volume']
        prices=sorted({fixed['minimum'],p['price'],fixed['maximum']})
        result['priceTest']=[]
        for price in prices:
            trial=lot(dict(p,price=price),p['lot'])
            result['priceTest'].append([price,trial['donor'],trial['receiver'],trial['joint']])
        result['sensitivity']=[]
        for trip in (p['trip'],p['trip']*1.5):
            for value in (p['value']*.8,p['value'],p['value']*1.2):
                trial=lot(dict(p,trip=trip,value=value),p['lot'])
                result['sensitivity'].append([trip,value,trial['joint']])
    result['compatible']=bool(not block and cap>0)
    result['potential']=energy(p,cap*ratio)
    result.update(status=status,reason=reason,preferred=chosen,strategies=comparison,
                  action='Verifikasi kondisi lapangan dan persetujuan kedua pihak.' if chosen else 'Periksa kendala internal dan alternatif lokal.',
                  curve=[[r['volume'],r['joint'],r['trips']] for r in sample])
    return result


if __name__ == '__main__':
    templates = {
        key: {mode: scenario(key, mode, 'day') for mode in ('research', 'simulation')}
        for key in REGISTRY['cases'] | REGISTRY['network']['cases']
    }
    fields = dict(groups=GROUPS, baselines=BASELINES, templates=templates)
    (ROOT/'web/r07-fields.json').write_text(json.dumps(fields,ensure_ascii=False,indent=2))
    for key in REGISTRY['cases']:
        path = ROOT/'docs/R07'/f'example-{key}.json'
        path.write_text(json.dumps(templates[key]['simulation'],ensure_ascii=False,indent=2))
