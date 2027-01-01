from pathlib import Path
from pypdf import PdfWriter,PdfReader
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader
from io import BytesIO
import json
pages=json.loads(Path('output/.latex/layout.json').read_bytes())
w=PdfWriter()
for i,n in [(3,3),(4,17),(6,7),(16,20),(17,21),(21,26),(23,32),*((n-63,n) for n in range(87,93)),(31,29),(33,30),(37,33),(40,52),(59,25),(63,42),(64,58),(65,28),(68,27),(69,31),(76,33),(77,34),(78,36),(78,37)]:
 f=Path(f'figures/fig{n}.pdf')
 if f.exists():r=PdfReader(f)
 else:
  im=ImageReader(str(f.with_suffix('.png')))
  a,b=im.getSize();buf=BytesIO()
  c=canvas.Canvas(buf,pagesize=(a/2,b/2));c.drawImage(im,0,0,width=a/2,height=b/2,mask='auto');c.save()
  r=PdfReader(buf)
 w.add_page(r.pages[0])
 label=pages[i-1]['topic']
 if i==78:label+=' - '+('Radiologist' if n==36 else 'Physician')
 parent=w.add_outline_item(f'{i:02} - {label}',len(w.pages)-1)
 # Zoom views share the full-resolution image with the overview page.
 focus={
  88:[('Patient and study',.20,0,.60,.65),('Study and series',.41,0,.81,.66),('Scanner and site',0,.56,.39,.88)],
  90:[('Inference and mask',0,.30,.49,.78),('Mask and measurements',.25,.30,.75,1),('Measurements and suggestion',.52,.28,1,1)],
  91:[('Report and approved mask',0,.34,.66,.82),('Consultation and minutes',.35,0,1,.32),('Consultation members',.69,.69,1,1)]}
 for title,x0,y0,x1,y1 in focus.get(n,[]):
  zoom=w.add_page(r.pages[0])
  width,height=float(zoom.mediabox.width),float(zoom.mediabox.height)
  zoom.cropbox.lower_left=(width*x0,height*(1-y1))
  zoom.cropbox.upper_right=(width*x1,height*(1-y0))
  w.add_outline_item(title,len(w.pages)-1,parent=parent)
w.write('output/Diagram-details.pdf')
print(len(w.pages))