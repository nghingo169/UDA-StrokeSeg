import { readFileSync, writeFileSync } from 'node:fs'
const read = name => JSON.parse(readFileSync(new URL('../review/'+name+'.json',import.meta.url)))
const label = (x,y,s,size=20,bold=false) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="#173552" font-weight="${bold?700:400}">${s}</text>`
function chart(name,title,head,rows) {
  const h=165+rows.length*48
  let svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 ${h}" width="1280" height="${h}" font-family="Arial,sans-serif"><rect width="1280" height="${h}" fill="white"/>`
  svg+=label(48,60,title,34,true)
  const x=[48,305,635,965]
  head.forEach((text,i)=>svg+=label(x[i],120,text,19,true))
  rows.forEach(([id,...metrics],i)=>{
    const y=166+i*48
    svg+=label(x[0],y,id)
    metrics.forEach(([v,max,precision],k)=>{
      const fill=['#335991','#197360','#85502c'][k]
      svg+=`<rect x="${x[k+1]}" y="${y-16}" width="182" height="16" fill="#edf1f4"/><rect x="${x[k+1]}" y="${y-16}" width="${182*v/max}" height="16" fill="${fill}"/>`
      svg+=label(x[k+1]+195,y,v.toFixed(precision))
    })
  })
  writeFileSync(new URL('../assets/'+name+'.svg',import.meta.url),svg+'</svg>')
}
const {rows}=read('ten-users')
chart('ten-readers','Worklist reads by authenticated account',['Reader','Responses (HTTP 200)','Median (ms)','p95 (ms)'],
  Array.from({length:10},(_,i)=>{
    const id='reader'+(i+1)
    const times=rows.filter(r=>r[0]===id&&r[3]===200).map(r=>r[2]).sort((a,b)=>a-b)
    const q=p=>times[Math.ceil(times.length*p)-1]
    return [id,[times.length,450,0],[q(.5),40,1],[q(.95),70,1]]
  }))
chart('trained-checkpoint','From study intake to mask download',['ISLES-2022 case','Intake and dispatch (s)','Worker (s)','Total elapsed (s)'],
  read('trained-e2e').runs.map(r=>[r.subject.slice(-4),[r.intake+r.dispatch+r.claim,.25,3],[r.worker,10,3],[r.total,10,3]]))
chart('workspace-audits','Lighthouse across authenticated workspaces',['Workspace','Accessibility (/100)','Blocking time (ms)','Layout shift'],
  read('workspace-audits').map(r=>[r.title,[r.accessibility*100,100,0],[r.metrics['total-blocking-time'],700,0],[r.metrics['cumulative-layout-shift'],.3,3]]))

