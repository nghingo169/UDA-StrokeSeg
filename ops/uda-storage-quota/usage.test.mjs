import assert from 'node:assert/strict'
import { summarize } from './usage.mjs'
const meter = { aggregation:'sum', start_at:new Date(0).toISOString(), end_at:new Date(7200000).toISOString() }
for (const [percent, expected] of [[43,0],[79.99,0],[80,80],[90,90],[100,100],[159,100]]) {
  const r = summarize({...meter,summary:{quantity:percent*2e7}},0,7200000)
  assert.equal(r.threshold,expected)
  assert.equal(r.percent,percent)
}
assert.throws(()=>summarize(meter,0,7200000))
assert.throws(()=>summarize({...meter,summary:{quantity:0}},0,3600000))
