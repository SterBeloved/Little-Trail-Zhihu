"""Create the isolated public-only AiWorks source; no backend or private data is copied."""
from pathlib import Path
import shutil,json
source=Path(__file__).resolve().parents[1]
target=source/'_delivery'/'Little-Trail-Zhihu'
target.mkdir(parents=True,exist_ok=True)
for p in source.iterdir():
    if p.is_file() and p.suffix in ['.html','.js','.css','.gif']:
        shutil.copy2(p,target/p.name)
for name in ['vendor','assets']:
    if (source/name).is_dir(): shutil.copytree(source/name,target/name,dirs_exist_ok=True)
shutil.copy2(source/'trail-catalog.json',target/'trail-catalog.json')
package={'name':'wenye-aiworks-delivery','version':'1.1.0','private':True,'type':'module','engines':{'node':'22.x'},'scripts':{'build':'vite build'},'devDependencies':{'vite':'7.2.2'}}
(target/'package.json').write_text(json.dumps(package,indent=2)+'\n')
(target/'vite.config.js').write_text("""import {defineConfig} from 'vite';
import {copyFileSync} from 'node:fs';
import {resolve} from 'node:path';
const pages=['index.html','journal.html','trip.html','teams.html','backup.html'];
export default defineConfig({base:'./',publicDir:'public',build:{outDir:'dist',emptyOutDir:true,rollupOptions:{input:Object.fromEntries(pages.map(p=>[p.replace('.html',''),resolve(p)]))}},plugins:[{name:'preserve-public-html',closeBundle(){for(const p of pages)copyFileSync(resolve(p),resolve('dist',p));}}]});
""")
public=target/'public'
public.mkdir(exist_ok=True)
for p in target.iterdir():
    if p.is_file() and p.suffix in ['.js','.css','.gif','.json'] and p.name not in ['package.json','vite.config.js']:
        shutil.copy2(p,public/p.name)
for name in ['vendor','assets']:
    if (target/name).is_dir(): shutil.copytree(target/name,public/name,dirs_exist_ok=True)
