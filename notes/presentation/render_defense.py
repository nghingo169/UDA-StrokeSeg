from pathlib import Path
import pypdfium2 as pdf
import re,shutil
out=Path('output/.latex')
out.mkdir(parents=True,exist_ok=True)
web=Path('../../apps/web/src')
if (web/'styles/design-tokens.css').exists():
 css=(web/'styles/design-tokens.css').read_text(encoding='utf8')
 tokens=re.findall(r'(--ds-[\w-]+):\s*(#[a-f0-9A-F]+);',css)
 Path('images/theme.css').write_text(':root{'+''.join(k+':'+v+';' for k,v in tokens)+'}',encoding='utf8')
 for f in (web/'features/landing/fonts').glob('*'):
  if f.name.endswith('-latin.woff2') or f.name=='OFL.txt':shutil.copy(f,'images/'+f.name)
front=pdf.PdfDocument('images/FrontBackground.pdf')[0]
front.render(scale=1.5).to_pil().save(out/'cover.png')
for f in Path('figures').glob('*.pdf'):
 page=pdf.PdfDocument(str(f))[0];page.render(scale=min(5,2400/page.get_width())).to_pil().save(out/(f.stem+'.png'))
def source(n):return Path(n+'.tex').read_text(encoding='utf8')
parts=[source(n) for n in re.findall(r'\\input\{(contents/.*?)\}',source('presentation'))]
frames=[('Cover',''),('Presentation overview','')]+re.findall(r'\\begin\{frame\}(?:\[.*?\])?\{(.*?)\}(.*?)\\end\{frame\}','\n'.join(parts),re.S)
assert len(frames)==68,len(frames)
# Retain stable template IDs for CSS and the PowerPoint exporter.
assert frames[19][0].startswith('Technology stack') and frames[20][0]=='System Architecture'
frames[19],frames[20]=frames[20],frames[19]
def clean(t):
 t=re.sub(r'\\(?:textbf|texttt|emph)\{([^{}]*)\}',r'<b>\1</b>',t)
 return t.replace(r'\%', '%').replace('--','–').replace(r'\beta','β').replace(r'\times','×').replace(r'\mathrm{Dice}','Dice').replace(r'\cap ','∩').replace('$','').replace(r'\quad','  ').replace(r'\,',' ').strip()

def pic(s):
 f=Path(s+'.png')
 return '<img class="figure" src="'+('../../'+str(f.as_posix()) if f.exists() else f.name)+'">'
def body(items):
 rows=[]
 for v in items:
  t=clean(v).replace('<br/>',' ').replace('?.','?')
  t=re.sub(r'(\d) (ms|mm|mL|s|T|mm²/s)\b',r'\1&nbsp;\2',t)
  m=re.match('<b>(.*?)</b> *(.*)',t)
  if m:
   label=m[1].rstrip('.')
   if label.startswith('Week'):label=label.replace(', ','<br>',1)
   rows.append(f'<div class="row"><b>{label}</b><div>{m[2]}</div></div>')
  else:rows.append('<p>'+t+'</p>')
 return '<div class="rows">'+''.join(rows)+'</div>'
def table(b):
 rows=[re.sub(r'\\rowcolor\{.*?\}','',l).split('\\\\')[0].split('&') for l in b.splitlines() if ' & ' in l]
 widths={11:[.29,.13,.58],13:[.23,.34,.43],21:[.19,.405,.405],19:[.19,.29,.52],25:[.43,.19,.19,.19],26:[.31,.18,.18,.18,.15],31:[.256,.204,.54],44:[.32,.13,.14,.14,.14,.13],60:[.18,.34,.48]}[i]
 tail=b.split(r'\end{tabular}')[1].split(r'\small')[-1].strip()

 return '<table class="'+('metrics' if i in [25,26,44] else '')+'"><colgroup>'+''.join(f'<col style="width:{k*100}%">' for k in widths)+'</colgroup>'+''.join('<tr>'+''.join('<td>'+clean(cell)+'</td>' for cell in row)+'</tr>' for row in rows)+'</table><aside>'+clean(tail)+'</aside>'
