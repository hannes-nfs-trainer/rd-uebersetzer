# Erzeugt ein Tonpaket mit Piper und trägt es in data/sprachen.json ein. Aufruf: ton.py <sprache> <ordner mit den .onnx-Stimmen>
# Braucht: pip install piper-tts, ffmpeg
import json,sys,re,io,wave,subprocess,struct,hashlib,os,glob
from concurrent.futures import ThreadPoolExecutor
from piper import PiperVoice,SynthesisConfig
W=os.path.dirname(os.path.abspath(__file__))+'/';R=W+'../'
ST=json.load(open(W+'stimmen.json'))
l=sys.argv[1];name,tempo=ST[l]
x=json.load(open(f'{R}data/texte.{l}.json'));texte=list(dict.fromkeys(x.values()))
aus=json.load(open(W+'aussprache.json')).get(l,{})
v=PiperVoice.load(f'{sys.argv[2]}/{name}.onnx')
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
with ThreadPoolExecutor(2) as p: mp3=list(p.map(eins,texte))
st={};pos=0
for t,m in zip(texte,mp3): st[t]=[pos,len(m)];pos+=len(m)
j=json.dumps(st,ensure_ascii=False,separators=(',',':')).encode();d=struct.pack('>I',len(j))+j+b''.join(mp3)
os.makedirs(R+'ton',exist_ok=True)
for f in glob.glob(f'{R}ton/{l}-*.bin'): os.remove(f)
n=f'ton/{l}-{hashlib.sha256(d).hexdigest()[:8]}.bin';open(R+n,'wb').write(d);print(l,n,len(texte),round(len(d)/1e6,2),'MB')
sp=json.load(open(R+'data/sprachen.json'))
for e in sp:
    if e['id']==l: e['ton']=n
open(R+'data/sprachen.json','w').write(json.dumps(sp,ensure_ascii=False,indent=1)+'\n')
