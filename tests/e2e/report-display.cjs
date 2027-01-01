const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const origin=process.env.UDA_E2E_WEB_ORIGIN
assert(process.env.UDA_ISOLATED_TEST_DB==='1' && new URL(origin).hostname==='127.0.0.1')
async function run(){
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try {
 console.log('ready')
 for await(const line of require('node:readline').createInterface({input:process.stdin})){
 const {case:study,url,voxels}=JSON.parse(line)
 const p=await browser.newPage({viewport:{width:1920,height:1080},reducedMotion:'reduce'})
 const received=new Set()
 p.setDefaultTimeout(60000);await p.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort())
 p.on('response',r=>{
  if(r.status()===200 && (r.url().includes('/local-files/')||r.url()===url))received.add(r.url())
  if(r.status()>=400)console.error(r.status(),new URL(r.url()).pathname)
 })
 p.on('pageerror',e=>console.error(e.message))
 try{
 await p.goto(origin+'/login',{waitUntil:'domcontentloaded'})
 await p.fill('#login-username','lena.morgan')
 await p.fill('#login-password',process.env.UDA_DEMO_PASSWORD)
 await p.click('#login-credentials button[type=submit]')
 await p.getByRole('button',{name:/^Worklist/}).first().click({timeout:60000})
  const studyButton = p.locator('.rad-study-select').filter({hasText:study}).first()
  await studyButton.click({timeout:60000})
  await p.locator('.rad-preview-title h2').filter({hasText:study}).waitFor()
  await p.getByRole('button', {name:'Start reviewing', exact:true}).click()
 await p.waitForSelector('.reading-mode .workspace',{timeout:60000})
 if(voxels)await p.getByRole('button',{name:/Jump to lesion/}).click({timeout:90000})
 const result=await p.evaluate(async voxels=>{
 const start=performance.now()
 let panels
 while(performance.now()-start<40000){
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
 panels=Array.from(document.querySelectorAll('.scan .cs-viewport canvas')).filter(c=>c.clientWidth>0).map(c=>{
 const copy=document.createElement('canvas')
 copy.width=c.width;copy.height=c.height
 const ctx=copy.getContext('2d')
 ctx.drawImage(c,0,0)
 const data=ctx.getImageData(0,0,c.width,c.height).data
 let teal=0,gray=0
 const levels=new Set()
 for(let i=0;i<data.length;i+=4){
 const [r,g,b]=[data[i],data[i+1],data[i+2]]
 if(g-r>18&&b-r>18&&g>45)teal++
 if(r>12&&Math.abs(g-r)<3&&Math.abs(b-r)<3){gray++;levels.add(r)}
 }
 return {name:c.closest('.scan').querySelector('.sequence-label').innerText,gray,levels:levels.size,teal}
 })
 if(panels.length===3&&panels.every(x=>x.gray>500&&x.levels>16&&(!voxels||x.teal>5)))break
 }
 return {panels,slice:document.querySelector('.slice-feedback')?.innerText}
 },voxels)
 console.error(study,received.size,JSON.stringify(result))
 assert(received.has(url)&&received.size>=4)
 assert.equal(result.panels.length,3)
 assert(result.panels.every(x=>x.gray>500&&x.levels>16&&(!voxels||x.teal>5)))
 console.log(JSON.stringify(result))
 await p.locator('.scan-grid').screenshot({path:'notes/report/review/'+study+'.png'})
 }catch(e){console.error((await p.locator('body').innerText()).slice(0,550));await p.screenshot({path:'.cache/station-error.png'});throw e}
 finally{await p.close()}
 }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exit(1)})