doc=['<!doctype html><html lang="en"><meta charset="utf-8"><title>UDA-StrokeSeg</title><link rel="stylesheet" href="../../images/theme.css"><link rel="stylesheet" href="../../defense.css"><body>']
outline=[(3,'Practical context'),(4,'Existing problems'),(5,'Project motivation'),(6,'Project introduction'),(7,'Project objectives'),(8,'Practical and scientific significance'),(9,'Research problems'),(10,'Research questions'),(11,'Research scope'),(13,'Related studies and software systems'),(15,'Research gaps and project positioning'),(16,'Proposed solution'),(25,'Evaluation of the proposed solution'),(30,'Conclusion'),(31,'Graduation project plan'),(36,'References'),(37,'Demo'),(38,'Acknowledgements')]
order=list(range(1,20))+[21,20,67,47,54]+[x for x in range(22,69) if x not in (67,47,54)]
number={n:j for j,n in enumerate(order,1)}
brief={
17:["Before requesting a draft, the system checks that DWI, ADC and FLAIR belong to the same study.","If inference fails, the radiologist can proceed with manual review.","Once the radiologist signs the report, the physician can open it with the approved mask."],
53:["If no draft arrives within 180 seconds, the radiologist can start a manual review.","We still need to test whether a late prediction leaves the radiologist’s saved correction intact."],
57:["The worklist directs radiologists to assigned studies. Physicians access released findings.","Only the assigned radiologist can edit a mask and sign the report."]}
# Report headings by display order. The numeric source references stay in the rehearsal guide.
refs="""2.1.2 2.3.1 1.1 4.2 1.2 1.4 3.3 1.2.3 1.3.1 1.3.3 3.1 3.2.1 3.3 4.1 4.4 4.8 5.2 5.2 5.3.1 5.3.5 5.3.3 5.3.3 2.2.4 6.2.8.1 6.2.6 7.1.4 2.4.2 7.1.5.3 6.2.4 8.2 8 8.4 8.3.1 8.3.2 8.4.1 8.4.3 3 6.1.6 8 2 2.2.7 2.3.4 2.3.5 6.1.5 7.1.4 7.1.3 5.1.2 4.8.1 4.8.2 8.4.1 5.3.3 8.4.2 6.2.8.3 2.5.4 6.1.7 5.3.2 5.3.4 5.3.7 5.3.9 5.3.10 6.1.6 6.1.5 1.3.1 5.3.6 5.2.5 5.3.8""".split()
assert len(refs)==66
toc=Path('../report/main.toc')
if toc.exists():
 titles=dict(re.findall(r'numberline \{([0-9.]+)\}([^}]+)',toc.read_text(encoding='utf8')))
 Path('report-titles.txt').write_text(''.join(k+' '+titles[k]+'\n' for k in dict.fromkeys(refs)),encoding='utf8')
titles=dict(line.split(' ',1) for line in Path('report-titles.txt').read_text(encoding='utf8').splitlines())
headings={order[j+2]:titles[ref] for j,ref in enumerate(refs)}
headings.update({2:"Presentation outline",9:"Cross-center domain shift and clinical review",
 21:"Technology stack for the proposed system",19:"Technology solution and design alternatives",47:"Sequence diagram for mask revision",
 54:"Sequence diagram for clinical release",27:"Qualitative overlays of stroke lesions",
 32:"Cross-center validation and boundary sampling",36:"References",39:"Technical appendix",
 41:"Selective Fourier adaptation and Mean Teacher",51:"Consultation and conclusion",
 65:"Training and inference"})
flows={








46:[("Radiologist","Review and sign"),("Physician","Retrieve released findings"),("Department head and IT","Assignments and operations")],

51:[("Chair","Invite participants"),("Participants","Compare slices and record opinions"),("Assigned radiologist","Approve the clinical report")],

52:[("Weeks 1–7","Data checks and model comparison"),("Weeks 8–15","Workflow and acceptance tests"),("Weeks 16–17","Evidence review and delivery")],

53:[("Inference request","Track the processing deadline"),("Timeout","Open the study for manual review"),("Late result","Preserve the reader’s correction")],

57:[("Radiologist","Worklist → reading station"),("Physician","Released findings → clinical review"),("Department head","Assignments → workload review")],

58:[("Inference task","Study and model version"),("Mask revision","Parent revision, author and reason"),("Clinical report","Approved mask and measurements")],

65:[("Supervised training","Labeled source MRI"),("Domain adaptation","Unlabeled target MRI"),("Inference","Fixed checkpoint → lesion mask")],

66:[("Input","DWI, ADC and FLAIR"),("Residual 3D U-Net","Shared image representation"),("Prediction heads","Lesion mask and boundary distance")]}

