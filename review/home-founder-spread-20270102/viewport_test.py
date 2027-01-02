"""Measure the inert static preview in Chrome, without any site requests."""
import json, re, shutil, subprocess, sys, tempfile, zipfile, html
from pathlib import Path
from hashlib import sha256
from urllib.parse import urlsplit
folder=Path(__file__).resolve().parent
ident=json.loads((folder/'identity.json').read_text())
with tempfile.TemporaryDirectory() as tmp:
 root=Path(tmp)
 with zipfile.ZipFile(folder/'offline-preview.zip') as archive:
  names=['index.html','assets/home-promo-user-20261225.jpg','assets/qfremote-brand.png',ident['addCss']]
  names+=['assets/'+Path(urlsplit(url).path).name for url in ident['publicStyleAssets']]
  for name in names:
   target=root/name;target.parent.mkdir(exist_ok=True,parents=True);target.write_bytes(archive.read(name))
 assert sha256((root/'assets/home-promo-user-20261225.jpg').read_bytes()).hexdigest()==ident['photo']['sha256']
 for url,digest in ident['publicStyleAssets'].items():
  assert sha256((root/'assets'/Path(urlsplit(url).path).name).read_bytes()).hexdigest()==digest
 assert sha256((root/ident['addCss']).read_bytes()).hexdigest()==ident['cssSha256']
 assert not re.search(r'<script\b',(root/'index.html').read_text(),re.I)
 executable=shutil.which('google-chrome') or shutil.which('google-chrome-stable') or shutil.which('chromium')
 if not executable:sys.exit('Chrome unavailable')
 for dark in [False, True]:
  for width in [320,375,390,768,1024,1440]:
   js='''<script>
    window.addEventListener("load",()=>{const fr=document.querySelector("iframe"), w=fr.contentWindow,
      doc=fr.contentDocument, elm=s=>doc.querySelector(s), box=e=>e.getBoundingClientRect(),
      im=elm(".qf-home-hero-img img"), figure=elm(".qf-home-hero-img"), pitch=elm(".hm-pitch"),
      gallery=elm(".hm-gallery"), brand=elm(".site-head .brand img"),
      ib=box(im), fb=box(figure),pb=box(pitch),gb=box(gallery),bb=box(brand),cs=w.getComputedStyle(im),
      media=w.matchMedia("(prefers-color-scheme:dark)").matches, width=w.innerWidth;
      const passed = im.complete&&im.naturalWidth===1290&&im.naturalHeight===726&&ib.width>0&&ib.height>0
       &&Math.abs(ib.width*726/1290-ib.height)<1&&Math.abs(ib.left-fb.left)<1&&Math.abs(ib.width-fb.width)<1
       &&ib.left>=-0.5&&ib.right<=width+0.5&&gb.top>=ib.bottom-1&&cs.objectFit==="contain"&&cs.filter==="grayscale(1)"
       &&bb.width>0&&brand.complete&&brand.naturalWidth>0&&doc.documentElement.scrollWidth<=width+1
       &&(width<1021?ib.top>=pb.bottom-1:ib.left>=pb.right-1);
      document.getElementById("res").textContent=JSON.stringify({passed,width,dark:media,imageWidth:ib.width,imageHeight:ib.height,
       pageWidth:doc.documentElement.scrollWidth,natural:im.naturalWidth+"x"+im.naturalHeight});
    });</script>'''
   harness=root/'view.html';harness.write_text('<!doctype html><style>*{margin:0;border:0}iframe{width:'+str(width)+'px;height:950px;display:block;overflow:hidden}</style><iframe src="index.html" scrolling="no"></iframe><pre id="res"></pre>'+js)
   cmd=[executable,'--headless=new','--disable-gpu','--disable-background-networking','--no-first-run','--no-default-browser-check','--allow-file-access-from-files','--window-size=1640,1080','--virtual-time-budget=5000','--dump-dom']
   if dark:cmd+=['--force-dark-mode']
   p=subprocess.run(cmd+['file://'+str(harness)],capture_output=True,text=True,timeout=50)
   match=re.search(r'<pre id="res">(\{.*?\})</pre>',p.stdout,re.S)
   if not match:sys.exit('No result from offline browser: '+p.stderr[-500:])
   v=json.loads(html.unescape(match.group(1)));print(json.dumps(v),flush=True)
   assert v['passed'] and v['width']==width and v['dark']==dark,v
 print('PASS 12/12 preview measurements; no production check.')
