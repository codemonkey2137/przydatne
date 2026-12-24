from pathlib import Path
from collections import Counter
import sys
FONT='d09GMgABAAAAAAGsAAwAAAAABGAAAAFfAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIiYjFgZgADQKgiCCCQE2AiQDDgsOAAQgBYFMBzcbYwMgHofpxih/JZzE1zKdCKL9Xmdv778wKEAVlsAFV7YAYMnWmMYbErrYe5Dt9fI/GmDiXDyLBF+TDbUKsAkrcI27gQ00+APkzx/s1d/c1WaUx7hkzkt5Kv9CFPRiUioIKRQVFS2BIhT0Mjzc979fv8i8CLVUEAdg9xKr1vMCXMzPTIGCxLAUGFZNoaoC6//F6n8WABrQjRYe4RWgAghFiGGJHvZEVyazM8hunbulS1fYOgxY6cLo0aWrTKJ7e3z1563bSBm7pQOzR0eHvYeSg7z26tRU/RwIBMut73t3+7Zuz7yA8xv8qOZJA/PKA6QCglNRCFuBuuGwE8QZ1VhSegp8s9MXAUInAhRtOgVIHQYEqDoRoFm6S1E7hGGTU6botcykQVv1SrMb9W7c2fybtPYmlxRT7R033LFpyjXPPfbQY/30sac+e+W+D0jJMqLAGw2GDBuJEpkfnr+udxc='
DIRS=[(dy,dx) for dy in (-1,0,1) for dx in (-1,0,1) if dy or dx]
COORD=[f'{"ABCD"[i%4]}{i//4+1}' for i in range(16)]
RAYS=[]
for i in range(16):
    rays=[]
    for dy,dx in DIRS:
        y,x=i//4+dy,i%4+dx
        ray=[]
        while 0<=y<4 and 0<=x<4:
            ray.append(y*4+x);y+=dy;x+=dx
        rays.append(ray)
    RAYS.append(rays)
def moves(b,t):
    for i,c in enumerate(b):
        if c!='0':continue
        f=[];d=0
        for ray in RAYS[i]:
            q=[]
            for j in ray:
                if b[j]=='0':break
                if b[j]==t:
                    if q:f.extend(q);d+=1
                    break
                q.append(j)
        if f:
            n=list(b);n[i]=t
            for j in f:n[j]=t
            yield i,''.join(n),d
def base36(n):
    s='';chars='0123456789abcdefghijklmnopqrstuvwxyz'
    while n:n,r=divmod(n,36);s=chars[r]+s
    return s or '0'
nodes=[];ids={};edges=[];stats=Counter()
def add(b,t):
    key=b,t
    if key not in ids:ids[key]=len(nodes);nodes.append(key);edges.append([])
    return ids[key]
add('0000021001200000','1')
for j,(b,t) in enumerate(nodes):
    if t=='0':
        stats['terminal']+=1;stats['early']+=int('0' in b);stats['draw']+=int(b.count('1')==b.count('2'));continue
    opp='2' if t=='1' else '1'
    for i,n,d in moves(b,t):
        nt=opp if next(moves(n,opp),None) else t if next(moves(n,t),None) else '0'
        stats['pass']+=int(nt==t);stats['multi']+=int(d>1);stats['edges']+=1
        edges[j].append((i,add(n,nt)))
