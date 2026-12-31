import zipfile,glob,re,os,subprocess,json,shutil,io
UP='/home/claude/up';OUT='/home/claude/shelf';shutil.rmtree(OUT,ignore_errors=True);os.makedirs(OUT+'/src')
def git(d,*a): return subprocess.run(['git','-C',d,*a],capture_output=True).stdout
c=json.load(open('/home/claude/cmp.json'))
c['impeccable']['path']='.claude/skills/impeccable/SKILL.md'
d=UP+'/heydamir_unslop'
p=[x for x in git(d,'ls-tree','-r','--name-only','HEAD').decode().split('\n') if x.endswith('SKILL.md')]
print('unslop',p); c['unslop']=dict(repo='heydamir/unslop',path=sorted(p,key=len)[0])
for s in 'algorithmic-art canvas-design frontend-design internal-comms mcp-builder skill-creator slack-gif-creator theme-factory web-artifacts-builder webapp-testing docx pdf pptx xlsx'.split():
    c[s]=dict(repo='anthropics/skills',path=f'skills/{s}/SKILL.md')
meta={};trees={}
for s,i in sorted(c.items()):
    d=UP+'/'+i['repo'].replace('/','_'); root=i['path'][:-8]
    if d not in trees:
        t={}
        for l in git(d,'ls-tree','-r','-z','HEAD').decode('utf8','replace').split('\0'):
            if l: a,q=l.split('\t',1); t[q]=a.split()
        trees[d]=t
    t=trees[d]; head=git(d,'rev-parse','HEAD').decode().strip(); date=git(d,'log','-1','--format=%cs').decode().strip()
    blob=lambda q:git(d,'cat-file','blob',t[q][2])
    f='/home/claude/skills_out/%s.skill'%s; old={}
    if os.path.exists(f):
        z=zipfile.ZipFile(f); old={n.split('/',1)[1]:z.read(n) for n in z.namelist() if not n.endswith('/')}
    new=dict(old); up=0
    for q,h in t.items():
        if not q.startswith(root): continue
        r=q[len(root):]
        if h[0]=='120000': continue
        if old and not root and r not in old: continue
        if old and root=='' and r not in old: continue
        b=blob(q)
        if r!='SKILL.md' and old.get(r)!=b: up+=1
        new[r]=b
    changes=[]
    sm=new['SKILL.md'].decode('utf8','replace').replace('\r\n','\n')
    fm=re.match(r'---\n(.*?)\n---\n',sm,re.S); body=sm[fm.end():]; head_=fm[1]
    ob=old.get('SKILL.md',b'').decode('utf8','replace').replace('\r\n','\n'); of=re.match(r'---\n(.*?)\n---\n',ob,re.S)
    if of and ob[of.end():]!=body: up+=1
    # keep our loader-safe frontmatter if we changed it, else the maker's
    if of:
        if of[1]!=head_:
            v=re.search(r'^(\s*version:.*)$',head_,re.M); head2=of[1]
            if v: head2=re.sub(r'^\s*version:.*$',lambda m:v[1],head2,flags=re.M)
            if head2!=head_: changes.append('name or description line adjusted so Claude accepts the file')
            head_=head2
    if s=='cold-email':
        a=ob.index('## Sender Setup: Gmail and Custom Domains'); e=ob.index('\n## ',a+5)
        a2=body.index('## Sender Setup: Gmail Third-Party Send As'); e2=body.index('\n## ',a2+5)
        body=body[:a2]+ob[a:e]+body[e2:]; changes.append('Gmail "Send as" section corrected against Google\'s help page')
    new['SKILL.md']=('---\n'+head_+'\n---\n'+body).encode()
    lic=[x for x in new if re.match(r'LICEN[SC]E',x,re.I)]
    if not lic:
        for q in t:
            if re.fullmatch(r'LICEN[SC]E(\.\w+)?',q,re.I): new['LICENSE']=blob(q); lic=['LICENSE']
    for q in t:
        if re.fullmatch(r'NOTICE(\.\w+)?',q,re.I) and q not in new: new[q]=blob(q)
    L=b' '.join(new[x] for x in lic).decode('utf8','replace')
    k='CC BY 4.0' if s=='unslop' else 'MIT' if 'Permission is hereby granted' in (new.get('LICENSE') or new[lic[0]]).decode('utf8','replace') else 'Apache 2.0' if 'Apache License' in L else '???'
    if old and 'SOURCE.txt' in old and s in('evidence-research','markdown-brand-setup'): changes.append('renamed, because another skill has the same name')
    new['SOURCE.txt']=(f"{s}\nMade by: {i['repo'].split('/')[0]}\nOriginal: https://github.com/{i['repo']}\nFile: {i['path']}\nVersion: {head} ({date})\nLicence: {k}\nChanges made here: {'; '.join(changes) or 'none'}\nPacked by Vellmarch: https://vellmarch.com/claude-skills\n").encode()
    nm=re.search(r'^name:\s*["\']?([^"\'\n]+)',head_,re.M)[1].strip()
    ds=re.search(r'^description:\s*(.*(?:\n[ \t]+.*)*)',head_,re.M)[1]
    for r,b in new.items():
        assert '..' not in r
        P=f'{OUT}/src/{s}/{r}'; os.makedirs(os.path.dirname(P),exist_ok=True); open(P,'wb').write(b)
    meta[s]=dict(repo=i['repo'],path=i['path'],lic=k,head=head,date=date,updated=up,changes=changes,name=nm,desc=re.sub(r'\s+',' ',ds),files=len(new),size=sum(map(len,new.values())))
    if nm!=s or k=='???' or up or '<' in ds or len(ds)>1024: print(s,'name',nm,k,'upd',up,'desc',len(ds),'<' in ds)
json.dump(meta,open('/home/claude/shelf/meta.json','w'),indent=1)
print(len(meta)); from collections import Counter; print(Counter(m['lic'] for m in meta.values()))
