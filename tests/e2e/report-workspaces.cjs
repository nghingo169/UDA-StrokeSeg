const fs=require('fs'),assert=require('assert/strict'),{pathToFileURL}=require('url')
const url=process.env.UDA_E2E_WEB_ORIGIN
assert(process.env.UDA_ISOLATED_TEST_DB==='1'&&new URL(url).hostname==='127.0.0.1')
async function run(){
 const {snapshot,startTimespan}=await import(pathToFileURL('.cache/report-lh/node_modules/lighthouse/core/index.js'))
 const puppeteer=require('../../.cache/report-lh/node_modules/puppeteer-core')
 const browser=await puppeteer.launch({executablePath:process.env.CHROME_BIN,headless:true,defaultViewport:{width:1440,height:900}})
 const rows=[]
 const out='notes/report/review/lighthouse'
 fs.mkdirSync(out,{recursive:true})
 fs.mkdirSync('.cache/lh-html',{recursive:true})
 try{
 for(let trial=1;trial<=1;trial++)for(const [name,user,selector] of [['Radiologist home','lena.morgan','.radiologist-portal'],['Physician','maya.harris','.ph'],['HoD','thomas.nguyen','.hd'],['IT','alex.nguyen','.it-portal']]){
 const page=await browser.newPage()
 page.setDefaultTimeout(60000)
 await page.setRequestInterception(true)
 page.on("request",r=>r.url().startsWith(url+"/")||!r.url().startsWith("http")?r.continue():r.abort())
 page.on("response",r=>{if(r.url().endsWith("/auth/login"))console.log("auth",r.status())})
 try{
 await page.goto(url+'/login',{waitUntil:'domcontentloaded'})
 await page.waitForSelector('#login-username',{visible:true})
 await page.type('#login-username',user)
 await page.type('#login-password',process.env.UDA_DEMO_PASSWORD)
 async function audit(title,action,target){
 const {endTimespan}=await startTimespan(page,{flags:{onlyCategories:['performance']}})
 await action()
 await page.waitForSelector(target,{visible:true,timeout:60000})
 await new Promise(r=>setTimeout(r,2000))
 const {lhr:t}=await endTimespan()
 console.log('ready',title);const {lhr:s}=await snapshot(page,{flags:{onlyCategories:['accessibility','best-practices']}})
 assert(await page.$(target))
 const key=title.toLowerCase().replaceAll(' ','-')
 const {ReportGenerator}=await import(pathToFileURL('.cache/report-lh/node_modules/lighthouse/report/generator/report-generator.js'))
 for(const [kind,lhr] of [['snapshot',s],['timespan',t]]){
   fs.writeFileSync('.cache/lh-html/'+key+'-'+kind+'.html',ReportGenerator.generateReport(lhr,'html'))
 }
 await page.screenshot({path:out+'/'+key+'-workspace.png'})
 const row={trial,title,version:s.lighthouseVersion,accessibility:s.categories.accessibility.score,best:s.categories['best-practices'].score,metrics:Object.fromEntries(Object.entries(t.audits).filter(([k,a])=>typeof a.numericValue==='number').map(([k,a])=>[k,a.numericValue])),issues:Object.keys(s.audits).filter(k=>s.audits[k].score===0)}
 console.log(title,row.accessibility,row.best,Object.keys(row.metrics).length)
 rows.push(row);fs.writeFileSync(out+'/repeat.json',JSON.stringify(rows,null,2))
 }
 await audit(name,()=>page.evaluate(()=>document.querySelector('#login-credentials').requestSubmit()),selector)
 if(name==='Radiologist home'){
  await audit('Worklist',()=>page.evaluate(()=>Array.from(document.querySelectorAll('button')).find(b=>b.innerText.trim().startsWith('Worklist')).click()),'.rad-study-select')

  await audit('Reading station',async()=>{
    const choices = page.locator('.rad-study-select')
    if ((await choices.count()) > 1) {
      const second = choices.nth(1)
      const secondId = (await second.innerText()).trim()
      await second.press('Space')
      await page.locator('.rad-preview-title').getByRole('heading', {name:secondId, exact:true}).waitFor()
    }
    const studyButton = choices.first()
    const selectedId = (await studyButton.innerText()).trim()
    await studyButton.press('Enter')
    await page.locator('.rad-preview-title').getByRole('heading', {name:selectedId, exact:true}).waitFor()
    await page.getByRole('button', {name:'Start reviewing', exact:true}).click()
  },'.reading-mode .workspace')
 }
 }catch(e){console.error(name,e.message,await page.evaluate(()=>document.querySelector("#login-credentials")?.innerText))}finally{await page.close()}
 }
 }finally{await browser.close()}
 assert.equal(rows.length,6)
}
run().catch(e=>{console.error(e);process.exitCode=1})





