import { readFileSync, writeFileSync } from 'node:fs'
const {load} = JSON.parse(readFileSync(new URL('../review/performance.json',import.meta.url)))
const rows = load.map(r=>{
  const ok=r.times.filter(a=>a[0]===200).map(a=>a[1]).sort((a,b)=>a-b)
  return [ok[Math.ceil(ok.length*.95)-1],1000*ok.length/r.ms,100*(r.count-ok.length)/r.count]
})
const label=(x,y,t,size=19,color='#20354b',weight=400)=>`<text x="${x}" y="${y}" font-size="${size}" fill="${color}" font-weight="${weight}">${t}</text>`
let svg='<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="510" viewBox="0 0 1280 510" font-family="Arial,sans-serif"><rect width="1280" height="510" fill="white"/>'
svg+=label(48,62,'Worklist response under concurrent reads',35,'#152b43',700)
svg+=label(48,127,'Streams',19,'#20354b',700)
const cols=[190,660,1080], names=['p95 response time (ms)','Throughput (requests/s)','Errors (%)']
cols.forEach((x,k)=>svg+=label(x,127,names[k],19,'#20354b',700))
rows.forEach((a,i)=>{
  const y=166+i*49
  svg+=label(48,y,i===rows.length-1?'1 (repeat)':load[i].n)
  a.forEach((v,k)=>{
    const x=cols[k],w=[324,280,55][k]
    const max=Math.max(1,...rows.map(r=>r[k]))
    svg+=`<rect x="${x}" y="${y-16}" width="${w}" height="16" fill="#edf1f4"/><rect x="${x}" y="${y-16}" width="${w*v/max}" height="16" fill="${['#335991','#197360','#ba512e'][k]}"/>`
    svg+=label(x+w+13,y,v.toFixed(1))
  })
})
writeFileSync(new URL('../assets/worklist-performance.svg',import.meta.url),svg+'</svg>')
