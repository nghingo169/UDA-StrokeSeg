from pathlib import Path
import re,json,html
from pptx import Presentation
from pptx.util import Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import MSO_ANCHOR,PP_ALIGN,MSO_AUTO_SIZE
from pptx.enum.shapes import MSO_CONNECTOR
from PIL import ImageFont
from pptx.oxml.xmlchemy import OxmlElement
from pptx.oxml.ns import qn
out=Path('output')
tmp=out/'.latex'
pages=json.loads((tmp/'layout.json').read_bytes())
read=lambda n:Path(n+'.md').read_text(encoding='utf8')
notes={int(n):s.split('\n## ')[0].strip() for n,s in re.findall(r'^### (\d+)\. [^\n]+\n(.*?)(?=^### |\Z)',read('Script'),re.M|re.S)}
assert len(notes)==51
ppt=Presentation()
px=lambda x:Pt(x*.75)
ppt.slide_width=px(1280);ppt.slide_height=px(720)
slides={p['id']:ppt.slides.add_slide(ppt.slide_layouts[6]) for p in pages}
fonts={w:'Be Vietnam Pro'+suffix for w,suffix in [(400,''),(500,' Medium'),(600,' SemiBold')]}
paths={w:f'images/be-vietnam-pro-{w}-latin.ttf' for w in fonts}
widths={w:ImageFont.truetype(path,100) for w,path in paths.items()}
fallback={w:'Segoe UI Semibold' if w==600 else 'Segoe UI' for w in fonts}
for w in fonts:
 widths[fallback[w]]=ImageFont.truetype('C:/Windows/Fonts/'+('seguisb' if w==600 else 'segoeui')+'.ttf',100)
def fill_text(tf,r,cell=False,head=False):
 tf.clear();tf.auto_size=MSO_AUTO_SIZE.NONE;tf.word_wrap=False
 tf.margin_top=tf.margin_bottom=0;tf.margin_left=tf.margin_right=px(12 if cell else 0)
 tf.vertical_anchor=MSO_ANCHOR.MIDDLE
 par=tf.paragraphs[0]
 par.alignment={'center':PP_ALIGN.CENTER,'right':PP_ALIGN.RIGHT}.get(r['align'],PP_ALIGN.LEFT)
 par.space_before=par.space_after=Pt(0);par.line_spacing=px(r['lh'])
 bold=int(r.get('weight',400))>=700
 weight=600 if head or bold else int(r.get('weight',400))
 lines=r['lines']
 for j,line in enumerate(lines):
  if j:par.add_line_break()
  w=400 if sid=='s1' and j and line.isdigit() else weight
  size=18 if w!=weight else r['font']
  for fragment in re.findall(r'[→βγα∩≥]|[^→βγα∩≥]+',line):
   run=par.add_run()
   run.text=fragment
   if bold:run.font.bold=True
   run.font.name=fallback[w] if fragment[0] in '→βγα∩≥' else fonts[w]
   run.font.size=Pt(round(size*.75*2)/2)
   run.font.color.rgb=RGBColor(*map(int,re.findall(r'\d+',r['color'])[:3]))
