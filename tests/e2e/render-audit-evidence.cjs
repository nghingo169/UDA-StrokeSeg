// Render original Lighthouse HTML locally, without changing its report contents.
const puppeteer=require('../../.cache/report-lh/node_modules/puppeteer-core')
const {pathToFileURL}=require('url'),fs=require('fs')
const out='notes/report/review/lighthouse/'
async function render(){
 fs.mkdirSync(out,{recursive:true})
 const browser=await puppeteer.launch({executablePath:process.env.CHROME_BIN||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
 try{
 const page=await browser.newPage()
 await page.setRequestInterception(true)
 page.on('request',r=>/^https?:/.test(r.url())?r.abort():r.continue())
 const open=async path=>page.goto(pathToFileURL(path).href,{waitUntil:'load',timeout:60000})
 for(const key of ['workspace-audits','worklist-performance','ten-readers']){
  if(process.argv.includes('--workspace-chart') && key!=='workspace-audits')continue
  await open('notes/report/assets/'+key+'.svg')
  const size=await page.evaluate(()=>({width:document.documentElement.viewBox.baseVal.width,height:document.documentElement.viewBox.baseVal.height}))
  await page.setViewport({...size,deviceScaleFactor:2})
  await page.screenshot({path:out+key+'.png'})
 }

 if(process.argv.includes("--workspace-chart"))return
 for(const name of fs.readdirSync('.cache/lh-html').filter(x=>x.endsWith('.html'))){
  await page.setViewport(name.includes('snapshot')?{width:560,height:195,deviceScaleFactor:2}:{width:900,height:490,deviceScaleFactor:1.5})
  await open('.cache/lh-html/'+name)
  await page.waitForSelector('.lh-category',{timeout:15000})
  await page.evaluate(async()=>{await document.fonts.ready})
  await new Promise(r=>setTimeout(r,600))
  console.log(name,await page.evaluate(()=>document.body.innerText.slice(0,185)))
  await page.screenshot({path:out+name.replace('.html','.png')})
 }
 }finally{await browser.close()}
}
render().catch(e=>{console.error(e);process.exitCode=1})
