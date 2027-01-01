const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
try{
const page=await browser.newPage({viewport:{width:1440,height:900}, reducedMotion:"reduce"});
page.on('pageerror',e=>console.error('page',e.message));page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,210))});
await page.addInitScript(()=>{window.trace=[];new MutationObserver(()=>{let val=document.querySelector('.slice-feedback')?.textContent;if(val&&window.trace.at(-1)!==val)window.trace.push(val)}).observe(document,{subtree:true,characterData:true,childList:true})});
await page.route('**/*',async route=>{
const req=route.request(), url=new URL(req.url());
if(url.origin!==process.env.UDA_E2E_WEB_ORIGIN||req.method()!=='GET'||url.pathname.includes('/api/'))return route.abort();
if(url.pathname==='/src/main.tsx'){
const r=await route.fetch();let script=(await r.text()).split('const url =')[0];
await route.fulfill({response:r,body:script+`
import { CaseWorkspace } from "/src/features/radiologist/CaseWorkspace.tsx";
import "/src/features/radiologist/radiologist-portal.css";
const study={id:'AIS-2022-0079',patient:'BN-0079 ',age:53,sex:'Female',side:'Left',territory:'PCA',volume:0.3,clusters:4,measurementAvailable:true,seriesAvailable:true,seriesDepth:72,maskType:"AI_DRAFT",status:"Critical",slaAvailable:true,sla:6.6,nihss:17,nihssAvailable:true,missingModalities:[],criticalFlags:[],missingInputs:[],findings:{},qcStatus:'good'};
ReactDOM.createRoot(document.getElementById("root")).render(React.createElement("div",{className:"radiologist-portal reading-mode"},React.createElement(CaseWorkspace,{study,userId:"demo",onNext:()=>{},onBack:()=>{},notify:console.log,onUnsavedChange:()=>{}})));
`});return;}
if(url.pathname==='/src/services/niftiDataset.ts'){
await route.fulfill({contentType:'text/javascript',body:`
export function invalidateStudySeriesCache(){}
export async function loadAlignedIslesSeries(){
const cols=140,rows=180,depth=72,n=cols*rows*depth,mask=new Uint8Array(n);
const pixels=[65,99,129].map(val=>{const data=new Uint8Array(n);for(let i=0;i<n;i++){let x=i%cols,y=Math.floor(i/cols)%rows,z=Math.floor(i/(cols*rows)); if(((x-70)/54)**2+((y-90)/78)**2<1)data[i]=val;if(z===36&&((x-91)/8)**2+((y-113)/10)**2<1)mask[i]=1;}return data});
for(let j of [12,13,14])mask[j*cols*rows+j*cols+j*4]=1;
return {cols,rows,depth,spacing:[1,1,1],dwi:pixels[0],adc:pixels[1],flair:pixels[2],mask,maskAvailable:true,maskSource:{maskId:'test',versionNo:1,type:"AI_DRAFT",approvalStatus:"DRAFT"},heatmap:mask,voxelMl:.3/mask.reduce((a,b)=>a+b,0),voiRanges:[[25,235],[25,235],[25,235]]};
}`});return;}
if(url.pathname==='/src/services/workspaceApi.ts'){let r=await route.fetch();return route.fulfill({response:r,body:(await r.text()).replace(/async function saveClinicalNote\([^)]*\) \{/, '$& return {};')});}
await route.continue();
});
await page.goto(process.env.UDA_E2E_WEB_ORIGIN,{waitUntil:"domcontentloaded"});
const $=s=>page.locator(s).first(), click=async s=>$(s).click({timeout:20000});
await page.locator('.slice-feedback').first().waitFor({timeout:30000})
await page.waitForTimeout(1500)
const timings=await page.evaluate(async()=>{
 const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
 const feedback=document.querySelector('.slice-feedback')
 const measurements=[]
 for(let i=0;i<50;i++){
 const button=document.querySelector('[aria-label="'+(i%2?'Previous':'Next')+' slice"]')
 if(!button)throw Error('missing slice control')
 const before=feedback.textContent,start=performance.now()
 button.click()
 while(feedback.textContent===before && performance.now()-start<1500)await frame()
 if(feedback.textContent===before)throw Error('slice did not change')
 await frame()
 measurements.push([before,feedback.textContent,performance.now()-start])
 }
 return measurements
})
require('node:fs').writeFileSync('notes/report/review/slices.json',JSON.stringify(timings))
console.log('p95',timings.map(t=>t[2]).sort((a,b)=>a-b)[47])
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
