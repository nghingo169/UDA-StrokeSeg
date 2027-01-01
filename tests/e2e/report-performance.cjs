// npm install --prefix .cache/report-lh lighthouse@12
// Build apps/web, then run tests/run_isolated.py report-performance
const {chromium}=require('playwright'), fs=require('node:fs'), {pathToFileURL}=require('node:url')
const {UDA_API_BASE:api,UDA_E2E_WEB_ORIGIN:url,UDA_DEMO_PASSWORD:password}=process.env
if(process.env.UDA_ISOLATED_TEST_DB!=='1'||![url,api].every(x=>new URL(x).hostname==='127.0.0.1')) throw Error('isolated loopback required')
const out='notes/report/review/', result={node:process.version,load:[],pages:[],lh:[]}
function save(){fs.writeFileSync(out+'performance.json',JSON.stringify(result,null,2))}
async function run(){
 const login=await fetch(api+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:'lena.morgan',password})})
 if(!login.ok)throw Error(login.status)
 const headers={Authorization:'Bearer '+(await login.json()).access_token}
 for(const n of [1,5,10,20,30,50,1]){
  const times=[],start=performance.now()
  await Promise.all(Array.from({length:n},async()=>{
   for(let i=0;i<Math.max(5,Math.ceil(100/n));i++){
    const t=performance.now()
    try{const r=await fetch(api+'/studies',{headers,signal:AbortSignal.timeout(5000)})
     await r.arrayBuffer();times.push([r.status,performance.now()-t])}catch{times.push([0,performance.now()-t])}
   }
  }))
  const ms=performance.now()-start,ok=times.filter(x=>x[0]===200).map(x=>x[1]).sort((a,b)=>a-b)
  const row={n,ms,count:times.length,passed:ok.length,p95:ok[Math.ceil(ok.length*.95)-1],rps:1000*ok.length/ms}
  console.log(row);result.load.push({...row,times});save()
  if(ok.length<times.length*.95)break
 }
 const browser=await chromium.launch({channel:'chrome'})
 try{
 result.chrome=browser.version()
 for(const [width,height] of [[1920,1080],[1440,900],[1366,768],[1024,768],[390,844]]){
 const p=await browser.newPage({viewport:{width,height}})
 for(let i=0;i<2;i++){
 await p.goto(url);await p.waitForLoadState('networkidle')
 result.pages.push({width,i,...await p.evaluate(()=>({overflow:document.documentElement.scrollWidth-innerWidth,inputs:document.querySelectorAll('input').length,dcl:performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd,resources:performance.getEntriesByType('resource').map(r=>[new URL(r.name).pathname,r.startTime,r.duration,r.transferSize])}))});save()
 }
 await p.close()
 }
 }finally{await browser.close()}
 const {default:lh}=await import(pathToFileURL('.cache/report-lh/node_modules/lighthouse/core/index.js'))
 const launcher=await import(pathToFileURL('.cache/report-lh/node_modules/chrome-launcher/dist/index.js'))
 const chrome=await launcher.launch({chromePath:process.env.CHROME_BIN,chromeFlags:['--headless','--disable-extensions']})
 try{for(const preset of ['desktop','mobile'])for(let i=0;i<5;i++){
 const config=preset==='desktop'?(await import(pathToFileURL('.cache/report-lh/node_modules/lighthouse/core/config/desktop-config.js'))).default:undefined
 const {lhr}=await lh(url,{port:chrome.port,onlyCategories:['performance','accessibility','best-practices']},config)
 const row={preset,version:lhr.lighthouseVersion,...Object.fromEntries(Object.entries(lhr.categories).map(([k,v])=>[k,v.score])),...Object.fromEntries(['first-contentful-paint','largest-contentful-paint','total-blocking-time','cumulative-layout-shift','speed-index'].map(k=>[k,lhr.audits[k].numericValue]))}
 console.log(row);result.lh.push(row);save()
 }}finally{await chrome.kill()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