for i,page in enumerate(pages,1):
 sid=page['id'];slide=slides[sid];sh=slide.shapes
 slide._element.cSld.set('name',page['topic'])
 if i in notes:slide.notes_slide.notes_text_frame.text=notes[i]
 if sid=='s38':sh.add_picture(str(tmp/'closing.png'),px(704),0,px(576),ppt.slide_height)
 elif not sid.startswith('db') and sid not in ('s1','s20','s67','s47','s54'):sh.add_picture(str(tmp/'mast.png'),0,0,ppt.slide_width,px(132))
 if page['panel']:
  from pptx.enum.shapes import MSO_SHAPE
  x,y,w,h=page['panel']
  panel=sh.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE,px(x),px(y),px(w),px(h))
  panel.adjustments[0]=24/h
  panel.fill.solid();panel.fill.fore_color.rgb=RGBColor.from_string('161719');panel.line.fill.background();panel.shadow.inherit=False
  for k in [1,2]:
   edge=sh.add_connector(MSO_CONNECTOR.STRAIGHT,px(x+32),px(y+12+144*k),px(x+w-32),px(y+12+144*k))
   edge.line.width=Pt(.75);edge.line.color.rgb=RGBColor.from_string('3A3B3E')
 for pic in page['pics']:
  im=sh.add_picture(str(tmp/pic['src']),*(px(pic[k]) for k in ('x','y','w','h')))
  if sid=='s37':im.click_action.hyperlink.address='https://uda-strokeseg.vercel.app/'
 for x,y,w in page['rules']:
  line=sh.add_connector(MSO_CONNECTOR.STRAIGHT,px(x),px(y),px(x+w),px(y))
  line.line.width=Pt(1.4 if i==1 else .65)
  line.line.color.rgb=RGBColor.from_string('175485' if i==1 else 'CACCD0')
 for r in page['items']:
  h=len(r['lines'])*r['lh']
  y=r.get('ty',r['y'])+(.67*r['font']-.5*r['lh'])
  # Keep line breaks and type size fixed. Reserve horizontal room for desktop font metrics.
  pad=14 if r.get("tag")=="ASIDE" else 10
  left=r['x']-(pad/2 if r['align']=='center' else pad if r['align']=='right' else 0)
  obj=sh.add_textbox(px(left),px(y),px(r['w']+pad),px(h))
  obj.name=r['lines'][0][:65];fill_text(obj.text_frame,r)
  target=r.get('link')
  if target:
   if target.startswith('#'):obj.click_action.target_slide=slides[target[1:]]
   else:obj.click_action.hyperlink.address=target
 rows=page['table']
 if rows:
  table=sh.add_table(len(rows),len(rows[0]),px(64),px(160),px(1152),px(sum(row[0]['h'] for row in rows))).table
  table.first_row=False;table.horz_banding=False
  for j,r in enumerate(rows[0]):table.columns[j].width=px(r['w'])
  for k,row in enumerate(rows):
   table.rows[k].height=px(row[0]['h'])
   for j,r in enumerate(row):
    c=table.cell(k,j);c.fill.solid();c.fill.fore_color.rgb=RGBColor.from_string(r.get('fill') or ('E3F3FC' if not k else 'FFFFFF'))
    c.margin_left=px(12);c.margin_right=px(5) if r['align']!='right' else px(12);c.margin_top=c.margin_bottom=0
    if sid=='s31' and j:c.margin_left=c.margin_right=0
    if sid in ('s32','s33','s34','s35'):c.margin_left=px(9);c.margin_right=px(4)
    c.vertical_anchor=MSO_ANCHOR.MIDDLE
    fill_text(c.text_frame,r,True,k==0)
    pr=c._tc.get_or_add_tcPr()
    for edge in ['L','R','T','B']:
     el=OxmlElement('a:ln'+edge);el.set('w','8000')
     if edge=='B':
      solid=OxmlElement('a:solidFill');color=OxmlElement('a:srgbClr');color.set('val','CACCD0');solid.append(color);el.append(solid)
     else:el.append(OxmlElement('a:noFill'))
     pr.insert(0,el)
fn=out/'UDA-StrokeSeg.pptx'
ppt.save(str(tmp/fn.name))
deck=Presentation(str(tmp/fn.name))
assert len(deck.slides)==78
for i,s in enumerate(deck.slides,1):
 assert any(t.has_text_frame and t.text for t in s.shapes)
 if i<=51:assert s.notes_slide.notes_text_frame.text
 for t in s.shapes:
  if min(t.top,t.left)<-px(1) or t.left+t.width>px(1281) or t.top+t.height>px(721):raise ValueError((i,t.name))
print('Slides, tables, notes:',len(deck.slides),sum(t.has_table for s in deck.slides for t in s.shapes),len(notes))
(tmp/fn.name).replace(fn)
from reportlab.platypus import SimpleDocTemplate,Paragraph,KeepTogether
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
for w in fonts:pdfmetrics.registerFont(TTFont(str(w),paths[w]))
for name in ['Script','QnA']:
 doc=SimpleDocTemplate(str(out/(name+'.pdf')),pagesize=(595,842),leftMargin=42,rightMargin=42,topMargin=40,bottomMargin=46)
 story=[]
 for b in read(name).strip().split('\n\n'):
  group=[]
  for l in b.splitlines():
   if not l.strip():continue
   h=l.startswith(('#','**'))
   size=19 if l.startswith('# ') else 14 if l.startswith('## ') else 11 if h else 10.5
   group.append(Paragraph(html.escape(l.strip('#* ').replace('**','')),ParagraphStyle('body',fontName='600' if h else '400',fontSize=size,leading=size*1.41,spaceAfter=5 if h else 9,textColor=HexColor('#175485' if h else '#161719'),keepWithNext=h)))
  story.append(KeepTogether(group) if len(group)>1 else group[0])
 def foot(c,d):
  c.setFont('500',9);c.drawString(42,24,'UDA-StrokeSeg   /   '+name);c.drawRightString(553,24,str(d.page))
 doc.build(story,onFirstPage=foot,onLaterPages=foot)
