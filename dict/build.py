import csv,json,re,os,sys,collections
import opencc
cc=opencc.OpenCC('s2twp')
csv.field_size_limit(10**9)
keep={};forms={}
N=int(sys.argv[1]) if len(sys.argv)>1 else 50000
def clean_tr(t):
    lines=[l.strip() for l in t.replace('\\n','\n').split('\n') if l.strip()]
    lines=[l for l in lines if not l.startswith('[网络]')] or [l.replace('[网络]','').strip() for l in lines[:1]]
    s='；'.join(lines[:3])
    return s[:90]
rows=0
with open('ecdict.csv',encoding='utf-8') as f:
    for r in csv.DictReader(f):
        w=r['word'];rows+=1
        if not r['translation'] or not re.fullmatch(r"[A-Za-z][A-Za-z'\- .]*",w):continue
        frq=int(r['frq'] or 0);bnc=int(r['bnc'] or 0)
        common=(0<frq<=N) or (0<bnc<=N) or (r['collins'] not in ('','0')) or r['oxford']=='1' or r['tag']
        phrase=' ' in w
        if phrase: continue
        real=any(l.strip() and not l.strip().startswith('[网络]') for l in r['translation'].replace('\\n','\n').split('\n'))
        if not common and not ('-' in w and ' ' not in w and real):continue
        lw=w.lower()
        if lw in keep and w!=lw:continue
        keep[lw]=[r['phonetic'],clean_tr(r['translation'])]
        for part in (r['exchange'] or '').split('/'):
            if ':' in part:
                k,v=part.split(':',1)
                if k in 'pdi3srt' and v and v.lower()!=lw: forms.setdefault(v.lower(),lw)
# convert to traditional in one go
keys=list(keep)
big='\u0001'.join(keep[k][1] for k in keys)
conv=cc.convert(big).split('\u0001')
for k,c in zip(keys,conv):keep[k][1]=c
shards=collections.defaultdict(dict)
for k,v in keep.items():shards[k[0] if k[0].isalpha() else '_'][k]=v
for f,l in forms.items():
    if f not in keep:shards[f[0] if f[0].isalpha() else '_'][f]='='+l
os.makedirs('out',exist_ok=True)
tot=0
for s,d in shards.items():
    p=f'out/{s}.json';json.dump(d,open(p,'w'),ensure_ascii=False,separators=(',',':'));tot+=os.path.getsize(p)
print(rows,len(keep),len(forms),tot)