from datetime import date,timedelta
# Week, contributors in coordination order, category, task.
tasks=[
(1,"Nghi","Data","Verify disjoint study groups."),
(2,"Nghi","Infrastructure","Set up services and test access for all four roles."),
(3,"Thien","Inference","Save a reference mask and record cold and warm timings."),
(4,"—","Holiday","Lunar New Year break."),
(6,"Thien","Baselines","Score four baselines against expert masks."),
(7,"Thien","Ablations","Compare seven matched conditions."),
(8,"Nghi","Study intake","Dispatch each valid study once and isolate incomplete transfers."),
(9,"Nghi","Manual review","Allow manual review after 180 s and preserve edits if a draft arrives late."),
(10,"Nghi","PDF export","Match each export to the signed mask and deny unauthorized access."),
(11,"Ngan, Nghi","Feedback","Link feedback to the signed report and verify receipt in a second session."),
(12,"Ngan","Consultation","Reject stale edits and recover the review after reconnection."),
(13,"Ngan, Nghi","Performance","Measure viewer latency and block activation if model checks fail."),
(14,"Nghi, Ngan","Reliability","Test 50 studies per day with 10 concurrent users. Restore signed records and verify access."),
(15,"Ngan","Usability","Test with at least five users after up to 15 minutes of orientation. Target 90% unaided completion."),
(16,"Thien, Nghi, Ngan","Acceptance","Map 44 use cases and four research questions to evidence. Assign unresolved defects."),
(17,"Nghi, Thien, Ngan","Handover","Deliver the release, setup guide and tests. Reproduce a de-identified case and verify its signed mask.")]
def dates(n):
 start=date(2027,1,11)+timedelta(weeks=n-1)
 return [d.strftime('%d %b') for d in (start,start+timedelta(days=13 if n==4 else 6))]
def grid(rows,widths,caption,kind):
 return '<table class="'+kind+'"><colgroup>'+''.join(f'<col style="width:{x}px">' for x in widths)+'</colgroup>'+''.join('<tr>'+''.join('<td>'+x+'</td>' for x in row)+'</tr>' for row in rows)+'</table><aside>'+caption+'</aside>'
def schedule(i):
 if i==31:
  rows=[['Project week']+[str(w) for w in range(1,18)]]
  for name,start,end in [('Data and setup',1,2),('Reference prediction',3,3),('Model comparison',6,7),('Clinical workflow',8,12),('Performance and recovery',13,14),('Usability testing',15,15),('Acceptance and release',16,17)]:
   rows.append([name]+['<span class="bar"></span>' if start<=w<=end else '' for w in range(1,18)])
  return grid(rows,[336]+[48]*17,'The project runs from 11 Jan to 9 May 2027, with 15 working weeks. Weeks 4 and 5 are the Lunar New Year break. Dates from week 13 are provisional.','gantt')
 start,end,caption={
 32:(1,7,'The first person listed coordinates the work. We propose a separate test of boundary sampling across all 54 D3 studies.'),
 33:(8,12,'A delayed prediction must preserve the saved correction. Feedback must reach the assigned reader without changing the treatment plan.'),
 34:(13,15,'Dates are provisional. At the 95th percentile, our targets are 3 s for opening a study, 200 ms for viewer actions, 5 s for revision updates and 180 s from receipt to draft.'),
 35:(16,17,'These dates are provisional. After handover, we plan to review cases 0197 and 0241 and test the model on independent 1.5 T and 3 T scans.')}[i]
 rows=[['Week','Member','Category','Task','Start date','End date']]
 for n,team,category,task in tasks:
  if start<=n<=end:rows.append(['4–5' if n==4 else str(n),team,category,task,*dates(n)])
 return grid(rows,[82,166,185,449,137,133],caption,'weeks')

