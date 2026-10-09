# visual-eval 独立复算：datong-wall proposal v02 + Overpass 角区扫描（VE-WA-06/07 处置核实）
import json, math, hashlib, sys
sys.stdout.reconfigure(encoding='utf-8')
BASE='data-expansion/parallel-20260917/site-wall/datong-wall/map-source-20261008/'
GEO='data-expansion/longrun-20260915/datong-wall/map-source/datong-wall-geo-20260916.json'
GC='data-expansion/longrun-20260915/datong-wall/map-source/map-geometry-check-20260916.json'

def h(p):
    return hashlib.sha256(open(p,'rb').read()).hexdigest()
def hav(a,b):
    R=6371000.0
    p1,p2=math.radians(a[1]),math.radians(b[1])
    dp=math.radians(b[1]-a[1]); dl=math.radians(b[0]-a[0])
    x=math.sin(dp/2)**2+math.cos(p1)*math.cos(p2)*math.sin(dl/2)**2
    return 2*R*math.asin(math.sqrt(x))
def pt_seg(p,a,b):
    # 等距圆柱局部投影米制
    lat0=math.radians(p[1]); kx=111195.0*math.cos(lat0); ky=111195.0
    ax,ay=(a[0]-p[0])*kx,(a[1]-p[1])*ky; bx,by=(b[0]-p[0])*kx,(b[1]-p[1])*ky
    dx,dy=bx-ax,by-ay; L2=dx*dx+dy*dy
    t=0 if L2==0 else max(0,min(1,-(ax*dx+ay*dy)/L2))
    return math.hypot(ax+t*dx,ay+t*dy)

CORNER=(113.3061037,40.0838959)  # 护城河拐点（§1）
OLD=(113.2996,40.0836)           # 旧锚点

print('== 1. 源文件与 proposal v02 meta 字段级绑定 ==')
print('geo sha256       :',h(GEO))
print('geometryCheck sha:',h(GC))
v2=json.load(open(BASE+'route-layout-proposal-20261008-v02.json',encoding='utf-8'))['datong-wall']
v1=json.load(open(BASE+'route-layout-proposal-20261008.json',encoding='utf-8'))['datong-wall']
guf=v2['meta'].get('geometryUnchangedFrom',{})
print('v02 meta.geometryUnchangedFrom:',json.dumps(guf,ensure_ascii=False))
print('v02 meta keys:',list(v2['meta'].keys()))
print('veFindingsDisposition:',json.dumps(v2['meta'].get('veFindingsDisposition'),ensure_ascii=False)[:300])

print()
print('== 2. v01<->v02 叶子级 diff ==')
diffs=[]
def walk(a,b,p=''):
    if isinstance(a,dict) and isinstance(b,dict):
        for k in set(a)|set(b):
            if k not in a: diffs.append((p+'/'+k,'<added>',b[k]))
            elif k not in b: diffs.append((p+'/'+k,a[k],'<removed>'))
            else: walk(a[k],b[k],p+'/'+k)
    elif isinstance(a,list) and isinstance(b,list):
        if a!=b: diffs.append((p,'list-diff',f'len {len(a)}->{len(b)}'))
    elif a!=b: diffs.append((p,a,b))
walk(v1,v2)
print('leaf diff count:',len(diffs))
for p,a,b in diffs: print(' ',p,'|',str(a)[:70],'->',str(b)[:70])
print('features equal:',v1.get('features')==v2.get('features'))
print('proposedRouteText equal:',v1.get('proposedRouteText')==v2.get('proposedRouteText'))
print('geoFit/bbox equal:',v1.get('geoFit')==v2.get('geoFit'),v1.get('bbox')==v2.get('bbox'))

