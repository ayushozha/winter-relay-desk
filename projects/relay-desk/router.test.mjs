import {test} from 'node:test'
import assert from 'node:assert/strict'
import {train,labels,csv,baseline,seed} from './router.mjs'
test('inbox has four clear routes and one abstention',()=>{
 const model=train()
 assert.deepEqual(seed.map(r=>model(r.text).suggestion),['Transport','Food','Repairs','Learning',null])
 assert.deepEqual(model(seed[0].text).clues.map(c=>c.word),['ride','school','car'])
})
test('noise is ignored and a review changes the result',()=>{
 const a=train(),b=train([{text:'Unicycle tricycle vespa',team:'Transport'}])
 assert.equal(a('UNiCycle, tricycle, Vespa').suggestion,null)
 assert.equal(b('UNiCycle, tricycle, Vespa').suggestion,'Transport')
 assert.equal(b('xyz xyz').suggestion,null)
 assert.equal(b('   ').suggestion,null)
 assert.deepEqual(a('car car car'),a('car'))
})
test('uncertainty and normalized probabilities',()=>{
 for (const str of ['','🚲','reading car','door school',...seed.map(x=>x.text)]){
  const {ranks}=train()(str)
  assert.equal(ranks.length,labels.length)
  assert.ok(Math.abs(ranks.reduce((s,r)=>s+r.probability,0)-1)<1e-10)
 }
 assert.equal(train()('window ride').suggestion,null)
})
test('starter leave-one-out regression',()=>assert.deepEqual(baseline(),{correct:42,review:18,wrong:0,total:60}))
test('CSV quotes, embedded lines, empty team and formula prefix',()=>{
 const text=csv([{id:10,title:' =2+2',text:'Need "bread",\nthank you'}])
 assert.match(text,/"' =2\+2"/)
 assert.match(text,/"Need ""bread"",\nthank you","Awaiting review"/)
 assert.ok(text.endsWith('\r\n'))
})