headings.update({31:"Graduation project Gantt chart (2027)",32:"Data preparation and model evaluation",33:"Clinical workflow integration",34:"System and usability testing",35:"Acceptance review and handover"})
# Full report exhibits remain embedded at source resolution.
database_groups=[(87, 'One account can hold several roles', 'Identity, authentication and access.'), (88, 'Each study links a patient, scanner and MRI series', 'Clinical records and imaging acquisition.'), (89, 'Each inference task records the model version', 'AI models and domain adaptation.'), (90, 'Each mask revision retains its measurement history', 'Segmentation, feedback and lesion measurements.'), (91, 'The signed report identifies the approved mask', 'Reporting and consultation.'), (92, 'Audit events refer to the original study', 'Governance and audit.')]
figure_captions={'fig26': 'Figure 26. Clinical services, asynchronous processing and storage boundaries in the target architecture.', 'fig29': 'Figure 29. Adjusting the segmentation mask, recalculating measurements, and updating the suggestion.', 'fig30': 'Figure 30. Confirmation of the clinical impression and release of a signed version.', 'fig32': 'Figure 32. Study ownership, imaging evidence and clinical records in the conceptual data model.'}
exhibits={
 20:("fig26","Study processing and clinical review",[
 ("Access control","FastAPI verifies the session, the study assignment and the requested action before returning images."),
 ("Background processing","A worker processes the queued MRI study while the radiologist reviews the original images."),
 ("Result storage","The service links the draft mask and its measurements to the study ID. The reader can continue manually if inference times out.")]),
 67:("fig32","Study records and mask revisions",[
 ("Study ID","One patient can have several examinations. Each study groups the MRI series and identifies the assigned reader."),
 ("Mask ID","Each correction creates a new mask with a reference to its parent. Earlier contours and measurements remain available."),
 ("Report version","A signed report records which mask the reader approved. A later edit leaves that version available to the physician.")]),
 47:("fig29","Revision checks and measurement updates",[
 ("Submit the edit","The reading station sends the corrected contour and the ID of the mask that the radiologist opened."),
 ("Check for conflicts","If another session has saved a newer revision, the service rejects the stale edit and asks the reader to reload."),
 ("Save the revision","For a valid edit, the service stores a new mask and recomputes lesion volume and region count.")]),
 54:("fig30","Report signing and retrieval",[
 ("Review findings","The assigned radiologist checks the mask and measurements, confirms the clinical impression and re-enters the password."),
 ("Record approval","The service verifies the assignment and records the approved mask revision with the signed report."),
 ("Retrieve the report","The physician opens the approved findings and their original mask, even if a newer draft exists.")])}
extra_rows={
 12:("Evaluation boundary","The study tests segmentation accuracy and whether the system preserves signed findings. It does not measure treatment decisions or patient outcomes."),
 14:("Project focus","UDA-StrokeSeg follows a corrected MRI mask through measurement and sign-off. Published product descriptions alone cannot establish comparative accuracy."),
 22:("Evaluation","On held-out scans, compare the predicted mask with the expert reference using Dice, lesion F1, boundary distance and absolute volume difference."),
 40:("Joint training","Both heads share the encoder. The distance task gives the model information about how far each voxel lies from the lesion boundary."),
 42:("Proposed comparison","Keep the loss and data split fixed. Change only the negative sampling rule to estimate its contribution to boundary accuracy."),
 59:("Verification","Open an earlier signed report after saving a correction. Check that its mask and measurements still match the original release."),
 62:("Concurrent review","If a second session submits an outdated revision, the viewer retrieves the latest mask before the reader retries the edit."),
 63:("Output geometry","Map the predicted mask to the original DWI grid. Verify its spatial alignment before displaying the contour and reporting lesion volume."),
 64:("Reference comparison","Use the original voxel spacing to compute lesion volume. Compare the prediction and expert mask on the same grid to avoid spatial mismatch.")}
interpretation={
 8:"We can verify the reported volume by recalculating it from the approved mask. A clinical study would be needed to measure any change in reporting time or patient outcomes.",
 30:"We will test the model on scans from other acquisition settings. In parallel, we will check that a physician can recover the approved mask after a correction.",
 55:"A consultation can continue after the reader saves a new mask. Reviewers therefore need to identify the revision under discussion before the radiologist signs the findings.",
 5:"The model can learn from unlabeled scans at a new site. A radiologist still needs to check the contour before a physician uses the reported volume.",
 7:"We compare predictions with expert masks on held-out scans. To test the review process, we reopen a signed report after a later edit and check which mask appears.",
 10:"RQ1–RQ3 use paired comparisons on the same scans. RQ4 follows one study through editing, sign-off and retrieval under different user roles.",
 11:"D3 measures performance on unseen cases from the same acquisition group used for adaptation. D2 tests how well the same model handles a different FLAIR acquisition without additional training.",
 15:"A case can score well on Dice even when the model misses a small lesion. If the reader adds that lesion, the report must reflect the revised volume.",
 23:"To verify the result, reopen the report in the physician’s session and compare its mask with revision 2.",
 25:"Lesion F1 rose from 0.6316 to 0.7375. Mean Dice increased by just 0.0042 because it measures voxel overlap and gives more weight to larger lesions.",
 26:"Removing Fourier transfer reduced Dice on both D3 and D2. The contrastive ablation also removed boundary sampling, so a separate experiment must isolate the effect of sampling.",
 60:"We record the study ID, revision and outcome so that a reviewer can repeat a failed test on the same data after a fix."}
