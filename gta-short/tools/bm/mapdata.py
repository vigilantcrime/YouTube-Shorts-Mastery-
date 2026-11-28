"""mapdata.py NE_GEOJSON_DIR OUT.json — Natural Earth (public domain) layers for the Brink's-Mat Case Map,
projected to Web Mercator (0..1) and simplified per layer."""
import sys, json, math
from shapely.geometry import shape, box, mapping
from shapely.ops import transform
G, OUT = sys.argv[1].rstrip('/') + '/', sys.argv[2]
def merc(lon, lat, z=None):
    lat = max(-85, min(85, lat)); x = (lon + 180) / 360
    y = (1 - math.log(math.tan(math.radians(lat)) + 1 / math.cos(math.radians(lat))) / math.pi) / 2
    return (round(x, 7), round(y, 7))
def rings(geom):
    g = geom
    if g.is_empty: return []
    if g.geom_type == 'Polygon': polys = [g]
    elif g.geom_type == 'MultiPolygon': polys = list(g.geoms)
    elif g.geom_type == 'GeometryCollection': polys = [p for p in g.geoms if p.geom_type in ('Polygon',)]
    else: return []
    out = []
    for p in polys:
        out.append([list(merc(*c[:2])) for c in p.exterior.coords])
        for h in p.interiors: out.append([list(merc(*c[:2])) for c in h.coords])
    return out
def lines(geom):
    if geom.is_empty: return []
    ls = [geom] if geom.geom_type == 'LineString' else list(geom.geoms) if geom.geom_type == 'MultiLineString' else []
    return [[list(merc(*c[:2])) for c in l.coords] for l in ls if l.geom_type == 'LineString']
def load(n): return json.load(open(G + n))['features']
out = {}
# world (50m) for the global moves
out['world'] = [{'n': f['properties'].get('ADMIN') or f['properties'].get('NAME'), 'r': rings(shape(f['geometry']).simplify(0.04))} for f in load('ne_50m_admin_0_countries.geojson')]
# Europe detail (10m)
EU = box(-13, 34, 26, 62)
out['eu'] = []
for f in load('ne_10m_admin_0_countries.geojson'):
    g = shape(f['geometry'])
    if not g.intersects(EU): continue
    c = g.intersection(EU).simplify(0.004)
    out['eu'].append({'n': f['properties'].get('ADMIN'), 'a3': f['properties'].get('ADM0_A3'), 'r': rings(c)})
# Hong Kong (10m)
for f in load('ne_10m_admin_0_countries.geojson'):
    if f['properties'].get('ADM0_A3') == 'HKG': out['hk'] = rings(shape(f['geometry']).simplify(0.002))
# GB admin-1 in the south-east (counties, London boroughs)
SE = box(-2.6, 50.4, 2.2, 53.0)
LONDON = {'City','Westminster','Camden','Islington','Hackney','Tower Hamlets','Southwark','Lambeth','Wandsworth','Hammersmith and Fulham','Kensington and Chelsea',
          'Lewisham','Greenwich','Newham','Barking and Dagenham','Havering','Redbridge','Waltham Forest','Haringey','Enfield','Barnet','Harrow','Brent','Ealing',
          'Hillingdon','Hounslow','Richmond upon Thames','Kingston upon Thames','Merton','Sutton','Croydon','Bromley','Bexley'}
adm = []; lon_parts = []
for f in load('ne_10m_admin_1_states_provinces.geojson'):
    p = f['properties']
    if p.get('adm0_a3') != 'GBR': continue
    g = shape(f['geometry'])
    if not g.intersects(SE): continue
    adm.append({'n': p['name'], 'r': rings(g.intersection(SE).simplify(0.0015))})
    if p['name'] in LONDON: lon_parts.append(g)
out['adm1'] = adm
from shapely.ops import unary_union
out['london'] = rings(unary_union(lon_parts).buffer(0.0005).simplify(0.0015))
# roads in the south-east (motorways and main roads)
out['roads'] = []
for f in load('ne_10m_roads.geojson'):
    g = shape(f['geometry'])
    if not g.intersects(SE): continue
    p = f['properties']
    if p['type'] not in ('Major Highway', 'Secondary Highway'): continue
    out['roads'].append({'l': p.get('label'), 't': 1 if p['type'] == 'Major Highway' else 2, 'p': lines(g.intersection(SE).simplify(0.0008))})
# Thames
th = [shape(f['geometry']) for f in load('ne_10m_rivers_lake_centerlines.geojson') if f['properties'].get('name') == 'Thames']
out['thames'] = [l for g in th for l in lines(g.simplify(0.0008))]
# urban areas in the south-east
out['urban'] = []
for f in load('ne_10m_urban_areas.geojson'):
    g = shape(f['geometry'])
    if g.intersects(SE): out['urban'] += rings(g.intersection(SE).simplify(0.0012))
# airports
out['airports'] = [{'n': f['properties']['name'], 'p': merc(*f['geometry']['coordinates'])} for f in load('ne_10m_airports.geojson')
                   if f['properties']['name'] in ('London Heathrow', 'London Gatwick', 'London City', 'Hong Kong Int\'l', 'Zurich')]
json.dump(out, open(OUT, 'w'), separators=(',', ':'))
import os; print('bytes', os.path.getsize(OUT), {k: len(v) for k, v in out.items()})