print()
print('== 3. Overpass result.json 全要素扫描核实 ==')
import os
sz=os.path.getsize(BASE+'overpass-corner-20261008-result.json')
r=json.load(open(BASE+'overpass-corner-20261008-result.json',encoding='utf-8'))
els=r['elements']
print('bytes:',sz,'| osm_base:',r.get('osm3s',{}).get('timestamp_osm_base'),'| elements:',len(els))
named=[e for e in els if e.get('tags',{}).get('name')]
print('named:',len(named))
sus=[e for e in named if any(s in e['tags']['name'] for s in ['角楼','雁塔','文峰'])]
print('named 角楼/雁塔/文峰:',len(sus))
cw=[e for e in els if e.get('tags',{}).get('barrier')=='city_wall']
print('city_wall ways:',len(cw))
for e in cw:
    ns=e.get('nodes',[]); geo=e.get('geometry',[])
    lats=[g['lat'] for g in geo]; lons=[g['lon'] for g in geo]
    print('  way/%s nodes=%d lat %.6f-%.6f lon %.6f-%.6f'%(e['id'],len(ns),min(lats),max(lats),min(lons),max(lons)))
mm=[e for e in els if 'man_made' in e.get('tags',{})]
print('man_made elements:',len(mm))
# 250m 内要素（用 geometry 逐段最近点复算）
near=[]
for e in els:
    geo=e.get('geometry')
    if not geo:
        if e.get('lat'): geo=[{'lat':e['lat'],'lon':e['lon']}]
        else: continue
    pts=[(g['lon'],g['lat']) for g in geo]
    d=min(hav(CORNER,p) for p in pts)
    for i in range(len(pts)-1): d=min(d,pt_seg(CORNER,pts[i],pts[i+1]))
    if d<=250: near.append((round(d,1),e['id'],e.get('tags',{}).get('name'),e['type']))
near.sort()
print('within 250m of moat corner:')
for d,i,n,t in near: print('  %.1fm %s/%s name=%s'%(d,t,i,n))
# way/1313852568 几何
w=[e for e in els if e['type']=='way' and e['id']==1313852568]
if w:
    geo=[(g['lon'],g['lat']) for g in w[0]['geometry']]
    print('way/1313852568 nodes=%d lat %.6f-%.6f lon %.6f-%.6f'%(len(geo),min(p[1] for p in geo),max(p[1] for p in geo),min(p[0] for p in geo),max(p[0] for p in geo)))
    print('  endpoints dist to corner: %.1f / %.1f m'%(hav(CORNER,geo[0]),hav(CORNER,geo[-1])))

print()
print('== 4. VE-WA-07 均值口径复算（osm-way-866579420.json）==')
w=json.load(open(BASE+'osm-way-866579420.json',encoding='utf-8'))
way=[e for e in w['elements'] if e['type']=='way'][0]
nodes={e['id']:(e['lon'],e['lat']) for e in w['elements'] if e['type']=='node'}
ring=[nodes[i] for i in way['nodes']]
m8=(sum(p[0] for p in ring)/len(ring),sum(p[1] for p in ring)/len(ring))
uniq=ring[:-1] if ring[0]==ring[-1] else ring
m7=(sum(p[0] for p in uniq)/len(uniq),sum(p[1] for p in uniq)/len(uniq))
print('8-node mean : (%.7f, %.7f)'%(m8[1],m8[0]))
print('7-uniq mean : (%.7f, %.7f)'%(m7[1],m7[0]))
print('mean dist 8<->7: %.2f m'%hav(m8,m7))
print('8-node -> corner: %.1f m | -> old anchor: %.1f m'%(hav(m8,CORNER),hav(m8,OLD)))
print('7-uniq -> corner: %.1f m | -> old anchor: %.1f m'%(hav(m7,CORNER),hav(m7,OLD)))
lats=[p[1] for p in uniq]; lons=[p[0] for p in uniq]
print('bbox lat %.7f-%.7f lon %.7f-%.7f'%(min(lats),max(lats),min(lons),max(lons)))
print('tags:',way.get('tags'))

print()
print('== 5. retry1 html 是否504错误页 ==')
t=open(BASE+'overpass-corner-20261008-post-504-retry1.html',encoding='utf-8',errors='replace').read()
print('bytes:',len(t),'| contains 504:',('504' in t),'| snippet:',t[:160].replace(chr(10),' '))
