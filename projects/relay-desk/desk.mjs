import {train,labels,seed,examples,baseline,csv,sampleSize} from './router.mjs'

const $ = q=>document.querySelector(q)
const escape = s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icons={
 unknown:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 5 2.25Q12 12.3 12 14m0 3v.1"/>',
 route:'<path d="M4 17v-1a4 4 0 0 1 4-4h8q4 0 4-4V7"/><circle cx="4" cy="19" r="2.6"/><circle cx="20" cy="5" r="2.6"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',
 download:'<path d="M12 2v13m-6-6 6 6 6-6M3 15v5q0 1 2 1h14q2 0 2-1v-5"/>',
 lock:'<rect x="4" y="10" width="16" height="12" rx="2"/><path d="M7 10V7a5 5 0 1 1 10 0v3"/>',
 reset:'<path d="M3 4v6h6M3 10a9 9 0 1 1 1.3 7"/>',
 edit:'<path d="M3 17 17 3q1-1 2 0l2 2q1 1 0 2L7 21l-5 1 1-5Zm12-12 4 4"/>',
 arrow:'<path d="M3 12h17m-7-7 7 7-7 7"/>',
 Transport:'<path d="m3 10 2.5-6h13l2.5 6 1 3v6H2v-6L3 10ZM3 10h18M4 19v2h3v-2m10 0v2h3v-2M6 15h1m10 0h1"/>',
 Food:'<path d="M2 9h20l-3 11H5L2 9Zm5 0 5-7 5 7M9 12v5m6-5v5"/>',
 Repairs:'<path d="M21 6a6 6 0 0 1-7 7L6 21a2.6 2.6 0 0 1-3.7-3.7l8-8A6 6 0 0 1 18 2l-4 4 3 3z"/>',
 Learning:'<path d="M2 4q5-2 10 1 5-3 10-1v16q-5-2-10 1-5-3-10-1zM12 5v16"/>',
 Companionship:'<path d="M12 21C8 17 1 13 1 8a6 6 0 0 1 11-3 6 6 0 0 1 11 3c0 5-7 9-11 13Z"/>'
}
const symbol=name=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>'
for(const button of document.querySelectorAll('[data-symbol]')) button.insertAdjacentHTML('afterbegin',symbol(button.dataset.symbol))
let rows=structuredClone(seed),tab='inbox',selected=1,editing=null,timer
function notice(text){
  $('#notice').textContent=text
  clearTimeout(timer)
  timer=setTimeout(()=>$('#notice').textContent='',2800)
}
function modelView(){
  const {correct,review,wrong,total}=baseline(), n=rows.filter(r=>r.team).length
  return '<article class="text-page"><h2>How the inbox learns</h2><p>Each time you confirm a team, this tab adds the message to its training set. Reopen a request to remove its influence. Nothing is sent to a server or stored after a refresh.</p><h3>'+sampleSize+' fictional examples · '+n+(n===1?' review':' reviews')+'</h3><ul>'+labels.map(t=>'<li>'+t+' · '+(examples[t].length+rows.filter(r=>r.team===t).length)+'</li>').join('')+'</ul><h3>What counts as a match?</h3><p>A small Naive Bayes model compares the words in the message with each team’s examples. Each word counts once. All teams start with equal weight. The model suggests a team only if its score reaches 56%, leads by at least 22 percentage points and has a distinctive word.</p><h3>How the starter set performs</h3><p>We hide each example in turn, then fit the model on the other '+(total-1)+'. Of '+total+' examples, '+correct+' were routed correctly, '+wrong+' incorrectly and '+review+' held for manual review. This test uses the same fictional set we used to tune the model. It cannot predict real-world performance.</p><p>Short requests, new languages, negation and combined needs can confuse it. Review every assignment. For routine volunteer coordination only. No notification is sent.</p><details><summary>Read the training examples</summary>'+labels.map(t=>'<h3>'+t+'</h3><p>'+examples[t].map(escape).join(' · ')+'</p>').join('')+'</details></article>'
}
const pct=p=>(p*100).toFixed(1)+'%'
function detail(r,pred){
  const {ranks,clues,suggestion}=pred
  const words=clues.map(c=>c.word)
  const quote=r.text.split(/([\p{L}\p{N}]+)/gu).map(w=>suggestion&&words.includes(w.toLowerCase())?'<mark>'+escape(w)+'</mark>':escape(w)).join('')
  const display=r.team||suggestion
  const more='<details><summary>Why this suggestion?</summary><div class="more">'+ranks.map(x=>'<div class="row"><span>'+x.team+'</span><b>'+pct(x.probability)+'</b></div>').join('')+'<p>Scores compare teams for this message. They do not measure real-world accuracy. We ignore the title and unknown words.</p>'+clues.map(c=>'<div>“'+escape(c.word)+'” appears in '+c.count+' '+ranks[0].team+' example'+(c.count===1?'':'s')+'.</div>').join('')+'</div></details>'
  const evidence=suggestion?'Matched '+(words.length>1?'words ':'word ')+new Intl.ListFormat('en').format(words.map(w=>'<em>'+escape(w)+'</em>'))+', which '+(words.length===1?'is':'are')+' common in '+(suggestion==='Transport'?'transportation':suggestion.toLowerCase())+' requests.':'There’s too little evidence for a clear match. Read the request and choose a team yourself.'
  return '<article class="case"><div class="row"><span class="eyebrow">Request / '+String(r.id).padStart(3,'0')+'</span>'+(r.team?'':'<button id="edit">'+symbol('edit')+'Edit</button>')+'</div><blockquote>“'+quote+'”</blockquote><div class="eyebrow">'+(r.team?'Assigned team':'Model suggestion')+'</div><h2>'+ (display||'Needs review')+'</h2>'+
  (r.team?'<p class="explanation">Confirmed by a reviewer. This example now informs new suggestions.</p><div class="review"><button id="reopen" class="primary">Reopen request</button></div>':
  (suggestion?'<div class="track"><div class="bar"><i style="width:'+pct(ranks[0].probability)+'"></i></div><strong>'+pct(ranks[0].probability)+'</strong></div>':'')+
  '<p class="explanation">'+evidence+'</p>'+more+
  '<div class="review"><label>Assign to<select id="team"><option value="">Select a team</option>'+labels.map(t=>'<option '+(t===suggestion?'selected':'')+'>'+t+'</option>').join('')+'</select></label><button class="primary" id="confirm" '+(suggestion?'':'disabled')+'>Confirm &amp; next '+symbol('arrow')+'</button></div>')+'</article>'
}
function paint(){
 for (const b of document.querySelectorAll('nav button')){
   if(b.dataset.tab===tab)b.setAttribute('aria-current','page')
   else b.removeAttribute('aria-current')
 }
 $('h1').textContent=({inbox:'Request inbox',reviewed:'Reviewed',model:'Model notes'})[tab]
 document.title='Relay Desk · '+$('h1').textContent
 if(tab==='model'){$('#desk').innerHTML=modelView();return}
 const list=rows.filter(r=>tab==='inbox'?!r.team:!!r.team)
 const active=list.find(r=>r.id===selected)||list[0]
 if(!active){
   $('#desk').innerHTML='<div class="text-page"><h2>'+(tab==='inbox'?'All caught up':'No reviews yet')+'</h2><p>'+(tab==='inbox'?'All requests have an assigned team. Check Reviewed or export your handoff.':'Confirm a team in the inbox to teach the model and record an assignment.')+'</p><button class="primary" id="goto">'+(tab==='inbox'?'Open reviewed':'Open inbox')+'</button></div>'
   $('#goto').onclick=()=>switchTo(tab==='inbox'?'reviewed':'inbox')
   return
 }
 selected=active.id
 const predict=train(rows)
 $('#desk').innerHTML='<div class="desk"><aside aria-label="Requests"><h3 class="queue-top">'+(tab==='inbox'?'Waiting for review':'Reviewed requests')+'<span>'+list.length+'</span></h3><div class="queue-list">'+list.map(r=>'<button class="ticket" data-id="'+r.id+'" aria-pressed="'+(r===active)+'"><span class="icon">'+symbol(r.team||predict(r.text).suggestion||'unknown')+'</span><div><strong>'+escape(r.title)+'</strong><small>'+escape(r.team||r.text)+'</small></div></button>').join('')+'</div></aside>'+detail(active,predict(active.text))+'</div>'
 for (const b of document.querySelectorAll('.ticket'))b.onclick=()=>{selected=Number(b.dataset.id);paint();$('.ticket[aria-pressed=true]').focus({preventScroll:true})}
 const sel=$('.ticket[aria-pressed=true]'),q=$('.queue-list')
 if(q.scrollWidth>q.clientWidth)q.scrollLeft=sel.offsetLeft-q.offsetLeft-12
 if(q.scrollHeight>q.clientHeight)q.scrollTop=Math.max(sel.getBoundingClientRect().top-q.getBoundingClientRect().top-5,0)
 if(!active.team){
   $('#edit').onclick=()=>edit(active)
   $('#team').onchange=()=>$('#confirm').disabled=!$('#team').value
   $('#confirm').onclick=()=>{
     const team=$('#team').value
     if(!labels.includes(team))return
     active.team=team
     selected=(list[list.indexOf(active)+1]||list[0]).id
     paint()
     notice('Assigned to '+team+' · model updated')
     $('#team')?.focus({preventScroll:true})
   }
 } else {
   $('#reopen').onclick=()=>{active.team=null;switchTo('inbox',active.id);notice('Request returned to inbox')}
 }
}
function switchTo(page,id=null){tab=page;selected=id;paint()}
function edit(row){
 editing=row||null
 const form=$('#entry')
 $('#editor-title').textContent=row?'Edit request':'New request'
 $('#save').textContent=row?'Save changes':'Add request'
 form.elements.title.value=row?.title||''
 form.elements.message.value=row?.text||''
 for(const field of [form.elements.title,form.elements.message])field.setCustomValidity('')
 $('#editor').showModal()
 form.elements.title.focus()
}
for (const b of document.querySelectorAll('nav button'))b.onclick=()=>switchTo(b.dataset.tab)
$('#new').onclick=()=>edit()
$('#entry').oninput=e=>e.target.setCustomValidity('')
$('#entry').onsubmit=e=>{
 e.preventDefault()
 const {title,message}=e.target.elements
 for(const input of [title,message])if(!input.value.trim()){input.setCustomValidity('Please add some text.');input.reportValidity();return}
 const record=editing||{id:rows.length+1,team:null}
 Object.assign(record,{title:title.value.trim(),text:message.value.trim()})
 if(!editing)rows.unshift(record)
 $('#editor').close()
 switchTo('inbox',record.id)
}
for (const b of document.querySelectorAll('[data-cancel]'))b.onclick=()=>b.closest('dialog').close()
$('#reset').onclick=()=>$('#restore').showModal()
$('#samples').onclick=()=>{rows=structuredClone(seed);$('#restore').close();switchTo('inbox');notice('Loaded five sample requests')}
$('#export').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([csv(rows)],{type:'text/csv;charset=utf-8'}))
 a.download='relay-handoff.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);notice('Exported '+rows.length+' requests')
}
paint()
