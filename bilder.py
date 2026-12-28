import io,json,os,re,time,sys,requests
from PIL import Image,ImageOps,ImageFilter
Image.MAX_IMAGE_PIXELS=200_000_000
API='https://commons.wikimedia.org/w/api.php'
S=requests.Session()
S.headers['User-Agent']=f"Wallora/1.0 (https://github.com/{os.getenv('GITHUB_REPOSITORY','wallora/app')}) python-requests"
# Reihenfolge wie CATS in app.js
Q=[['video game controller neon','arcade machines neon','gaming computer rgb'],
['sports car','classic car','supercar'],['forest sunlight','waterfall','autumn forest'],
['mountain lake landscape','desert dunes','coast sunset'],['nebula','galaxy Hubble','Earth from orbit'],
['modern architecture','skyscraper night','spiral staircase'],['minimalist photography','single tree snow','white wall shadow'],
['city night dark','milky way night sky','black background flower'],['anime style illustration','manga style artwork','cherry blossom Japan'],
['circuit board macro','server room','robot'],['abstract art','fractal','paint macro colorful'],['wildlife lion','eagle flying','fox portrait']]

def get(url,**kw):
    for i in range(5):
        time.sleep(1.5)
        r=S.get(url,timeout=120,**kw)
        if r.status_code!=429: r.raise_for_status(); return r
        time.sleep(int(r.headers.get('Retry-After',30*(i+1))))
    raise RuntimeError('Zu viele Anfragen, später erneut starten')

def search(q):
    off=0
    while off<200:
        j=get(API,params=dict(action='query',format='json',generator='search',gsrsearch=q+' filetype:bitmap filew:>2559 fileh:>1439',
            gsrnamespace=6,gsrlimit=40,gsroffset=off,prop='imageinfo',iiprop='url|size|mime|extmetadata')).json()
        for p in sorted(j.get('query',{}).get('pages',{}).values(),key=lambda p:p['index']):
            i=p['imageinfo'][0];lic=i['extmetadata'].get('LicenseShortName',{}).get('value','')
            if i['mime']=='image/jpeg' and i['size']<40e6 and lic.startswith(('CC0','Public domain')):
                yield p['title'],i['url'],i['descriptionurl'],lic
        if 'continue' not in j: return
        off=j['continue']['gsroffset']

def crop(im,rw,rh,maxw):
    """Ausschnitt mit den meisten Details waehlen, nie hochskalieren."""
    W,H=im.size;s=min(W/rw,H/rh);w,h=int(rw*s),int(rh*s)
    k=200/max(W,H);e=im.resize((int(W*k),int(H*k))).convert('L').filter(ImageFilter.FIND_EDGES)
    def score(t):
        x,y=int((W-w)*t),int((H-h)*t)
        px=e.crop((int(x*k),int(y*k),int((x+w)*k),int((y+h)*k))).tobytes()
        return sum(px)*(1-.3*abs(t-.5))
    t=max((i/10 for i in range(11)),key=score);x,y=int((W-w)*t),int((H-h)*t)
    out=im.crop((x,y,x+w,y+h))
    if w>maxw: out=out.resize((maxw,round(maxw*rh/rw)),Image.LANCZOS)
    return out

def main():
    for d in('pc','phone','thumb/pc','thumb/phone'): os.makedirs('img/'+d,exist_ok=True)
    data=json.load(open('data.json')) if os.path.exists('data.json') else []
    block=set(open('sperrliste.txt').read().split('\n')) if os.path.exists('sperrliste.txt') else set()
    data=[d for d in data if d['source'] not in block]
    used={d['source'] for d in data}|block;have={d['id'] for d in data}
    for n in range(int(os.getenv('ANZAHL','100'))):
        if n in have: continue
        done=False
        for q in Q[n%12]:
            try:
                for title,url,page,lic in search(q):
                    if page in used: continue
                    used.add(page)
                    try:
                        im=ImageOps.exif_transpose(Image.open(io.BytesIO(get(url).content))).convert('RGB')
                        pc,ph=crop(im,16,9,3840),crop(im,9,16,1440)
                        if pc.width<2560 or ph.width<810: continue
                        for name,v in(('pc',pc),('phone',ph)):
                            v.save(f'img/{name}/{n}.jpg',quality=85,optimize=True,progressive=True)
                            t=v.copy();t.thumbnail((640,640));t.save(f'img/thumb/{name}/{n}.webp',quality=75)
                        data.append(dict(id=n,title=re.sub(r'^File:|\.\w+$','',title)[:45],source=page,license=lic,pc=pc.size,phone=ph.size))
                        json.dump(data,open('data.json','w'),ensure_ascii=False)
                        done=True;print(n,title,flush=True);break
                    except Exception as x: print('Übersprungen:',title,x)
            except Exception as x: print('Suche fehlgeschlagen:',q,x)
            if done: break
    json.dump(data,open('data.json','w'),ensure_ascii=False)

def check():
    data=json.load(open('data.json'));want=int(os.getenv('ANZAHL','100'));bad=[]
    for d in data:
        for v in('pc','phone'):
            try:
                with Image.open(f"img/{v}/{d['id']}.jpg") as i: i.load();assert list(i.size)==list(d[v])
            except Exception: bad.append(f"{v}/{d['id']}")
    missing=sorted(set(range(want))-{d['id'] for d in data})
    print(f'{len(data)}/{want} Motive, fehlend: {missing}, defekt: {bad}')
    sys.exit(1 if missing or bad else 0)

if __name__=='__main__':
    check() if 'check' in sys.argv else main()
