const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs");
(async()=>{
 const b=await chromium.launch({channel:"chrome"});
 const p=await b.newPage({viewport:{width:1024,height:576}});
 p.setDefaultTimeout(16000);
 p.on("response",r=>{if(r.url().includes("/api/"))console.log(r.status(),new URL(r.url()).pathname)});
 try{
 await p.goto("http://127.0.0.1:5219/login");
 await p.locator("#login-username").fill("maya.harris");
 await p.locator("#login-password").fill("Pass@123");
 await p.getByRole("button",{name:"Log in",exact:true}).click();
 await p.locator(".rad-nav nav button").filter({hasText:"Cases"}).click();
 await p.locator("tr").filter({hasText:"SYN36-025"}).getByText("Open result",{exact:true}).click();
 const [file,response]=await Promise.all([p.waitForEvent("download"),p.waitForResponse(r=>r.url().includes("/reports/SYN36-025/pdf")),p.getByRole("button",{name:"Export signed PDF"}).click()]);
 assert.equal(response.status(),200);
 assert.equal(new URL(response.url()).searchParams.get("report_version"),"2");
 assert.equal(file.suggestedFilename(),"SYN36-025.pdf");
 const bytes=fs.readFileSync(await file.path());
 assert.equal(bytes.subarray(0,5).toString(),"%PDF-");
 assert(bytes.includes(Buffer.from("%%EOF")));
 console.log("PDF complete",bytes.length);
 }catch(e){console.log((await p.locator("body").innerText()).slice(0,350));throw e}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
