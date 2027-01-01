// Explicit opt-in only. No recording or screenshots.
module.exports=async function call(browser,render,origin){
 const [chair,member]=JSON.parse(require("node:fs").readFileSync(0,"utf8"));
 if(chair.room!==member.room||!chair.room.startsWith("consultation-probe-")||process.env.SKETCH_SHOTS)throw Error("Expected isolated probe room without screenshots");
 let ready,finish;
 const connected=new Promise(resolve=>ready=resolve);
 const done=new Promise(resolve=>finish=resolve);
 const receiver=render(browser,"radiologist","session:LIVE",{auth:member,connected:async page=>{ready(page);await done}});
 try{
 const remote=await Promise.race([connected,receiver]);
 await render(browser,"hod","session:LIVE",{auth:chair,connected:async p=>{
   await p.context().grantPermissions(["camera","microphone"],{origin});
   const click=name=>p.locator(".media-video-strip").getByRole("button",{name,exact:true}).click({timeout:3000});
   const limit=setTimeout(()=>p.close().catch(()=>{}),19000);
   try{
   await click("Unmute");
   await click("Start camera");
   await remote.waitForFunction(async()=>{
     const kinds=new Set();
     for(const pc of window.peers)for(const s of (await pc.getStats()).values())
       if(s.type==="inbound-rtp"&&s.bytesReceived>0&&(s.framesDecoded>0||s.totalSamplesReceived>0))kinds.add(s.kind);
     return kinds.has("video")&&kinds.has("audio");
   },null,{timeout:10000,polling:250});
   await click("Stop camera");await click("Mute");
   console.log("Remote browser decoded camera frames and microphone samples");
   }finally{clearTimeout(limit);await p.close()}
 }});
 }finally{finish();await receiver}
};
