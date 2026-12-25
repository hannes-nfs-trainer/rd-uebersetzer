# Erzeugt ein Tonpaket mit Piper und trägt es in data/sprachen.json ein. Aufruf: ton.py <sprache> <ordner mit den .onnx-Stimmen>
# Vorhandene Pakete bleiben unverändert, neue Texte kommen in ein weiteres kleines Paket. So laden Handys nur das Neue.
# Mit „neu“ als drittem Wert wird alles neu gesprochen und auf TEILE Pakete verteilt. Das laden dann alle Handys noch einmal.
# Braucht: pip install piper-tts, ffmpeg
import json,sys,re,io,wave,subprocess,struct,hashlib,os,glob
from concurrent.futures import ThreadPoolExecutor
from piper import PiperVoice,SynthesisConfig
W=os.path.dirname(os.path.abspath(__file__))+'/';R=W+'../'
ST=json.load(open(W+'stimmen.json'))
TEILE=12;NEU='neu' in sys.argv[3:]
l=sys.argv[1];name,tempo=ST[l]
x=json.load(open(f'{R}data/texte.{l}.json'));texte=list(dict.fromkeys(x.values()))
aus=json.load(open(W+'aussprache.json')).get(l,{})
def sprech(t):
    if t in aus: return aus[t]
    t=re.sub(r'\((-ла|а|e)\)','',t)
    t=t.replace('(',', ').replace(')','').replace(' ,',',')
    return t if t[-1] in '.?!:؟' else t+'.'
def eins(t):
    b=io.BytesIO()
    with wave.open(b,'wb') as w: v.synthesize_wav(sprech(t),w,syn_config=SynthesisConfig(length_scale=tempo))
    p=subprocess.run(['ffmpeg','-v','error','-i','-','-af','silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,loudnorm=I=-15:TP=-1.5,adelay=60,apad=pad_dur=0.25','-ar','22050','-ac','1','-c:a','libmp3lame','-b:a','40k','-write_xing','0','-id3v2_version','0','-f','mp3','-'],input=b.getvalue(),capture_output=True,check=True)
    return p.stdout
sp=json.load(open(R+'data/sprachen.json'));alt={}
hash8=lambda d:hashlib.sha256(d).hexdigest()[:8]
e=next(e for e in sp if e['id']==l)
behalten=[]
if not NEU:
    for f in e.get('ton',[]):
        b=open(R+f,'rb').read();k=4+struct.unpack('>I',b[:4])[0]
        st=json.loads(b[4:k])
        if any(t in texte for t in st): behalten.append(f);alt|=st
fehlt=[t for t in texte if t not in alt]
if fehlt: v=PiperVoice.load(f'{sys.argv[2]}/{name}.onnx')
with ThreadPoolExecutor(2) as p: mp3=dict(zip(fehlt,p.map(eins,fehlt)))
def packe(texte):
    st={};pos=0
    for t in texte: st[t]=[pos,len(mp3[t])];pos+=len(mp3[t])
    j=json.dumps(st,ensure_ascii=False,separators=(',',':')).encode()
    return struct.pack('>I',len(j))+j+b''.join(mp3[t] for t in texte)
os.makedirs(R+'ton',exist_ok=True);namen=behalten[:]
gruppen=[[t for t in fehlt if int(hash8(t.encode()),16)%TEILE==i] for i in range(TEILE)] if NEU or not behalten else [fehlt]
for i,g in enumerate(g for g in gruppen if g):
    d=packe(g);n=f'ton/{l}-{len(behalten)+i:02}-{hash8(d)}.bin'
    open(R+n,'wb').write(d);namen.append(n)
for f in glob.glob(f'{R}ton/{l}-*.bin'):
    if 'ton/'+os.path.basename(f) not in namen: os.remove(f)
print(l,len(texte),round(sum(os.path.getsize(R+n) for n in namen)/1e6,2),'MB, neu:',len(fehlt),'Pakete:',len(namen))
sp=json.load(open(R+'data/sprachen.json')) # frisch lesen, falls gerade eine andere Sprache fertig wurde
next(e for e in sp if e['id']==l)['ton']=namen
open(R+'data/sprachen.json','w').write(json.dumps(sp,ensure_ascii=False,indent=1)+'\n')
