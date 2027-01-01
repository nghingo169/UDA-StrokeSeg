const {chromium}=require('playwright'),{pathToFileURL}=require('url'),path=require('path');
(async()=>{const b=await chromium.launch({channel:'chrome',headless:true});try{
const p=await b.newPage({viewport:{width:1280,height:720}});
const art=await b.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1.5});
const base=pathToFileURL(path.resolve('images')).href+'/';
await art.goto(base+"strokeseg-mark.svg");await art.goto(pathToFileURL(path.resolve("output/.latex/deck.html")).href);await art.setContent(`<style>body{margin:0;background:#fff}div{position:relative;overflow:hidden;background:radial-gradient(ellipse at right top,#263540,transparent 75%),#161719}#mast{width:1280px;height:132px}#closing{width:576px;height:720px}img{position:absolute}.m{filter:url(#cool);mask-image:linear-gradient(90deg,transparent,black 31%,black 79%,transparent)}#mast .m{width:385px;right:0;top:-56px}#closing .m{height:700px;left:-250px;top:10px;mask-image:linear-gradient(0deg,transparent,black 15%,black 88%,transparent)}.logo{right:42px;top:46px;width:40px}</style><svg style="position:absolute;width:0;height:0"><filter id="cool" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".18 .59 .06 0 0 .20 .68 .07 0 0 .21 .72 .07 0 0 0 0 0 1 0"/></filter></svg><div id="mast"><img class="m" src="${base}mri-spotlight.png"><img class="logo" src="${base}strokeseg-mark.svg"></div><div id="closing"><img class="m" src="${base}mri-spotlight.png"></div>`);
for(const id of ['mast','closing'])await art.locator('#'+id).screenshot({path:'output/.latex/'+id+'.png'});
await art.close();
await p.goto(pathToFileURL(path.resolve('output/.latex/deck.html')).href);
await p.emulateMedia({media:'print'});
const issues=await p.evaluate(async()=>{
await document.fonts.ready;
let err=[];for(let im of document.images)if(!im.naturalWidth)err.push(im.src)
for(let s of document.querySelectorAll('section')){
const a=s.querySelector('article'),h=s.querySelector('h2');
if(!a)continue;
// Distribute unused space between rows, preserving native table geometry in PowerPoint.
const rows=a.querySelectorAll(':scope > .rows > .row, :scope > .rows > p, :scope > table tr');
if(rows.length){
 const room=Math.max(0,490-a.offsetHeight);
 const step=Math.min(14,Math.floor(room/(2*rows.length)));
 if(step)for(const row of rows){
   const cells=row.tagName==='TR'?[...row.cells]:[row];
   for(const cell of cells)cell.style.paddingBlock=(parseFloat(getComputedStyle(cell).paddingTop)+step)+'px';
 }
}
const headings=a.querySelectorAll('.columns .row b');
if(headings.length){
 const height=Math.ceil(Math.max(...[...headings].map(el=>el.getBoundingClientRect().height)));
 for(const el of headings)el.style.minHeight=height+'px';
}
if(a.offsetHeight>s.querySelector('main').clientHeight-8)err.push([s.id,'body height',a.offsetHeight]);
for(let t of s.querySelectorAll('td,.stage,.row,article,main,nav a,h2,.split'))if(t.scrollWidth>t.clientWidth+2||t.scrollHeight>t.clientHeight+2)err.push([s.id,t.tagName,t.scrollWidth-t.clientWidth,t.scrollHeight-t.clientHeight])
}
return {err,outline:document.querySelectorAll('#s2 nav a').length,count:document.querySelectorAll('section').length,fonts:[...document.fonts].map(f=>f.status)}});
console.log(issues);if(issues.err.length||issues.count!==78||issues.outline!==18)throw Error('Layout check failed')
const fs=require('fs');
const pages=await p.evaluate(()=>[...document.querySelectorAll('section')].map(s=>{
 const rect=e=>e.getBoundingClientRect(),sr=rect(s),style=getComputedStyle,box=e=>{const r=rect(e);return [r.x-sr.x,r.y-sr.y,r.width,r.height]};
 const items=[],rules=[];
 function label(e){
 let c=style(e),links=e.closest('a'),lines=[],top=-100,range=document.createRange();
 const walk=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);
 for(let t; t=walk.nextNode();){
 if(e.tagName==='A'&&t.parentElement.tagName==='B')continue;
 for(let i=0;i<t.length;i++){
 range.setStart(t,i);range.setEnd(t,i+1);let r=range.getBoundingClientRect();
 if(!r.height)continue;
 if(Math.abs(r.y-top)>8){lines.push({x:r.x-sr.x,y:r.y-sr.y,text:''});top=r.y}
 lines.at(-1).text+=t.data[i]
 }}
 let [x,y,w,h]=box(e);
 if(e.tagName==='A'&&e.querySelector('b')){w-=56;x+=56}
 if(e.tagName==='A'&&e.querySelector('img')){y=lines[0].y;h=38}
 return {fill:e.querySelector('.bar')?'175485':e.closest('.gantt')&&[4,5].includes(e.cellIndex)?'E1E3E6':null,x,y,w,h,ty:lines[0]?.y,tag:e.tagName,lines:lines.map(l=>l.text.trim()).filter(Boolean),font:+parseFloat(c.fontSize),lh:parseFloat(c.lineHeight),color:c.color,weight:c.fontWeight,align:c.textAlign,link:links?.getAttribute('href')}
 }
 for(let e of s.querySelectorAll('header,h1,h2,figcaption,.stage b,.stage span,.institution,.degree,.term,.major,.mentor,.names>div,.date,footer span,footer a,nav b,nav a,.row>b,.row>div,.rows p,aside,.pair b,.pair p,.heroText>*,.hero footer,.demo a')){
 if(!e.textContent.trim())continue;let t=label(e);if(e.matches('nav b'))t.link=e.parentElement.getAttribute('href');items.push(t)
 }
 if(s.querySelector('.demo'))items.push({x:64,y:160,w:1152,h:40,font:24,lh:33.6,lines:[s.querySelector('.demo').firstChild.data],color:'rgb(22,23,25)',align:'center'})
 for(let e of s.querySelectorAll('footer,.row,.rows p,nav a,.report h1,.columns+aside')){let [x,y,w,h]=box(e);if(parseFloat(style(e).borderTopWidth))rules.push([x,y,w]);if(e.tagName==='H1')rules.push([x,y+h,w])}
 let pics=[...s.querySelectorAll('img')].map(e=>{let [x,y,w,h]=box(e),k=Math.min(w/e.naturalWidth,h/e.naturalHeight),a=e.naturalWidth*k,b=e.naturalHeight*k;return {src:e.getAttribute('src'),x:x+(w-a)/2,y:y+(h-b)/2,w:a,h:b}})
 let table=s.querySelector('table');
 let panel=s.querySelector('.path');
return {id:s.id,topic:s.dataset.topic||s.querySelector('h1').innerText,panel:panel&&box(panel),items,rules,pics,table:table&&[...table.rows].map(r=>[...r.cells].map(label))}
}));
fs.writeFileSync('output/.latex/layout.json',JSON.stringify(pages));
for(let [n,k] of [[78,'Defense'],[51,'20min']])await p.pdf({path:'output/UDA-StrokeSeg-'+k+'.pdf',printBackground:true,preferCSSPageSize:true,pageRanges:'1-'+n,outline:true})
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})