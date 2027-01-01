const { chromium } = require("playwright");
const { readFileSync } = require("node:fs");
const payloads = JSON.parse(readFileSync(0,"utf8"));
(async()=>{
  const local=payloads.every(({url})=>new URL(url).hostname==="127.0.0.1");
  const browser = await chromium.launch({channel:"chrome",args:local?["--allow-loopback-in-peer-connection","--disable-features=WebRtcHideLocalIpsWithMdns"]:[]});
  try {
    const pages = await Promise.all(payloads.map(async auth=>{
      const page = await browser.newPage();
      await page.addScriptTag({path:"node_modules/livekit-client/dist/livekit-client.umd.js"});
      await page.evaluate(async ({url,token})=>{
        const room = window.room = new LivekitClient.Room();
        room.on("trackSubscribed",track=>{
          if (track.kind === "video") {
            const video = track.attach();
            video.muted=true;
            document.body.appendChild(video);
            video.play();
          }
        });
        await room.connect(url,token);
      },auth);
      return page;
    }));
    await pages[0].evaluate(async()=>{
      const canvas = document.createElement("canvas");
      const ctx=canvas.getContext("2d");
      setInterval(()=>{ctx.fillStyle=Date.now()%2?"red":"blue";ctx.fillRect(0,0,300,150)},100);
      await window.room.localParticipant.publishTrack(canvas.captureStream(10).getVideoTracks()[0]);
    });
    await pages[1].waitForFunction(()=>document.querySelector("video")?.videoWidth>0);
    console.log("LiveKit connected both peers and decoded synthetic video");
    await Promise.all(pages.map(p=>p.evaluate(()=>window.room.disconnect())));
  } finally { await browser.close(); }
})().catch(e=>{ console.error("LiveKit probe failed",e.name); process.exitCode=1; });
