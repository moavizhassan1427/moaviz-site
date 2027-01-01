# Builds /claude-skills from catalog.txt + shelf/meta.json. Usage: python3 page.py SHELF_DIR
import json,sys,os,re,zipfile,html,shutil
SH=sys.argv[1]; SITE=os.path.abspath(os.path.dirname(__file__)+'/../..'); F=SITE+'/claude-skills/files'
M=json.load(open(SH+'/meta.json')); shutil.rmtree(F,ignore_errors=True); os.makedirs(F)
MK={'Vellmarch': 'Vellmarch', 'cathrynlavery': 'Cathryn Lavery', 'ayghri': 'ayghri', 'luongnv89': 'luongnv89', 'virgiliojr94': 'virgiliojr94', 'AgriciDaniel': 'AgriciDaniel', 'zarazhangrui': 'Zara Zhang', 'iOfficeAI': 'iOfficeAI', 'phuryn': 'Paweł Huryn', 'JimLiu': 'Jim Liu', 'latent-spaces': 'latent-spaces', 'janestreet': 'Jane Street', 'teng-lin': 'Teng Lin', 'greensock': 'GreenSock', 'hardikpandya': 'Hardik Pandya', 'kajisho5': 'kajisho5', 'nidhinjs': 'nidhinjs', 'anthropics': 'Anthropic', 'charlie947': 'Charlie Hills', 'coreyhaines31': 'Corey Haines', 'emilkowalski': 'Emil Kowalski', 'nextlevelbuilder': 'Next Level Builder', 'obra': 'Jesse Vincent', 'genspark-ai': 'Genspark', 'JuliusBrussee': 'Julius Brussee', 'affaan-m': 'Affaan Mustafa', 'addyosmani': 'Addy Osmani', 'wshobson': 'Seth Hobson', 'jakubkrehel': 'Jakub Krehel', 'twbs': 'Bootstrap', 'TryGhost': 'Ghost', 'chakra-ui': 'Chakra UI', 'heygen-com': 'HeyGen', 'saadeghi': 'daisyUI', 'nexu-io': 'nexu', 'paperclipai': 'Paperclip', 'thedotmack': 'thedotmack', 'google-labs-code': 'Google Labs', 'alirezarezvani': 'Alireza Rezvani', 'openclaw': 'OpenClaw', 'bytedance': 'ByteDance', 'doorlessai': 'Doorless AI', 'elayadesign': 'Elaya', 'Shubhamsaboo': 'Shubham Saboo', 'mattpocock': 'Matt Pocock', 'Nutlope': 'Hallmark contributors', 'heroui-inc': 'HeroUI', 'OneWave-AI': 'OneWave AI', 'alchaincyf': 'Huashu', 'blader': 'Siqi Chen', 'Jakeschincariol': 'Jake Schincariol', 'pbakaus': 'Paul Bakaus', 'vercel-labs': 'Vercel Labs', 'tw93': 'Tw93', 'K-Dense-AI': 'K-Dense', 'elvisun': 'Elvis Sun', 'github': 'GitHub Awesome Copilot', 'DietrichGebert': 'Dietrich Gebert', 'MengTo': 'Meng To', 'cloudflare': 'Cloudflare', 'shadcn-ui': 'shadcn', 'NVIDIA': 'NVIDIA', 'HKUDS': 'HKU Data Intelligence Lab', 'wondelai': 'Wondel.ai', 'Leonxlnx': 'Leonxlnx', 'ConardLi': 'ConardLi', 'mui': 'MUI', 'storybookjs': 'Storybook', 'heydamir': 'Damir Sokolovsky', 'browser-use': 'Browser Use', 'bangtutorial': 'Bang Tutorial', 'lintsinghua': 'lintsinghua', 'haidrrrry': 'haidrrrry', 'hi-nikola': 'Nikola'}
cats=[];seen=set()
for l in open(os.path.dirname(os.path.abspath(__file__))+'/catalog.txt',encoding='utf8'):
    l=l.strip()
    if not l: continue
    if l[0]=='#': n,d=l[1:].split('|'); cats.append((n.strip(),d.strip(),[])); continue
    p=l.split('|'); assert p[0] in M and p[0] not in seen,p[0]; seen.add(p[0]); cats[-1][2].append((p[0],p[1],p[2] if len(p)>2 else ''))
