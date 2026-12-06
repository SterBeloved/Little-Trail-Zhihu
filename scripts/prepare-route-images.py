"""Build local, credited Wikimedia photos. Nothing runs in visitors' browsers."""
import json, pathlib, urllib.request, urllib.parse, time, re, html, io, sys
from PIL import Image, ImageOps
root=pathlib.Path(__file__).resolve().parent.parent
out=pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else root
catalog=json.loads((root/'trail-catalog.json').read_text())
assets=out/'assets/trails'; assets.mkdir(parents=True,exist_ok=True)
def get(url):
    for attempt in range(5):
        try:
            request=urllib.request.Request(url,headers={'User-Agent':'LittleTrailZhihu/1.0 (https://github.com/SterBeloved/Little-Trail-Zhihu; editorial hiking inspiration)'})
            return urllib.request.urlopen(request,timeout=60).read()
        except Exception:
            if attempt==4: raise
            time.sleep(3*(attempt+1))
def plain(s): return html.unescape(re.sub('<[^>]+>','',s or '')).strip()
for route in catalog:
    query=urllib.parse.urlencode({'action':'query','format':'json','titles':'File:'+route['file'],'prop':'imageinfo','iiprop':'url|extmetadata','iiurlwidth':1000})
    data=json.loads(get('https://commons.wikimedia.org/w/api.php?'+query))
    page=next(iter(data['query']['pages'].values()))
    info=page['imageinfo'][0]; meta=info['extmetadata']
    raw=get(info.get('thumburl',info['url']))
    image=ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert('RGB')
    image.thumbnail((1100,1100)); image.save(assets/(route['id']+'.webp'),'WEBP',quality=82)
    route['credit']={'author':plain(meta.get('Artist',{}).get('value','')),'license':plain(meta.get('LicenseShortName',{}).get('value','')),'url':info['descriptionurl'],'licenseUrl':meta.get('LicenseUrl',{}).get('value','')}
    if not route['credit']['license']: raise ValueError('Missing license: '+route['file'])
    print(route['id']+': '+route['credit']['license'],flush=True)
    time.sleep(1)
(out/'trail-catalog.json').write_text(json.dumps(catalog,ensure_ascii=False,indent=2)+'\n')
