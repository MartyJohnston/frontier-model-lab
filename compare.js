const $=id=>document.getElementById(id)
function el(tag,text=''){const e=document.createElement(tag);e.textContent=text;return e}
const panels=[...document.querySelectorAll('details')]
function layout(state){panels.forEach(d=>d.open=state?.[d.id]??(d.id!=='evidence'))}
const key='panel-preferences-v1'
try{layout(JSON.parse(localStorage.getItem(key)))}catch{}
for(const id of ['expand','collapse']) $(id).onclick=()=>panels.forEach(d=>d.open=id==='expand')
for(const id of ['save','reset']) $(id).onclick=()=>{
 if(id==='reset')layout()
 try{localStorage.setItem(key,JSON.stringify(Object.fromEntries(panels.map(d=>[d.id,d.open]))));$('msg').textContent='Layout saved on this browser.'}catch{$('msg').textContent='Browser storage unavailable.'}
}
const cheap=['Claude Haiku 5.5','GPT-6 Luna'],review=['GPT-6.3 Astra','Gemini 4 Neon','Claude Opus 5.6']
const prices=new Map([[cheap[0],.1],[cheap[1],.1],['GPT-6.1 Terra',1],['GPT-6.2 Sol',2],['Claude Sonnet 5.6',2],[review[0],8],[review[1],3],[review[2],4]])
const fields={vendor:'Provider',input:'Input $/M',output:'Output $/M',category:'Category',availability:'Access',date:'Release',use:'Try',source:'Source'}
let picked=[...cheap,'Claude Sonnet 5.6'],data=[],flip=false,matrix=[]
const checks=Object.keys(fields).map(k=>{
 const l=el('label'),c=el('input');c.type='checkbox';c.checked=true;c.value=k;c.onchange=draw;l.append(c,fields[k]);$('fields').append(l);return c
})
function table(id,rows){
 const t=el('table')
 rows.forEach((r,i)=>{const tr=t.insertRow();r.forEach((v,j)=>{
 const c=el(i&&j?'td':'th',v)
 if(/^https:\/\//i.test(v)){const a=el('a','Read source');a.href=v;c.replaceChildren(a)}
 tr.append(c)
 })});$(id).replaceChildren(t);return t
}
function draw(){
 const sel=picked.map(n=>data.find(d=>d.model===n)).filter(Boolean)
 $('selected').textContent=sel.length+' / 5 selected · '+sel.map(d=>d.model).join(' · ')
 const keys=checks.filter(c=>c.checked).map(c=>c.value)
 matrix=[['Model',...keys.map(k=>fields[k])],...sel.map(d=>[d.model,...keys.map(k=>d[k]??'Unknown')])]
 if(flip)matrix=matrix[0].map((_,i)=>matrix.map(row=>row[i]))
 table('grid',matrix)
 $('csv').disabled=!sel.length||!keys.length
 $('bars').replaceChildren()
 const inputs=['calls','in','out'].map($)
 const [n,x,y]=inputs.map(i=>i.valueAsNumber)
 $('warning').textContent=''
 if(inputs.some(i=>!i.value||!i.validity.valid)){$('warning').textContent='Enter whole numbers. Use 1 or more calls and up to 100,000 tokens per field.';return}
 const estimates=sel.map(d=>({...d,total:d.input==null?null:n*(x*d.input+y*d.output)/1e6})).sort((a,b)=>(a.total??Infinity)-(b.total??Infinity))
 const max=Math.max(...estimates.map(d=>d.total),1e-9)
 for(const d of estimates){
 const row=el('div'),bar=el('i');bar.style.width=100*d.total/max+'%'
 row.append(el('span',d.model),bar,el('b',d.total===null?'Unknown':d.total>0&&d.total<.01?'<$0.01':'$'+d.total.toFixed(2)))
 $('bars').append(row)
 }
}
function list(){
 const q=$('search').value.toLowerCase()
 $('pick').replaceChildren()
 for(const d of data){
 if(($('vendor').value&&$('vendor').value!==d.vendor)||!d.model.toLowerCase().includes(q))continue
 const b=el('button',d.model),active=picked.includes(d.model)
 b.append(el('small',d.vendor+' · '+d.category));b.setAttribute('aria-pressed',active);b.disabled=!active&&picked.length>=5
 b.onclick=()=>{picked=active?picked.filter(n=>n!==d.model):[...picked,d.model];const i=[...$('pick').children].indexOf(b);list();$('pick').children[i]?.focus();draw()}
 $('pick').append(b)
 }
 if(!$('pick').children.length)$('pick').textContent='No matches.'
}
$('search').oninput=$('vendor').onchange=list
$('density').onclick=()=>{$('density').textContent=$('pick').classList.toggle('compact')?'Detailed list':'Compact list'}
for(const [id,names] of Object.entries({clear:[],preset:cheap,reviewers:review}))$(id).onclick=()=>{picked=[...names];$('vendor').value=$('search').value='';list();draw()}
$('flip').onclick=()=>{flip=!flip;draw()}
document.querySelector('form').oninput=draw
$('csv').onclick=()=>{
 const quote=v=>'"'+String(v).replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"'
 const url=URL.createObjectURL(new Blob([matrix.map(r=>r.map(quote).join(',')).join('\r\n')],{type:'text/csv'}))
 const a=el('a');a.href=url;a.download='comparison.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
fetch('releases.json').then(r=>r.json()).then(rows=>{
 for(const [model,vendor,source] of [[cheap[0],'Anthropic','https://platform.claude.com/docs/en/about-claude/pricing'],...[cheap[1],'GPT-6.1 Terra'].map(m=>[m,'OpenAI','https://developers.openai.com/api/docs/pricing'])]){
 if(!rows.some(d=>d.model===model))rows.push({model,vendor,source,category:'Pricing reference'})
 }
 data=rows.map(d=>({...d,input:prices.get(d.model),output:prices.get(d.model)*5||undefined})).sort((a,b)=>a.model.localeCompare(b.model))
 $('vendor').add(new Option('All providers',''))
 for(const name of [...new Set(data.map(d=>d.vendor))].sort())$('vendor').add(new Option(name,name))
 list();draw()
}).catch(()=>{$('selected').textContent='Unable to load the catalog. Reload to retry.'})
const scores=[['Bug reports & long chats',56,94,88],['Web calls',28,96,100],['Screen links',22,93,95],['Data stores',21,90,95],['Error logs',8,100,88]]
const heat=table('heat',[['Task','Cases','Haiku','Luna'],...scores.map(([s,n,a,b])=>[s,n,a+'%',b+'%'])])
scores.forEach((r,i)=>[2,3].forEach(j=>heat.rows[i+1].cells[j].style.background='hsl(166 48% '+(97-(r[j]-88)*1.9)+'%)'))
function point(i,r){const a=i*Math.PI*2/5;return [170+Math.sin(a)*r,146-Math.cos(a)*r]}
function svg(tag,attrs,label=''){const s=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const k in attrs)s.setAttribute(k,attrs[k]);s.textContent=label;document.querySelector('svg').append(s)}
for(const j of [25,50,75,100,2,3])svg('polygon',{points:scores.map((r,i)=>point(i,j>3?j:r[j]).join(',')).join(' '),stroke:j>3?'#c5d5d4':j===2?'#00796b':'#194cd0','stroke-width':j>3?1:2,'stroke-dasharray':j===3?'5 3':'none',fill:'none'})
;['Bug reports & chats','Web calls','Screen links','Data stores','Error logs'].forEach((s,i)=>{const [x,y]=point(i,128);svg('text',{x,y,'text-anchor':'middle'},s)})