for i in order:
  title,b=frames[i-1]
  if i==1:
   doc.append("""<section id="s1" class="report"><div class="institution">Vietnam National University Ho Chi Minh City<br>Ho Chi Minh City University of Technology<br>Faculty of Computer Science and Engineering</div><img src="../../images/front-logo-bk.png"><div class="degree">Specialized project</div><div class="term">Semester 261 - Academic year 2026-2027</div><h1>UDA-StrokeSeg: An AI-based diagnostic support system<br>for acute ischemic stroke using lesion segmentation<br>on multi-center MRI</h1><div class="major">Major: Computer Science - Council 5CC</div><div class="mentor">Supervisor: Assoc. Prof. Vo Thi Ngoc Chau, PhD</div><div class="names"><div>Ngo Tieu Nghi<br><small>2352799</small></div><div>Le Phuoc Minh Thien<br><small>2353132</small></div><div>Pham Thanh Bao Ngan<br><small>2352797</small></div></div><div class="date">Ho Chi Minh City, December 2026</div></section>""")
   continue
  if i==38:
   doc.append("""<section id="s38" class="hero"><div class="heroText"><strong>18 - Acknowledgements</strong><h1>Thank you</h1><div class="subtitle">We thank our supervisor, Assoc. Prof. Vo Thi Ngoc Chau, PhD, for her guidance throughout the project.</div><div class="super">We welcome questions and feedback from the council.</div></div></section>""")
   continue
  title=re.sub(r'^A\d+\. ','',clean(title)).replace('Research Scope – ','').replace('Related Work – ','').replace('What would count as a successful workflow test?','Workflow acceptance criteria').replace('The best contour and volume scores differ','Boundary accuracy and volume error').replace('Graduation project schedule for 2027','Graduation project schedule for 2027')
  if i in range(4,21) or i in [23,24,39] or i>=42:title=' '.join([v if j==0 or v.isupper() or v=='MRI' else v.lower() for j,v in enumerate(title.split())])

  topic=headings[i]
  if i==2:section="00 - Overview"
  elif i==39:section="A00 - Supporting material"
  elif number[i]>42:section=f"A{number[i]-42:02} - Technical appendix"
  else:section=[f"{j:02} - {label}" for j,(start,label) in enumerate(outline,1) if number[start]<=number[i]][-1]
  doc.append(f'<section id="s{i}" data-topic="{topic}"><header>{section}</header><h2>{topic}</h2><main><article>')
  items=re.findall(r'^\\item (.+)$',b,re.M)
  imgs=re.findall(r'includegraphics\[.*?\]\{(.*?)\}',b)
  if 31<=i<=35:content=schedule(i)
  elif i in (2,39):
   links=outline if i==2 else [(int(n),t.split('quad')[-1].strip()) for n,t in re.findall(r'hyperlink\{detail(\d+)\}\{(.*?)\}',b)]

   if i==39:
    links=[(68 if n==67 else n,{46:"Clinical use cases",53:"Inference timeout",67:"Clinical interfaces"}.get(n,t)) for n,t in links]
   content='<nav style="grid-template-rows:repeat('+str((len(links)+1)//2)+',1fr)">'+''.join(f'<a href="#s{n}"><b>{(j if i==2 else number[n]+10):02d}</b>{t}</a>' for j,(n,t) in enumerate(links,1))+'</nav>'
  elif i==8:content=body(["<b>Practical significance</b>A radiologist who finds a second lesion can add it to the draft mask and check the revised volume and region count. If the radiologist later makes another correction, the physician can still retrieve the mask and measurements used in the earlier report.","<b>Scientific significance</b>We tested seven configurations on the same scans. The model with the smallest boundary error did not give the closest volume estimate. Because we removed the contrastive loss and boundary sampling together, we need a separate test to isolate the effect of sampling."])
  elif i in exhibits:
   filename,detail,summary=exhibits[i]
   doc[-1]=f'<section class="plate" id="s{i}" data-topic="{topic}"><main><article>'+pic('figures/'+filename)+f'</article></main><div class="plateTitle"><header>{section}</header><h2>{topic}</h2></div><figcaption>{figure_captions[filename]}</figcaption></section>'
   if i==67:
    for fig,heading,caption in database_groups:
     doc.append(f'<section class="plate" id="db{fig}" data-topic="{heading}"><main><article>'+pic(f'figures/fig{fig}')+f'</article></main><div class="plateTitle"><header>{section}</header><h2>{heading}</h2></div><figcaption>Figure {fig}. {caption}</figcaption></section>')
   doc.append(f'<section id="detail{i}" data-topic="{detail}"><header>{section}</header><h2>{detail}</h2><main><article>')
   content=body(['<b>'+a+'</b>'+b for a,b in summary])
  elif i==42:content=body(['<b>Source supervision.</b> Combine Dice and focal loss (γ = 2.0, α = 0.65). The second head predicts clipped signed distances with a weight of 0.25.','<b>Target selection.</b> Inside the eroded brain mask, require ADC in the range (0.20–0.62) × 0.001 mm²/s and a DWI z-score above 0.5.','<b>Boundary sampling.</b> Select difficult background voxels near the source contour. The current ablation removes this rule along with the contrastive loss.'])
  elif i==64:content=body(['<b>Input x.</b> Stack DWI, ADC and FLAIR into a tensor of size 3 × H × W × D. The binary reference mask has size H × W × D.','<b>Voxel prediction.</b> Fit the network with labeled source pairs and unlabeled target scans. The sigmoid output gives a lesion probability for each voxel.','<b>Decision rule.</b> Keep voxels with probability ≥ 0.40. Remove connected components smaller than 0.05 mL and map the result to the original DWI grid.'])
  elif i==37:content='<div class="demo">We will edit a draft mask, sign the report and reopen it as the physician.<a href="https://uda-strokeseg.vercel.app/"><img src="../../images/web-qr.png">uda-strokeseg.vercel.app</a></div>'
  elif i==68:content='<div class="pair">'+''.join('<div><b>'+label+'</b>'+pic(img)+'<p>'+msg+'</p></div>' for label,img,msg in zip(['Radiologist','Stroke physician'],imgs,['Radiologists can see their assigned studies and resume unfinished drafts.','Physicians can open signed reports and check which plans still need follow-up.']))+'</div>'
  elif 'tabular' in b:content=table(b)
  elif i in flows:
   labels=''.join('<div class="stage"><b>'+a+'</b><span>'+c+'</span></div>' for a,c in flows[i])
   content='<div class="split process"><div class="path">'+labels+'</div>'+body(brief.get(i,items))+'</div>'
  elif i in brief:content='<div class="split">'+pic(imgs[0])+body(brief[i])+'</div>'
  elif imgs and items:content='<div class="split">'+pic(imgs[0])+body(items)+'</div>'
  elif imgs:content=pic(imgs[0])+('<aside>Only the assigned radiologist can edit a mask and sign the report.</aside>' if i==57 else '')
  else:content=body(items)
  content=content.replace("Which contour?","Approved revision").replace("Which model?","Model selection").replace("Still open","Remaining evidence").replace("How we used the scans","Role in the evaluation").replace("What the authors studied","Research focus").replace("Our design choice","Design implication").replace("Next decision","Further evaluation")
  if i in extra_rows:
   label,detail=extra_rows[i]
   content=content[:-6]+'<div class="row"><b>'+label+'</b><div>'+detail+'</div></div></div>'
  if i==6:content=content.replace('</div></div>','<p>The physician retrieves the signed findings together with the mask used to calculate the reported volume.</p></div></div>')
  if i in (5,7,8,15,30):content='<div class="columns">'+content+'</div>'
  if i in interpretation:content+='<aside>'+interpretation[i]+'</aside>'
  doc.append(content+f'</article></main></section>')
(out/'deck.html').write_text(''.join(doc)+'</body></html>',encoding='utf8')
