import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const read = path => readFileSync(new URL('../' + path, import.meta.url))
const data = name => JSON.parse(read('review/' + name + '.json'))
const hash = file => createHash('sha256').update(read(file)).digest('hex')
assert.equal(hash('sections/07-system-evaluation/03-ai-evaluation.tex'),
  'da8936ccb162cfe9f6d7dd847edc1afdc0e128fdf95b412bc9d541309b41a93b')
const { summary, rows } = data('ten-users')
assert.equal(new Set(rows.map(r => r[0])).size, 10)
assert.equal(rows.length, summary.attempts)
assert(rows.every(r => r[3] === 200 && r[4] > 0))
const ordered = rows.map(r => r[2]).sort((a,b) => a-b)
for (const p of [50,95,99]) assert.equal(ordered[Math.ceil(rows.length*p/100)-1], summary['p'+p])
console.log(summary)
const {sha256,runs} = data('trained-e2e')
assert.equal(hash('model/scientific-proposed-uda-strokeseg-best.pt'), sha256)
assert.equal(new Set(runs.map(r => r.subject)).size, 5)
for (const r of runs) {
  assert(Math.abs(r.intake+r.dispatch+r.claim+r.worker+r.download-r.total)<1e-6)
  assert(r.worker/r.total>.95 && r.bytes>0)
}
console.log('Median seconds',runs.map(r => r.total).sort((a,b) => a-b)[2])
const audits = data('workspace-audits')
console.table(audits.map(r => ({workspace:r.title, accessibility:r.accessibility,best:r.best,
  tbt:r.metrics['total-blocking-time'],cls:r.metrics['cumulative-layout-shift'],issues:r.issues.join(', ')})))
assert.equal(new Set(audits.map(r=>r.title)).size,6)

