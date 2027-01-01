const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const {BASE,UDA_E2E_PASSWORD}=process.env;
const accounts = [
 ["radiologist","lena.morgan","studies","Worklist"],
 ["physician","maya.harris","studies","Patient worklist"],
 ["hod","thomas.nguyen","governance/overview","Department cases"],
 ["it","alex.nguyen","admin/overview","Ops dashboard"],
];
const arrived=(page,path,method="GET")=>page.waitForResponse(r=>new URL(r.url()).pathname==="/api/v1/"+path && r.request().method()===method,{timeout:60000});
async function login(page,name,role,endpoint,base,password){
 await page.goto(base+"/#sign-in");
 assert.ok(new URL(page.url()).origin===base,"Unexpected sign-in origin");
 await page.locator("#login-username").fill(name);
 await page.locator("#login-password").fill(password);
 const auth=arrived(page,"auth/login","POST");
 const home=arrived(page,endpoint);
 home.catch(()=>{});
 await page.locator("form").filter({has:page.locator("#login-password")}).locator("[type=submit]").click();
 const response=await auth;
 assert.equal(response.status(),200,"Login HTTP "+response.status());
 assert.equal((await response.json()).role,role);
 const data=await home;
 assert.equal(data.status(),200,"Workspace HTTP "+data.status());
 await page.locator('button[aria-current="page"]').first().waitFor();
 return data.json();
}
async function resumeWorkspace(page,account,base,password,expectedCount){
 const [role,name,endpoint,label]=account;
  const data=await login(page,name,role,endpoint,base,password);
  console.log(role,"login + workspace",Array.isArray(data)?data.length:"OK");
  const nav=page.locator("nav button").filter({hasText:label}).first();
  const saved=arrived(page,"auth/location","PUT");
  await nav.click();
  assert.equal((await saved).status(),204);
  await page.waitForTimeout(700);
  const resumed=arrived(page,"auth/resume","POST");
  // Ignore requests still finishing from the document being replaced.
  const refreshed=resumed.then(()=>arrived(page,endpoint));
  refreshed.catch(()=>{});
  await page.reload();
  const session=await resumed;
  assert.equal(session.status(),200);
  const state=await session.json();
  assert.equal(state.role,role);
  assert.equal(state.page,label);
  const loaded=await refreshed;
  assert.equal(loaded.status(),200);
  if(Array.isArray(data)){
   if(expectedCount) assert.equal(data.length,expectedCount);
   assert.deepEqual((await loaded.json()).map(s=>s.id).sort(),data.map(s=>s.id).sort());
  }
  await page.locator('button[aria-current="page"]').filter({hasText:label}).first().waitFor();
  console.log(role,"database state restored after reload",label);
  return loaded.json();
}
module.exports={accounts,resumeWorkspace};
async function run(browser,account){
 const [role]=account;
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 page.setDefaultTimeout(45000);
 const errors=[];
 page.on("pageerror",e=>errors.push(e.name));
 page.on("response",r=>{if(r.status()>=400&&r.url().startsWith(BASE+"/api/")) errors.push(r.status()+":"+new URL(r.url()).pathname.split("/")[3])});
 try{
  const data=await resumeWorkspace(page,account,BASE,UDA_E2E_PASSWORD,60);
  await page.screenshot({path:".cache/retained-"+role+".png"});
  const more={
   radiologist:["Reports","Consultation","Schedule","Worklist"],
   physician:["Cases","Consultation","My schedule"],
   hod:["Dashboard","Doctors","Assignment policy","Consultation","My schedule"],
   it:["Accounts","Model versions","Quarantine & backups","Audit log","My schedule"]
  };
  for(const title of more[role]){
   const item=page.locator("nav button").filter({hasText:title}).first();
   await item.waitFor({timeout:10000});
   const persisted=arrived(page,"auth/location","PUT");
   await item.click();
   assert.equal((await persisted).status(),204);
   await page.waitForLoadState("domcontentloaded");
   await page.waitForTimeout(900);
   console.log(role,title);
  }
  if(role==="radiologist"){
   const coverage=await page.evaluate(async records=>{
    const {mapLiveStudy}=await import("/src/hooks/useStudies.ts");
    const notes=await import("/src/features/radiologist/diagnosticReport.ts");
    const counts={working:0,signed:0,issues:0};
    for(const record of records){
     const s=mapLiveStudy(record);
     const consultation=notes.consultationDiagnosticNote(s);
   if(/DEMO|[ạ-ỹĐđ]/iu.test(consultation.text) ||
      !/^Technique:\n[\s\S]+\n\nFindings:\n[\s\S]+\n\nImpression:\n[\s\S]+\n\nRecommendation:\n/.test(consultation.text)) counts.issues++;
   if(consultation.source==="Signed report"){
      counts.signed++;
      if(consultation.text!==(s.clinicalNote||"").trim()) counts.issues++;
      if(!consultation.text.includes(Number(s.volume).toFixed(2)+" mL") ||
         !consultation.text.includes(s.clusters+" segmented region")) counts.issues++;
      continue;
     }
     counts.working++;
     const generated=notes.buildDiagnosticNote(s,notes.workingAssessment(s).value,s.volume,s.clusters,s.measurementAvailable);
     const saved=s.clinicalNoteDraft??s.clinicalNote;
     const station=saved?notes.refreshLegacySuggestedNote(saved,generated,s):s.inferenceNote??notes.serializeDiagnosticNote(generated);
     const labels=notes.parseDiagnosticNote(station,s).Findings.split("\n").map(line=>line.split(":")[0]);
     if(station.trim()!==consultation.text || /[ạ-ỹĐđ]/u.test(station) ||
       labels.join("|")!=="• Diffusion|• FLAIR|• Core & score|• Hemorrhage|• Mass effect|• Vessels|• Other findings") counts.issues++;
    }
    return counts;
   },data);
   console.log("Note comparison",coverage);
   assert.equal(coverage.issues,0);
   if(process.env.UDA_CHECK_SIGNED==="1"){
    page.setDefaultTimeout(60000);
    await page.locator("nav button").filter({hasText:"Consultation"}).first().click();
    await page.locator(".desk-tabs").getByText(/Finalized/i).first().click();
    const row=page.getByRole("table",{name:"Consultation sessions"}).getByRole("row").filter({hasText:/Finalized/i}).first();
    await row.waitFor();
    const label=await row.innerText();
    const study=data.find(s=>label.includes(s.id));
    assert.ok(study?.report_version,"Expected signed case");
    await row.click();
    console.log("Finalized case selected",study.id);
    await page.getByRole("button",{name:/View minutes/i}).first().click();
    await page.getByRole("button",{name:/Review MRI/i}).first().click();
    await page.locator("#consult-tab-notes").click();
    await page.locator("#consult-panel-notes summary").filter({hasText:/Study note/i}).click();
    const panel=page.locator("#consult-panel-notes .cx-study-note");
    await panel.getByText("Recommendation",{exact:true}).waitFor();
    const consultation=await panel.innerText();
    const values=await panel.locator("dd").allTextContents();
    assert.equal(values.length,7);
    assert.ok(!/DEMO|[ạ-ỹĐđ]/iu.test(consultation));
    await page.locator(".cs-viewer-status").first().waitFor({state:"hidden",timeout:60000});
    const jump=page.getByRole("button",{name:/Jump to lesion/i}).first();
    await jump.click();
    await page.waitForTimeout(900);
    const slice=await page.getByText(/^Slice [0-9]+\s*\//).first().innerText();
    const target=Number(slice.match(/[0-9]+/)[0])-1;
    await page.screenshot({path:".cache/retained-consultation.png"});
    const matches=await page.evaluate(async ({id,version,room})=>{
     const {loadAlignedIslesSeries}=await import("/src/services/niftiDataset.ts");
     const shared=await loadAlignedIslesSeries(id,false,room);
     const signed=await loadAlignedIslesSeries(id,true,undefined,version);
     return shared.maskAvailable && signed.maskAvailable &&
       signed.mask.length===shared.mask.length && signed.mask.every((v,i)=>shared.mask[i]===v);
    },{id:study.id,version:study.report_version,room:label.match(/CON-AIS-[\d-]+/)?.[0]});
    assert.ok(matches,"Signed and source contours differ on the DWI display grid");
    console.log("Signed and consultation overlays match voxel for voxel");
    console.log("Consultation signed findings rendered");
    await page.goto(BASE+"/?study="+encodeURIComponent(study.id));
    const result=page.locator(".result-detail");
    await result.getByText("Recommendation",{exact:true}).waitFor();
    assert.ok((await result.innerText()).includes(study.id));
    assert.deepEqual(await result.locator("dd").allTextContents(),values);
    await result.locator(".cs-viewport canvas").first().waitFor({timeout:60000});
    await result.locator(".cs-viewer-status").first().waitFor({state:"hidden",timeout:60000});
    const slider=result.locator('input[type="range"]');
    const delta=target-Number(await slider.inputValue());
    for(let i=0;i<Math.abs(delta);i++) await slider.press(delta<0?"ArrowLeft":"ArrowRight");
    await page.waitForTimeout(900);
    await page.screenshot({path:".cache/retained-signed.png"});
    console.log("Reading Station matches all seven Consultation findings");
    await result.getByRole("button",{name:/Back to worklist/i}).click();
    await page.locator("nav button").first().waitFor();
    assert.deepEqual(errors,[]);
    return;
   }
  await page.locator(".rad-study-select").first().dblclick();
   const open=page.getByRole("button",{name:"Request consultation",exact:true});
   await open.first().waitFor();
   await page.waitForFunction(()=>Number(document.querySelector('[aria-label="MRI slice"]')?.max)>1);
   await page.locator(".cs-viewport canvas").first().waitFor({state:"visible",timeout:60000});
   await page.locator(".cs-viewer-status").first().waitFor({state:"hidden",timeout:60000});
   await page.screenshot({path:".cache/retained-mri.png"});
   const findings=page.locator(".rad-note-box.findings");
   await findings.getByText("Diffusion (DWI + ADC)",{exact:false}).first().waitFor();
   assert.ok(!/Khuếch tán|Chưa xác định|Thể tích và điểm|Hiệu ứng khối|Xuất huyết/.test(await findings.innerText()),"Legacy clinical note");
   const note=page.locator('[role="dialog"] .clinical-composer textarea');
   const path="consultation/drafts/private";
   async function restore(){
    const fetch=arrived(page,path);
    await open.first().click();
    const res=await fetch;
    assert.equal(res.status(),200,"draft read HTTP "+res.status());
    return (await res.json()).note;
   }
   const initial=await restore();
   assert.equal(initial.length,0,"Existing draft preserved");
   const marker="E2E "+require("node:crypto").randomUUID();
   const save=arrived(page,path,"PUT");
   await note.fill(marker);
   assert.equal((await save).status(),204);
   await page.reload();
   assert.ok(await restore()===marker,"Unexpected draft after reload");
   await page.waitForFunction(m=>document.querySelector('[role="dialog"] .clinical-composer textarea')?.value===m,marker);
   const clear=arrived(page,path,"PUT");
   await note.fill("");
   assert.equal((await clear).status(),204);
   console.log(role,"MRI controls + private draft restored and cleared");
   await page.reload();
   await open.first().waitFor();
  }
  if(errors.length) console.log(role,errors);
  assert.deepEqual(errors,[]);
 }finally{
  try{
   const button=page.getByRole("button",{name:/sign out|log out/i}).first();
   if(await button.isVisible()){
    const out=arrived(page,"auth/logout","POST");
    await button.click();
    assert.equal((await out).status(),204);
   }
  }finally{await page.close()}
 }
}
if(require.main===module) (async()=>{
 assert.equal(new URL(BASE).hostname,"127.0.0.1");
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||"C:/Program Files/Google/Chrome/Application/chrome.exe"});
 try{
  for(const account of accounts.filter(a=>!process.argv[2]||process.argv.slice(2).includes(a[0]))){
   try{await run(browser,account)}
   catch(e){console.error(account[0],e.name,e.message.split("\n")[0].slice(0,140));process.exitCode=1}
  }
 }finally{await browser.close()}
})();
