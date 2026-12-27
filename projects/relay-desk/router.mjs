// Small enough to inspect, retrain and run entirely in a browser tab.
export const examples = {
  Transport: [
    "Ride to school for my daughter", "A car to take us to class", "Looking for a lift to the bus stop",
    "Need a ride across town", "School pickup for two children", "Can a driver bring a car to school",
    "Drive to work since my bicycle broke", "Bus fare for the train station", "My car is away and I need a ride home",
    "Get my son to school in the morning", "Need a lift to the library", "I need a ride to my appointment"
  ],
  Food: [
    "Groceries for the weekend", "Can you pick up bread and soup", "A box of vegetables and rice",
    "We have no groceries for dinner", "A meal from the food pantry", "Seeking food and milk",
    "Fruit and groceries for the children", "Can somebody deliver a hot meal", "Grocery pickup for my family",
    "Pantry is empty, out of bread", "A few groceries from the store", "Food for the weekend"
  ],
  Repairs: [
    "Fix a broken window", "Need a hand with a leaky tap", "Repair the front door",
    "Help fix a damaged cabinet", "My window is stuck open", "The window latch will not close",
    "Looking for a handyman with tools", "Broken door hinge", "Can someone fix this chair",
    "A quick bicycle repair job", "Repair my sink, the tap leaks", "Replace a broken window pane"
  ],
  Learning: [
    "Need a reading partner", "Math help for my child", "Help with reading practice",
    "Someone to tutor my son", "Spanish conversation partner", "Support with homework and math",
    "An English tutor for reading", "Teach me to use a computer", "Looking for a reading buddy",
    "Someone to practice my English with", "A volunteer tutor for class", "Need help with math homework"
  ],
  Companionship: [
    "Friendly visit with my dad", "Company for a walk in the park", "Looking for someone to chat",
    "Could use some company", "Visit for an hour to talk", "Meet for a coffee and a chat",
    "Looking for company for a game of cards", "I feel lonely and would like a call",
    "Hoping to talk on the phone", "A friendly check in call", "A neighbor to join me for a walk",
    "Some conversation and company"
  ]
}
export const labels = Object.keys(examples)
export const seed = [
  ['Ride to class','My daughter needs a ride to school on Thursday. Our car is in the shop.'],
  ['Weekend groceries','Could someone help with groceries this weekend? Some rice and milk would go a long way.'],
  ['Fix a window','I have a window that won’t close. The latch is broken.'],
  ['Reading partner','I’m looking for a reading partner to practice my English.'],
  ['A little help','I could use a bit of help this week.']
].map(([title,text],i)=>({id:i+1,title,text,team:null}))

const skip=new Set(('daughter son children child family somebody person a an the and if on in by at our my me some we us to of for i could should looking need needs would like this that have is will someone help your with it be from can you out no or do are them their just get somebody').split(' '))
const split = t => Array.from(new Set((t.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]).filter(w=>w.length>2&&!skip.has(w))))
const pool=labels.flatMap(team=>examples[team].map(text=>({text,team})))
export const sampleSize=pool.length

/** Multinomial Naive Bayes on binary term frequencies, with Lidstone smoothing.
 * Equal prior because frequent routes shouldn't win before any evidence is seen.
 * Unknown terms are ignored. Return evidence to permit manual decisions.
 */
export function fit(samples=pool) {
  const tokens=new Set(),table={}
  for(const team of labels)table[team]={words:new Map(),total:0,count:0}
  for (const {team,text} of samples) {
    if(!labels.includes(team))continue
    const v=table[team]
    v.count++
    for (const token of split(text)){
      tokens.add(token)
      v.words.set(token,(v.words.get(token)||0)+1)
      v.total++
    }
  }
  return text=>{
    const known=split(text).filter(t=>tokens.has(t))
    const ranks=labels.map(team=>{
      const v=table[team]
      const ll=known.reduce((a,t)=>a+Math.log(((v.words.get(t)||0)+0.35)/(v.total+0.35*tokens.size)),0)
      return {team,ll}
    }).sort((a,b)=>b.ll-a.ll)
    const best=ranks[0],sum=ranks.reduce((s,r)=>s+Math.exp(r.ll-best.ll),0)
    for(const r of ranks)r.probability=Math.exp(r.ll-best.ll)/sum
    const clues=known.map(word=>{
      const count=table[best.team].words.get(word)||0
      const others=Math.max(...labels.filter(t=>t!==best.team).map(t=>table[t].words.get(word)||0))
      return {word,count,advantage:count-others}
    }).filter(c=>c.advantage>0)
    const ambiguous=best.probability<0.56 || best.probability-ranks[1].probability<.22 || !clues.length
    return {ranks,clues,known,suggestion:ambiguous?null:best.team}
  }
}
export function train(tickets=[]){return fit([...pool,...tickets.filter(t=>t.team)])}
export function baseline(){
  let correct=0,review=0
  for(const item of pool){
    const {suggestion}=fit(pool.filter(x=>x!==item))(item.text)
    if (!suggestion)review++
    if(suggestion===item.team)correct++
  }
  return {correct,review,wrong:pool.length-correct-review,total:pool.length}
}
export function csv(rows){
  const quote=v=>{
    let t=String(v??'')
    if(/^[\s\uFEFF]*[=+\-@]/.test(t))t="'"+t
    return '"'+t.replaceAll('"','""')+'"'
  }
  return [['Request','Title','Message','Reviewed assignment'],...rows.map(r=>[r.id,r.title,r.text,r.team||'Awaiting review'])].map(r=>r.map(quote).join(',')).join('\r\n')+'\r\n'
}
