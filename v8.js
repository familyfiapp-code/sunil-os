// Sunil OS 8.0 — the month is a planning preference, never an invented booking.
const aud8=()=>D.CPA.find(c=>c.Section==='AUD')
function june8(){
 const c=aud8()
 return !!c && !isSat(c) && c.Status!=='Passed' && (!c.TargetDate||c.TargetDate==='2027-03-13'||c.TargetDate.startsWith('2027-06'))
}
const exact8=()=>june8() && aud8().TargetDate?.startsWith('2027-06') ? aud8().TargetDate : ''
const targetLabel8=()=>exact8()?dmy(exact8()):'June 2027'
const box8=(html)=>'<section class="vbox">'+html+'</section>'
const button8=(a,l,extra='')=>'<button class="btn sm" data-act="'+a+'" '+extra+'>'+l+'</button>'
const line8=(a,b)=>'<div class="vline"><span>'+a+'</span><strong>'+b+'</strong></div>'
function target8(){
 if(!june8())return datesCard()
 return box8('<span class="kicker">AUD plan</span><h2>'+targetLabel8()+'</h2><p>'+(exact8()?'Target day selected. Verify your booking separately.':'Exact date open. Your existing schedule may still show March.')+'</p><div class="row">'+button8('choose8','Set date')+button8('plan8','Plan next week')+'</div><details><summary>Study phases</summary>'+line8('Jan – Mar','Chapter practice')+line8('April','Light revision')+line8('May','Closed-book mocks')+line8('June','Review and exam')+'</details><details><summary>Review existing dates</summary><p>Changing the target does not move your saved mocks, milestones, calendar entries or fee reminders. Review those separately.</p>'+D.Plan.filter(p=>/mock\s*\d|AUD exam/i.test(p.Block)&&p.Date>=today()&&p.Date<'2027-07').map(p=>line8(dm(p.Date),button8('editBlock',esc(p.Block),'data-id="'+esc(p.ID)+'"'))).join('')+'</details>')
}
function home8(date){
 if(date!==today())return '<div class="vbar"><b>Viewing '+dmy(date)+'</b>'+button8('day','Back to today','data-d="'+today()+'"')+'</div>'
 const b=blocks(today()).find(x=>['now','up'].includes(bstatus(x,today()))), n=catchList().length
 const title=b?nice(b.Block).t:'Review your mistakes'
 const greet=new Date().getHours()
 return '<div class="row between"><h1 class="title">Good '+(greet<12?'morning':greet<17?'afternoon':'evening')+', '+esc(S().Name||'Sunil')+'</h1><span>'+dmy(today())+'</span></div><div class="vgrid"><div class="river"><b>'+esc(secOf())+' &nbsp; / &nbsp; '+(b?hm(b.s)+' · '+dur(b.min||30):'Self-paced')+'</b><h2>'+esc(title)+'</h2><div class="row">'+button8('openFocus',F.run?'Resume timer':'▶ Start focus',b?'data-id="'+esc(b.ID)+'"':'')+'<button class="link" data-act="short8">30 min session</button></div></div>'+box8('<h2 class="bad">'+(june8()?'AUD · '+targetLabel8():esc(secOf()))+'</h2><h3>Coming up</h3>'+openTasks().filter(t=>t.DueDate&&!/^if /i.test(t.Title)).slice(0,3).map(t=>line8('<button class="link" data-act="editTask" data-id="'+esc(t.ID)+'">'+esc(t.Title)+(june8()&&/AUD|Prometric/i.test(t.Title)?' · verify date':'')+'</button>',dm(t.DueDate))).join('')+'<button class="link" data-act="tab" data-t="path" data-scroll="tasks">All tasks →</button>')+'</div>'+(n?'<div class="vbar"><b>✧ &nbsp; '+n+ (n===1?' earlier block':' earlier blocks')+' to review</b><div class="row">'+button8('catchup','Log completed')+button8('recover8','Replan')+'</div></div>':'')+(june8()?'':roadCard(date))
}
function evidence8(){
 const r=readiness(secOf()), m=r.mocks.filter(x=>isFull(x)&&!withHelp(x)), e=D.Errors.filter(x=>x.Section===r.sec)
 const covered=r.core.filter(x=>x.ma!=null&&x.sa!=null).length
 const metrics=[['MCQ accuracy',r.mAcc,20],['TBS accuracy',r.sAcc,20],['Latest independent full mock',m.length?num(m.at(-1).Score):null,25],['Chapters with both sets',r.core.length?100*covered/r.core.length:null,15],['Mistakes resolved',e.length?100*e.filter(x=>x.Status==='Fixed').length/e.length:null,10],['Delayed recall quiz',read8('recall'+r.sec)[0]?.score??null,10]]
 return {r,metrics,covered,score:metrics.every(x=>x[1]!=null)?Math.round(metrics.reduce((s,x)=>s+x[1]*x[2]/100,0)):null}
}
const pct8=v=>v==null?'—':Math.round(v)+'%'
function stats8(){
 const {r,metrics,covered,score}=evidence8()
 return '<div class="vgrid">'+box8('<h2>'+esc(r.sec)+' · Practice accuracy</h2><div class="row" style="justify-content:space-around">'+metrics.slice(0,2).map(([l,v],i)=>'<div style="text-align:center"><div class="dial" style="--p:'+Math.min(100,Math.max(0,v||0))+'%"><b>'+pct8(v)+'</b></div>'+l+'<br><small>Target '+(i?r.tS:r.tM)+'%</small></div>').join('')+'</div>')+box8('<h2>Readiness · '+(score==null?'Pending':score+'/100')+'</h2>'+covered+' of '+r.core.length+' chapters with both question types.<details><summary>How this works</summary>'+metrics.map(([l,v,w])=>line8(l+' ('+w+'%)',pct8(v))).join('')+'<p>All six measures are needed. This study index does not predict passing. Recall uses your last self-test on this device.</p>'+button8('recall8','Log recall quiz')+'</details>')+'</div>'+(june8()?target8():'')
}
function insights8(){
 const days=Array.from({length:7},(_,i)=>addDays(today(),i-6)), mins=days.map(studyMin)
 const due=D.Errors.filter(e=>e.Section===secOf()&&e.Status!=='Fixed'&&e.Date&&e.Date<today())
 return (due.length?box8('<h2>Recall practice</h2>'+due.slice(0,4).map(e=>'<details><summary>'+esc(e.Topic||e.Chapter||e.Type)+' · '+daysBetween(e.Date,today())+' days ago</summary><p>'+esc(e.Rule)+'</p></details>').join('')+'<br>'+button8('traps','Review mistakes')):'')+'<h1 class="title">Your week</h1>'+box8('<h2>'+dur(mins.reduce((a,b)=>a+b,0))+' studied</h2>'+days.map((d,i)=>line8(dm(d)+' · '+mins[i]+' min','<progress style="width:clamp(90px,30vw,350px)" max="'+Math.max(150,...mins)+'" value="'+mins[i]+'"></progress>')).join(''))+stats8()+mistakesCard(secOf())
}
function read8(k){try{return JSON.parse(LS.get('os8.'+k)||'[]')}catch{return []}}
function write8(k,list){const s=JSON.stringify(list);LS.set('os8.'+k,s);render();toast(LS.get('os8.'+k)===s?'Saved on this device':'Browser storage unavailable')}
function list8(k){
 return read8(k).map((x,i)=>line8('<button class="link" data-act="entry8" data-k="'+k+'" data-i="'+i+'">'+esc(x.name)+'</button><br>'+esc(x.date||''),esc(x.kind)+(k==='money'?' · '+inr8(x.amount):''))).join('')
}
const inr8=n=>'₹'+Number(n).toLocaleString('en-IN',{maximumFractionDigits:2})
function career8(){return '<div class="river"><b>US CPA &nbsp; / &nbsp; Finance leadership</b><h2>My path to CFO</h2>'+ (june8()?'<b>AUD target · '+targetLabel8()+'</b>':'')+'</div>'+box8('<h2>Job applications</h2>'+button8('entry8','+ Application','data-k="jobs"')+'<p>Saved on this device only. Select a firm to update its stage.</p>'+list8('jobs'))+(june8()?'<div class="vbar">Original milestones and tasks below may still reference March. Select one to edit it.</div>':'')}
function money8(){
 const m=today().slice(0,7), rows=read8('money').filter(x=>x.date.startsWith(m)), sum=k=>rows.reduce((s,x)=>s+(x.kind===k?+x.amount:0),0)
 return '<h1 class="title">Money</h1>'+box8('<h2>'+fmtD(today(),{month:'long',year:'numeric'})+'</h2>'+['Income','Expense','EMI','Investment'].map(k=>line8(k,inr8(sum(k)))).join('')+line8('Cash remaining',inr8(sum('Income')-sum('Expense')-sum('EMI')-sum('Investment')))+'<p>Based on entries below. Saved only in this browser, outside Drive backups.</p>'+button8('entry8','+ Transaction','data-k="money"'))+box8('<h2>All transactions</h2>'+list8('money'))
}
function entry8({k,i}){
 const list=read8(k), item=list[i]||{}, money=k==='money'
 form(money?'Transaction':'Application',[{name:'name',label:money?'Description':'Firm and role',req:true,value:item.name},{name:'date',type:'date',label:money?'Date':'Next follow-up',req:true,value:item.date||today()},{name:'kind',type:'select',label:money?'Category':'Stage',options:money?['Income','Expense','EMI','Investment']:['Shortlist','Applied','Interview','Offer','Closed'],value:item.kind},...(money?[{name:'amount',type:'number',label:'Amount in ₹',req:true,value:item.amount}]:[])],o=>{if(money&&!(+o.amount>0))return toast('Enter a positive amount');list[i??list.length]=o;write8(k,list)},i!=null?{onDelete:()=>write8(k,list.filter((_,j)=>j!==+i))}:{})
}
function draft8(recover){
 const backlog=catchList().filter(x=>!['life','exam','deadline','mock'].includes(kind(x.Block)[0])), proposals=[]
 const chapters=readiness('AUD').core, end=exact8()||'2027-06-01'
 let i=0
 for(let offset=1;offset<=(recover?42:7);offset++){
  const d=addDays(today(),offset)
  if(june8()&&d>=end) break
  const b=recover?backlog[i]:null
  if(!recover&&blocks(d).some(z=>z.Done!=='Skip'&&/^AUD ·/.test(z.Block)))continue
  if(recover&&!b)break
  const x=b?parseT(b.Time):null, len=b?(x.e!=null?x.e-x.s:30):(+d.slice(-2)<=15?45:75)
  const busy=blocks(d).filter(z=>z.Done!=='Skip')
  if(!recover&&busy.reduce((a,z)=>a+z.min,0)+len>150)continue
  const slots=new Date(d+'T12:00:00').getDay()===0?[420,660,900,1200]:[1200,1260,405]
  const s=slots.find(s=>len>0&&s+len<=(s===405?495:s+180)&&s+len<=1350&&!busy.some(z=>s<z.end&&s+len>z.s))
  if(s==null)continue
  const ch=chapters.length?chapters[Math.max(0,Math.min(chapters.length-1,1+Math.floor(daysBetween('2026-12-30',d)/13)))]:null
  const topic=d>='2027-05-01'?'Mixed practice and timed simulations':d>='2027-04-01'?'Light review and mistake recall':ch?'Learn '+ch.Code+' · '+ch.Name:'Chapter review'
  proposals.push({...(b?{ID:b.ID}:{}),Date:d,Time:hm(s)+'-'+hm(s+len),Block:b?b.Block:'AUD · '+topic,Done:'No'});i++
 }
 sheet('<h3>'+ (recover?'Move unfinished study blocks':'AUD · Next seven days')+'</h3><p>Only checked rows will change your saved plan. Check personal commitments separately. Calendar sync follows your settings.</p>'+proposals.map((p,i)=>'<label class="cu"><input type="checkbox" value="'+i+'"><span>'+dm(p.Date)+' · '+p.Time+'<br>'+esc(p.Block)+'</span></label>').join('')+(proposals.length?'':'<p>No eligible blocks or free slots found.</p>')+'<div class="foot"><button class="btn ghost" id="no8">Cancel</button><button class="btn" id="yes8">Save selected</button></div>')
 document.querySelector('#no8').onclick=closeSheet
 document.querySelector('#yes8').onclick=()=>{let n=0;document.querySelectorAll('#sheet input:checked').forEach(el=>{const p=proposals[+el.value];if(p){put('Plan',p,true);n++}});closeSheet();render();toast(n+' blocks selected')}
}
function ask8(){
 return '<div class="river"><b>Personal assistant</b><h2>What should I do next?</h2></div>'+box8('<p>Local planner · Uses your saved records and preset rules. Try a topic below.</p><div class="row">'+['Study next','June plan','Catch up','Progress','Career','Money'].map(l=>button8('reply8',l,'data-q="'+l+'"')).join('')+'</div><form id="ask8" class="row" style="margin:20px 0"><input aria-label="Question" placeholder="Ask about study, time or goals" class="grow"><button class="btn">Ask</button></form><div id="answer8" aria-live="polite"></div>')
}
function reply8({q}){
 const r=readiness(secOf()), weak=r.weak
 document.getElementById('answer8').innerHTML=/money|cash|emi|પૈસા|पैसे/i.test(q)?'Check your monthly balance and transactions. '+button8('tab','Money','data-t="money"'):/career|job|goal|નોકરી|नौकरी/i.test(q)?'Review your next application follow-up. '+button8('tab','Path','data-t="path"'):/catch|miss|behind|backlog/i.test(q)?catchList().length+' earlier blocks need review. '+button8('recover8','Find free slots'):/june|plan|schedule|જૂન|जून/i.test(q)&&june8()?'AUD · '+targetLabel8()+'. Aim to finish new chapters by March, keep April light and use May for mocks. '+button8('plan8','Preview week'):/progress|score|week/i.test(q)?'You logged '+dur(Array.from({length:7},(_,i)=>studyMin(addDays(today(),-i))).reduce((a,b)=>a+b,0))+' in seven days. '+button8('tab','Insights','data-t="insights"'):/study|next|30|time|અભ્યાસ|પઢ|पढ़/i.test(q)?(weak?'Your lowest relative practice result is '+esc(weak.Code)+' · '+esc(weak.Name)+'.':'Start with your current chapter.')+' Spend 20 minutes on questions and 10 on errors. '+button8('short8','30 min timer'):'Choose a topic above or ask about study, progress, planning, career or money.'
}
document.addEventListener('submit',e=>{if(e.target.id==='ask8'){e.preventDefault();reply8({q:e.target.querySelector('input').value})}})
Object.assign(A,{entry8,reply8,plan8:()=>draft8(false),recover8:()=>draft8(true),short8:()=>{const idle=!F.run&&F.left>=F.total;openFocus(idle?null:undefined);if(idle)fSetMinutes(30)},
 recall8:()=>form('Delayed recall quiz',[{name:'score',type:'number',label:'Percentage correct without notes (0–100)',req:true}],o=>{if(+o.score>=0&&+o.score<=100)write8('recall'+secOf(),[{score:+o.score,date:today()}]);else toast('Enter 0 to 100')}),
 choose8:()=>form('AUD · June 2027',[{name:'TargetDate',label:'Target day',type:'date',value:exact8(),req:true}],o=>{if(!o.TargetDate.startsWith('2027-06-'))return toast('Select a date in June 2027');put('CPA',{ID:aud8().ID,...o})},{sub:'Updates the CPA target only. Your original calendar and tasks need separate review.',ok:'Save target'})})
start()