assert len(nodes)==52887 and stats['edges']==80344 and stats['terminal']==5254
assert [COORD[i] for i,j in edges[0]]==['B1','A2','D3','C4']
assert nodes[1][0][5]=='1' and nodes[1][0].count('1')==4 and nodes[1][0].count('2')==1 and nodes[1][1]=='2'
assert stats['pass'] and stats['multi'] and stats['early'] and stats['draw']
CSS=r'''@font-face{font-family:pieces;src:url(data:font/woff2;base64,FONT) format("woff2");font-display:block}*{box-sizing:border-box}body{margin:0;min-height:100vh;padding:max(.6rem,env(safe-area-inset-top)) max(.6rem,env(safe-area-inset-right)) max(.6rem,env(safe-area-inset-bottom)) max(.6rem,env(safe-area-inset-left));background:#254868;font-family:"Segoe UI",Tahoma,sans-serif;color:#14202b}.window{width:min(100%,32rem);margin:auto}.title-bar-text{font-weight:bold}.window-body{padding:.75rem;background:#f4f4f4}.skins{display:flex;flex-wrap:wrap;gap:.45rem .7rem;align-items:center;margin:0 0 .4rem;padding:.4rem}.skins label{display:inline-flex;align-items:center;min-height:1.75rem;cursor:pointer}.game,.wrap{--cell:clamp(2.5rem,min(18vw,11vh),4.3rem)}.game{--bg:#28774e;--line:#16462f;--hint:#fff289;position:relative;width:calc(var(--cell)*4);margin:auto}body:has(#dos:checked) .game{--bg:#174322;--line:#69a66f;--hint:#b3ff9f}body:has(#gb:checked) .game{--bg:#9bbc0f;--line:#306230;--hint:#0f380f}body:has(#mono:checked) .game{--bg:#bbb;--line:#666;--hint:#111}body:has(#amber:checked) .game{--bg:#936226;--line:#462e0a;--hint:#ffe7a4}article{display:none;position:relative;outline:none}article:target,#s0{display:block}article:target~#s0{display:none}article:before{content:attr(data-b);display:block;white-space:pre;font:var(--cell)/1 pieces,monospace;width:100%;height:calc(var(--cell)*4);background-color:var(--bg);background-image:linear-gradient(to right,var(--line) .07rem,transparent .07rem),linear-gradient(to bottom,var(--line) .07rem,transparent .07rem);background-size:var(--cell) var(--cell);outline:.1rem solid var(--line);font-variant-numeric:normal;letter-spacing:0;font-feature-settings:normal;text-align:left;color:#111;direction:ltr}article p{font-size:.92rem;font-weight:bold;text-align:center;margin:.55rem -.5rem .3rem;min-height:2.4em;line-height:1.3}.game:before{content:"1\A 2\A 3\A 4";white-space:pre;position:absolute;right:100%;top:0;line-height:var(--cell);padding-right:.25rem;font-size:.8rem;color:#333}.coords{display:grid;grid-template-columns:repeat(4,1fr);text-align:center;font-weight:bold;margin:0 auto;width:calc(var(--cell)*4)}article a{position:absolute;width:var(--cell);height:var(--cell);display:grid;place-items:center;color:var(--hint)!important;text-decoration:none!important;font:bold .8rem monospace;outline-offset:-.18rem;touch-action:manipulation}article a:before{content:"";position:absolute;inset:17%;border:.13rem dashed var(--hint);pointer-events:none}article a:hover,article a:focus-visible{outline:.2rem solid var(--hint);background:#8883}.reset{display:block;text-align:center;margin:.4rem auto;padding:.45rem;color:#123b60;background:#e5eaf0;border:.07rem solid #8794a2;text-decoration:none;min-height:2rem}.reset:focus-visible,.skins input:focus-visible+label{outline:.18rem solid #005fcc;outline-offset:.15rem}.help{font-size:.85rem;margin:.5rem 0}@media(max-height:500px) and (orientation:landscape){.wrap,.game{--cell:clamp(2rem,12vh,3rem)}.window{width:min(100%,42rem)}}'''.replace('FONT',FONT)
CSS+=''.join(f'.m{i:x}{{left:calc(var(--cell)*{i%4});top:calc(var(--cell)*{i//4})}}' for i in range(16))
HEAD='''<!DOCTYPE html><html lang="pl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="description" content="Reversi 4×4 dla dwóch graczy, bez JavaScriptu."><meta name="theme-color" content="#254868"><meta name="color-scheme" content="light"><meta name="robots" content="index,follow"><title>REVERSI/4 1.1</title><link rel="stylesheet" href="https://unpkg.com/7.css"><style>'''+CSS+'''</style></head><body><main class="window active"><div class="title-bar"><div class="title-bar-text">REVERSI/4 1.1 — Windows 7</div></div><div class="window-body has-space"><fieldset class="skins"><legend>Skórka planszy</legend><input type="radio" name="skin" id="classic" checked><label for="classic">Klasyczna</label><input type="radio" name="skin" id="dos"><label for="dos">DOS</label><input type="radio" name="skin" id="gb"><label for="gb">Game Boy</label><input type="radio" name="skin" id="mono"><label for="mono">Mono</label><input type="radio" name="skin" id="amber"><label for="amber">Bursztyn</label></fieldset><a class="reset" href="#s0">Nowa gra</a><div class="wrap"><div class="coords"><span>A</span><span>B</span><span>C</span><span>D</span></div><div class="game">'''
TAIL='''</div></div><details class=help><summary>Zasady i sterowanie</summary><p>Wynik: czarne : białe. Wybierz oznaczone pole. Tab lub Shift+Tab wybiera pole, Enter wykonuje ruch. Czarne zaczynają. Zamknięte ciągi zmieniają kolor we wszystkich kierunkach. Jeśli gracz nie ma ruchu, jego kolej jest pomijana. Koniec, gdy żadna strona nie ma ruchu. Cofnięcie w przeglądarce cofa ruch.</p></details></div><div class=status-bar><p class=status-bar-field>2 graczy / HTML + CSS</p><p class=status-bar-field>52 887 stanów</p></div></main></body></html>'''
def emit(j):
    b,t=nodes[j];c,w=b.count('1'),b.count('2');title=('Remis' if c==w else 'Wygrana czarnych' if c>w else 'Wygrana białych') if t=='0' else 'Ruch czarnych' if t=='1' else 'Ruch białych'
    skip=' · przeciwnik pasuje' if t!='0' and j!=0 and not next(moves(b,'2' if t=='1' else '1'),None) else ''
    rows='\n'.join(b[i:i+4] for i in range(0,16,4));links=''.join(f'<a class=m{i:x} href=#s{base36(k)}>{COORD[i]}</a>' for i,k in edges[j])
    return f'<article id=s{base36(j)} tabindex=-1 data-b="{rows}"><p>{c}:{w} · {title}{skip}</p>{links}</article>'
out=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).with_name('reversi.html')
with out.open('w',encoding='utf-8') as f:
    f.write(HEAD)
    for j in range(1,len(nodes)):f.write(emit(j))
    f.write(emit(0));f.write(TAIL)
print(len(nodes),dict(stats),out.stat().st_size)
