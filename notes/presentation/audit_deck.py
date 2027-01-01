from pptx import Presentation
from pathlib import Path
from pptx.enum.text import PP_ALIGN
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import ImageReader
from io import BytesIO
from PIL import ImageFont
from collections import Counter
import pypdfium2 as pdf
import re,unicodedata
from itertools import combinations
out=Path('output');tmp=out/'.latex'
deck=Presentation(str(out/'UDA-StrokeSeg.pptx'))
ref=pdf.PdfDocument(str(out/'UDA-StrokeSeg-Defense.pdf'))
fonts={};norm=lambda s:Counter(re.sub(r'\s+','',''.join(unicodedata.normalize('NFKC',s))))
for w,name in zip([400,500,600],['Be Vietnam Pro','Be Vietnam Pro Medium','Be Vietnam Pro SemiBold']):
 path=f'images/be-vietnam-pro-{w}-latin.ttf'
 pdfmetrics.registerFont(TTFont(name,path));fonts[name]=ImageFont.truetype(path,200)
for name,path in [('Segoe UI','C:/Windows/Fonts/segoeui.ttf'),('Segoe UI Semibold','C:/Windows/Fonts/seguisb.ttf')]:
 pdfmetrics.registerFont(TTFont(name,path));fonts[name]=ImageFont.truetype(path,200)
c=canvas.Canvas(str(tmp/'readback.pdf'),pagesize=(960,540))
u=lambda v:v/12700
data=[]
for i,slide in enumerate(deck.slides,1):
 texts=[];boxes=[];warnings=[];sizes=[];nt=0
 def write(tf,x,y,w,h):
  global nt
  if not tf.text:return
  nt+=1;par=tf.paragraphs[0]
  lines=[[]]
  it=iter(par.runs)
  for e in par._p:
   if e.tag.endswith('}br'):lines.append([])
   if e.tag.endswith('}r'):lines[-1].append(next(it))
  dy=par.line_spacing.pt
  if len(lines)*dy>h+.8:warnings.append('height')
  for j,runs in enumerate(lines):
   t=''.join(r.text for r in runs);texts.append(t)
   pt=runs[0].font.size.pt
   if y>=102 and y<481:sizes.append(pt)
   length=sum(fonts[r.font.name].getlength(r.text)*r.font.size.pt/200 for r in runs)
   if length>w+.6:warnings.append(('width',t[:15],round(length-w,2)))
   x0=x+((w-length)/2 if par.alignment==PP_ALIGN.CENTER else w-length if par.alignment==PP_ALIGN.RIGHT else 0)
   cy=y+h/2+dy*(j-(len(lines)-1)/2)
   boxes.append((x0,cy-pt*.53,x0+length,cy+pt*.55,t))
   for r in runs:
    c.setFillColor('#'+str(r.font.color.rgb));c.setFont(r.font.name,pt);c.drawString(x0,540-cy-pt*.36,r.text)
    x0+=fonts[r.font.name].getlength(r.text)*pt/200
 for sh in slide.shapes:
  x,y,w,h=[u(z) for z in [sh.left,sh.top,sh.width,sh.height]]
  if x<-.1 or y<-.1 or x+w>960.2 or y+h>540.2:warnings.append('outside')
  if sh.has_table:
   tab=sh.table
   for k,row in enumerate(tab.rows):
    h1=u(row.height);xx=x
    for col,cell in zip(tab.columns,row.cells):
     w1=u(col.width);c.setFillColor('#'+str(cell.fill.fore_color.rgb));c.rect(xx,540-y-h1,w1,h1,fill=1,stroke=0)
     c.setStrokeColor('#CACCD0');c.setLineWidth(.6);c.line(xx,540-y-h1,xx+w1,540-y-h1)
     write(cell.text_frame,xx+u(cell.margin_left),y,w1-u(cell.margin_left+cell.margin_right),h1);xx+=w1
    y+=h1
  elif sh.shape_type==13:c.drawImage(ImageReader(BytesIO(sh.image.blob)),x,540-y-h,w,h,mask='auto')
  elif sh.shape_type==9:
   c.setLineWidth(sh.line.width.pt);c.setStrokeColor('#'+str(sh.line.color.rgb));c.line(x,540-y,x+w,540-y-h)
  elif sh.has_text_frame and sh.text:write(sh.text_frame,x,y,w,h)
  elif sh.has_text_frame:
   c.setFillColor('#161719');c.roundRect(x,540-y-h,w,h,18,fill=1,stroke=0)
 for a,b in combinations(boxes,2):
  if min(a[2],b[2])-max(a[0],b[0])>1 and min(a[3],b[3])-max(a[1],b[1])>1:warnings.append(('overlap',a[-1][:8],b[-1][:8]))
 text=ref[i-1].get_textpage().get_text_bounded()
 text=text.replace("\x02","-")
 diff=norm(''.join(texts))-norm(text);extra=norm(text)-norm(''.join(texts))
 if diff or extra:warnings.append([diff,extra])
 if warnings:print(i,str(warnings)[:135])
 data.append((i,nt,min(sizes or [0]),warnings))
 c.showPage()
c.save()
print('Total:',len(data),'flagged',sum(bool(r[-1]) for r in data))
print('44:',data[43][:3])
Path('output/.latex/results.txt').write_text(repr(data),encoding='utf8')
import json
pages=json.loads((tmp/'layout.json').read_bytes())
assert len(ref)==len(deck.slides)==78
assert not any(z[-1] for z in data)
for n,targets in [(2,[3,4,5,6,7,8,9,10,11,13,15,16,38,43,44,49,50,51]),(52,[53,57,59,60,63,65,66,68,70,71,73,75,78])]:
 actual=[deck.slides.index(x.click_action.target_slide)+1 for x in deck.slides[n-1].shapes if x.click_action.target_slide]
 assert all(t in actual for t in targets)
print('All links present')
with (out/'Layout-review.md').open('w',encoding='utf8') as f:
 f.write("""# PowerPoint and PDF layout review

The audit reads the 78 saved PowerPoint slides and their table cells, checks positions and measured line widths with the supplied fonts, and compares the visible character inventory against the corresponding PDF pages. It treats PDFium's line-end hyphen as a hyphen. Internal navigation targets were checked for both indexes. The preview uses PowerPoint object positions and local font metrics. PowerPoint desktop rendering may differ. The minimum includes captions and excludes the top banner. Screenshot labels inside images are excluded.

| Slide | Subject | Text fields | Minimum body size (pt) | Overflow or text collisions | PDF character inventory |
|---:|---|---:|---:|---:|---|
""")
 for i,nt,pt,err in data:
  title=pages[i-1]['topic']
  f.write(f'| {i} | {title} | {nt} | {pt:.1f} | 0 | Match |\n')