assert seen==set(M),set(M)^seen
def zp(path,items):
    with zipfile.ZipFile(path,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
        for a,b,st in items:
            i=zipfile.ZipInfo(a,(2026,12,31,0,0,0)); i.compress_type=zipfile.ZIP_STORED if st else zipfile.ZIP_DEFLATED; i.external_attr=0o644<<16; z.writestr(i,b,compresslevel=None if st else 9)
for s in M:
    r=f'{SH}/src/{s}'; it=[]
    for d,_,fs in os.walk(r):
        for x in sorted(fs): p=d+'/'+x; it.append((s+'/'+os.path.relpath(p,r),open(p,'rb').read(),False))
    zp(f'{F}/{s}.zip',sorted(it))
N0=len(M)
# The wider shelf: server/skills/more.json lists them, BIG/<name> holds the files
BIG='/home/claude/big/src'; X=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/more.json',encoding='utf8')); N=N0+len(X)
maker=lambda o:MK.get(o,o)
for m in X:
    s=m['n'];r=f'{BIG}/{s}'
    src=f"{s}\nMade by: {maker(m['repo'].split('/')[0])}\nOriginal: https://github.com/{m['repo']}\nFile: {m['path']}\nVersion: {m['head']} ({m['date']})\nLicence: {m['lic']}\nChanges made here: {'; '.join(m['changes']) or 'none'}\nPacked by Vellmarch: https://vellmarch.com/claude-skills\n"
    it=[(s+'/SOURCE.txt',src.encode(),False)]
    for d,_,fs in os.walk(r):
        for x in fs:
            if x!='SOURCE.txt': p_=d+'/'+x; it.append((s+'/'+os.path.relpath(p_,r),open(p_,'rb').read(),False))
    zp(f'{F}/{s}.zip',sorted(it))
ORDER=[('Writing',''),('Social media',''),('Marketing and sales',''),('Daily work',''),('Careers and hiring','CVs, interviews, hiring and pay'),('Money and accounting','Budgets, invoices, reports and property'),('Business paperwork',''),('Legal and compliance','Contracts, rules and privacy. Not legal advice'),('Product and teams','Plans, decisions, launches and meetings'),('Home and everyday life','Family, travel, money worries and everyday letters'),('Thinking and learning',''),('Science and research','Papers, data and lab work'),('Video and animation',''),('Pictures and art',''),('Music and audio','Songs, albums and sound'),('Games and 3D','Make games and 3D scenes'),('Website design',''),('Design systems and tools',''),('Data and AI','Databases, charts and AI models'),('Coding and safety',''),('Servers and security','Hosting, cloud and protection'),('Make your own skills','')]
cm={c[0]:c for c in cats}; picked=list(cats); cats=[cm.get(n,(n,d,[])) for n,d in ORDER]; assert len(cm)==sum(1 for n,_ in ORDER if n in cm)
bys={n:[m for m in X if m['shelf']==n] for n,_ in ORDER}; assert sum(map(len,bys.values()))==len(X)
lk=lambda m:'https://vellmarch.com'+m['url'] if 'url' in m else 'https://github.com/'+m['repo']
def cred(c):
    return f"THE VELLMARCH SKILL SHELF: {c[0].upper()}\nhttps://vellmarch.com/claude-skills\n\n{len(c[2])} free Claude skills, collected, checked and packed by Vellmarch.\nEvery skill belongs to its maker and keeps its own licence file.\n\nHOW TO USE\n1. Unzip this file once. Inside is one ZIP for each skill.\n2. In Claude, open Customize, then Skills. Press +, then \"Create skill\", then \"Upload a skill\".\n3. Choose one skill ZIP. Do not unzip that one.\n\nMAKERS AND LICENCES\n"+''.join(f"{s}: {lk(M[s])} ({M[s]['lic']})\n" for s,_,_ in c[2])
slug=lambda c:re.sub('[^a-z]+','-',c.lower()).strip('-')
for c in picked:
    zp(f'{F}/shelf-{slug(c[0])}.zip',[('START-HERE.txt',cred(c).encode(),False)]+[(f'{s}.zip',open(f'{F}/{s}.zip','rb').read(),True) for s,_,_ in c[2]])
def sz(p):
    k=os.path.getsize(p)/1024; return f'{k/1024:.1f} MB' if k>=1000 else f'{max(1,round(k))} KB'
e=html.escape
rows=''
for c,d,it in cats:
    rows+=f'\n      <section class="shelf" id="{slug(c)}" data-cat><div class="shelf-h"><div><h2>{e(c)}</h2><p>{e(d)}</p></div>'+(f'<a class="sk-pack" href="/claude-skills/files/shelf-{slug(c)}.zip" download>Get our {len(it)} picks<span class="vh"> for {e(c)}</span> <small>{sz(f"{F}/shelf-{slug(c)}.zip")}</small></a>' if it else '')+f'</div>\n      <ul class="shelf-l">'
    for s,t,n in it:
        m=M[s]; mk=MK[m['repo'].split('/')[0]]
        rows+=f'\n        <li id="{s}"><div class="sk-t"><h3>{s}</h3><p>{e(t)}</p>'+(f'<p class="sk-n">{e(n)}</p>' if n else '')+f'</div><p class="sk-m">By <a href="{m["url"] if "url" in m else lk(m)+chr(34)+" target="+chr(34)+"_blank"+chr(34)+" rel="+chr(34)+"noopener"}">{e(mk)}</a><br>{m["lic"]} licence</p><a class="sk-d" href="/claude-skills/files/{s}.zip" download><span>Download<span class="vh"> {s}</span></span><small>ZIP, {sz(f"{F}/{s}.zip")}</small></a></li>'
    rows+=f'\n      </ul><p class="sk-more"><a href="/claude-skills/all#{slug(c)}" data-more>Show all {len(it)+len(bys[c])}<span class="vh"> {e(c)} skills</span></a></p></section>'
mks=sorted({maker(m['repo'].split('/')[0])+'|'+m['repo'] for m in X}); mi={m.split('|')[1]:i for i,m in enumerate(mks)}; lcs=sorted({m['lic'] for m in X})
json.dump({'m':mks,'l':lcs,'s':[slug(n) for n,_ in ORDER],'i':[[m['n'],m['blurb'],mi[m['repo']],lcs.index(m['lic']),[n for n,_ in ORDER].index(m['shelf']),sz(f"{F}/{m['n']}.zip")] for m in X]},open(SITE+'/claude-skills/more.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
qa=[('What is a Claude skill?','A small folder of instructions. When your request matches a skill, Claude reads it and follows a better way of doing that job.'),
('Did Vellmarch make these skills?',f'Three of them: photo-lighting, scroll-website and talking-video-3d. Every other skill belongs to the maker named beside it. {N0} are our own picks, with descriptions we wrote. For the other {N-N0:,}, the description comes from the maker and a program sorted them onto shelves, so a few may sit in an odd place. The licence is inside every file.'),
('Are they free?','Yes, every download is free and you don’t need to give your email. Claude is a separate product with its own free and paid plans. A few skills use outside services, and those are marked.'),
('Are they safe?',f'We ran every skill here through safety checks, and left out the ones with serious warnings that we could not explain. We also left out anything without a free licence. Nobody read all {N:,} by hand, and no check is perfect. Some skills use an outside service or install a program. Read a skill before you use it with private information, and ask a professional about legal, tax or health questions.'),
('Which one should I start with?','Look at the six picks at the top of this page. Add two or three that fit your work. Too many at once can make Claude pick the wrong one.'),
('I made one of these. Can you change or remove it?','Yes. Write to info@vellmarch.com and we will fix or remove it.')]
T=f'{N:,} Free Claude Skills to Download | Vellmarch'; D=f'Download {N:,} free Claude skills for writing, marketing, business, video, websites and code. Safety checked, sorted onto shelves and ready as ZIP files.'
U='https://vellmarch.com/claude-skills'
g=open(SITE+'/guides.html',encoding='utf8').read()
h,rest=g.split('<main id="content">'); _,foot=rest.split('</main>')
h=h.replace('class="nav-sk" href="/claude-skills"','class="nav-sk" href="/claude-skills" aria-current="page"').replace('Website Chatbot Guides in Plain English | Vellmarch',T).replace('Plain guides to AI chatbots for business websites: what they cost, how setup works, and which questions yours should answer.',D).replace('https://vellmarch.com/guides"',U+'"')
j=json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>',h,re.S)[1])
j['@graph'][0]['mainEntity']=[{'@type':'Question','name':q,'acceptedAnswer':{'@type':'Answer','text':a}} for q,a in qa]
h=re.sub(r'<script type="application/ld\+json">.*?</script>',lambda m:'<script type="application/ld+json">'+json.dumps(j,ensure_ascii=False)+'</script>',h,flags=re.S)
h=h.replace('</head>','  <link rel="stylesheet" href="/css/skills.css?v=4">\n</head>')
ld={'@context':'https://schema.org','@graph':[{'@type':'CollectionPage','@id':U+'#page','url':U,'name':f'{N:,} free Claude skills','description':D,'isPartOf':{'@id':'https://vellmarch.com/#site'},'publisher':{'@id':'https://vellmarch.com/#org'},'inLanguage':'en'},{'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'Home','item':'https://vellmarch.com/'},{'@type':'ListItem','position':2,'name':'Claude skills','item':U}]}]}
foot=re.sub(r'<script type="application/ld\+json">.*?</script>',lambda m:'<script src="/js/skills.js?v=3" defer></script>\n  <script type="application/ld+json">'+json.dumps(ld,ensure_ascii=False)+'</script>',foot,flags=re.S)
PK=[('You write a lot','humanizer','Makes AI text sound like a person wrote it.'),('You post on LinkedIn','voice-builder','Teaches Claude how you write.'),('You live in spreadsheets','xlsx','Builds, reads and fixes Excel files.'),('Your inbox is full','cowork-inbox-triage','Sorts your email and drafts the replies.'),('You make videos','animate-video','Turns a picture into a short video.'),('You have a big plan','grilling','Asks hard questions until the weak points show.')]
picks=''.join(f'\n        <li><p class="sk-who">{e(w)}</p><h3>{s}</h3><p>{e(t)}</p><a class="sk-get" href="/claude-skills/files/{s}.zip" download>Download<span class="vh"> {s}</span></a></li>' for w,s,t in PK)
chips='<button type="button" aria-pressed="true" data-f="">All</button>'+''.join(f'<button type="button" aria-pressed="false" data-f="{slug(c)}">{e(c)}</button>' for c,_,_ in cats)
main=f'''<main id="content">
    <section class="sk-hero"><div class="wrap">
        <h1>Teach Claude<br>a new job.</h1>
        <p class="lead">{N:,} free skills for Claude. Safety checked, sorted by job and ready to download.</p>
        <p class="sk-all"><a class="btn sk-go" href="#shelves">Find a skill</a><a class="sk-how" href="#how">How to add one</a></p>
        <dl class="sk-facts"><div><dt>Skills</dt><dd>{N:,}</dd></div><div><dt>Shelves</dt><dd>{len(cats)}</dd></div><div><dt>Price</dt><dd>$0</dd></div><div><dt>Email needed</dt><dd>No</dd></div></dl>
    </div></section>
    <section class="section-tight"><div class="wrap">
      <h2 class="qs-h">Start with one of these</h2>
      <ul class="sk-picks">{picks}
      </ul>
    </div></section>
    <section class="section-tight" id="how"><div class="wrap">
      <h2 class="qs-h">How to add a skill to Claude</h2>
      <ol class="sk-steps">
        <li><b>Download a skill.</b> Keep it as a ZIP file.</li>
        <li><b>Open Claude.</b> Go to Customize, then Skills. Press +, then “Create skill”.</li>
        <li><b>Choose “Upload a skill”.</b> Pick the ZIP file and switch the skill on.</li>
      </ol>
      <p class="small sk-note">Code execution must be on in Claude’s settings. If your menus look different, see <a href="https://support.claude.com/en/articles/12512180-use-skills-in-claude" target="_blank" rel="noopener">Claude’s own help page</a>. If you took a set of picks, unzip that file once, then upload the small ZIP files one at a time.</p>
    </div></section>
    <section class="section-tight" id="shelves"><div class="wrap">
      <div class="sk-find" id="sk-find" hidden>
        <label for="sk-q">Search the shelf</label>
        <input id="sk-q" type="search" placeholder="Try “email”, “Excel” or “logo”" autocomplete="off">
        <div class="sk-f" role="group" aria-label="Type of skill">{chips}</div>
        <p class="small" id="sk-c" role="status">{N:,} skills</p>
      </div>{rows}
      <p class="sk-none" id="sk-none" hidden>No skill matches that. Try a shorter word, or <button type="button" id="sk-reset">show all skills</button>.</p>
    </div></section>
    <section class="section-tight"><div class="wrap">
        <h2 class="qs-h">Quick questions</h2>
        <div class="faq">'''+''.join(f'\n          <details><summary>{e(q)}</summary><div class="answer"><p>{e(a)}</p></div></details>' for q,a in qa)+f'''
        </div>
        <p class="small sk-note">Claude is a product of Anthropic. Vellmarch is not part of Anthropic or of any maker listed here. Product names belong to their owners.</p>
    </div></section>
    <section class="section-tight"><div class="wrap prose">
      <h2>Have a business website?</h2>
      <p>Vellmarch builds AI chatbots that answer your website visitors and save their details for you. You can <a href="/demos">try four live demos</a> or <a href="/contact">ask for a free one made from your own website</a>.</p>
    </div></section>
  </main>'''
open(SITE+'/claude-skills.html','w',encoding='utf8').write(h+main+foot)
AT=f'All {N:,} Free Claude Skills, A Plain List | Vellmarch'; AD=f'A plain list of all {N:,} free Claude skills on the Vellmarch shelf, sorted by job, with a download link for each.'
ah=h.replace(T,AT).replace(D,AD).replace(U+'"',U+'/all"').replace(' aria-current="page"','')
ah=re.sub(r'<script type="application/ld\+json">.*?</script>','',ah,flags=re.S)
al=''
for c,_,it in cats:
    al+=f'\n<section id="{slug(c)}"><h2>{e(c)}</h2><ul>'+''.join(f'<li><a href="/claude-skills/files/{s}.zip" download>{s}</a> {e(t)}</li>' for s,t,_ in it)+''.join(f'<li><a href="/claude-skills/files/{m["n"]}.zip" download>{m["n"]}</a> {e(m["blurb"])}</li>' for m in bys[c])+'</ul></section>'
af=re.sub(r'<script src="/js/skills\.js[^>]*></script>\s*<script type="application/ld\+json">.*?</script>','',foot,flags=re.S)
open(SITE+'/claude-skills/all.html','w',encoding='utf8').write(ah+f'<main id="content"><section class="page-hero"><div class="wrap"><h1>Every skill, in one list.</h1><p class="lead">All {N:,} skills by name. To search them, use <a href="/claude-skills">the skills page</a>.</p></div></section><section class="section-tight"><div class="wrap sk-plain">{al}</div></section></main>'+af)
print(N,sum(os.path.getsize(F+'/'+x) for x in os.listdir(F))//1048576,'MB',max((os.path.getsize(F+'/'+x),x) for x in os.listdir(F)))
