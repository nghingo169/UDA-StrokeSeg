const fs=require('fs'),assert=require('assert/strict')
const api=process.env.UDA_API_BASE
assert(process.env.UDA_ISOLATED_TEST_DB==='1' && new URL(api).hostname==='127.0.0.1')
async function run(){
 const users=[]
 for(let i=1;i<=10;i++){
  const username='reader'+i
  const r=await fetch(api+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username,password:process.env.UDA_DEMO_PASSWORD})})
  assert.equal(r.status,200)
  const {access_token}=await r.json()
  users.push({username,token:access_token})
 }
 assert.equal(new Set(users.map(u=>u.token)).size,10)
 const rows=[],start=performance.now()
 await Promise.all(users.map(async({username,token})=>{
  while(performance.now()-start<120000){
   const t=performance.now()
   let status=0,bytes=0
   try{
    const r=await fetch(api+'/studies',{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(5000)})
    bytes=(await r.arrayBuffer()).byteLength;status=r.status
   }catch{}
   rows.push([username,t-start,performance.now()-t,status,bytes])
   await new Promise(r=>setTimeout(r,250))
  }
 }))
 const ms=performance.now()-start
 const ok=rows.filter(r=>r[3]===200).map(r=>r[2]).sort((a,b)=>a-b)
 const summary={ms,attempts:rows.length,ok:ok.length,rps:ok.length*1000/ms,p50:ok[Math.ceil(ok.length*.5)-1],p95:ok[Math.ceil(ok.length*.95)-1],p99:ok[Math.ceil(ok.length*.99)-1]}
 console.log(summary)
 fs.writeFileSync('notes/report/review/ten-users.json',JSON.stringify({summary,rows}))
}
run().catch(e=>{console.error(e);process.exitCode=1})
