const f=document.querySelector('#f'), change=document.querySelector('#change'), clock=document.querySelector('#clock'), bins=document.querySelector('#bins');
const fmt=new Intl.NumberFormat('en').format;
const initial={start:240,low:0,high:99,week:-1,q:1,mult:100,extra:0};
let prev=null, prior=initial, active=null;
const select=(x)=>document.querySelector(x);
function refreshQueue(){
 if(!prev)return;
 const rows=prev.out.filter(r=>r[5]>0&&(active===null||Math.floor(r[3]/20)===active)).sort((a,b)=>b[5]-a[5]||a[0]-b[0]||a[1]-b[1]);
 select('#queue-note').textContent=(active===null?'All intervals':'Buckets '+20*active+'–'+(20*active+19))+' · '+fmt(rows.length)+' shortfalls';
 select('#queue').innerHTML=rows.slice(0,6).map(([day,acc,peak,bucket,held,gap])=>'<li><span>Account '+String(acc).padStart(2,'0')+'<br><small>Day '+day+' · bucket '+bucket+' · held '+fmt(held)+'</small></span><b>−'+fmt(gap)+'</b></li>').join('')||'<li>No shortfalls match this selection.</li>';
 select('#all').disabled=active===null;
 Array.from(select('#intervals').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===active)));
 Array.from(clock.querySelectorAll('path')).forEach((p,i)=>p.classList.toggle('active',i===active));
}
select('#intervals').innerHTML=Array.from({length:10},(_,i)=>'<button type="button" data-i="'+i+'" aria-pressed="false">'+(20*i)+'–'+(20*i+19)+'</button>').join('');
select('#intervals').addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(!b)return;const i=+b.dataset.i;active=active===i?null:i;refreshQueue()});
select('#all').addEventListener('click',()=>{active=null;refreshQueue()});

if(clock.addEventListener) clock.addEventListener('click',e=>{const p=e.target.closest('[data-spoke]');if(!p)return; const i=Number(p.dataset.spoke);active=active===i?null:i;refreshQueue()});
const stats=[['n','Account-days',''],['breaches','Shortfall days',''],['reserve','Prefunding',' units'],['short','Uncovered draw',' units']];
function config(){return Object.fromEntries(Object.entries(initial).map(([k,v])=>{const el=f.elements[k];const x=+el.value;return [k,el.value!==''&&el.validity.valid?x:v]}))}
function render(key='Baseline',kind='Same policy and scope'){
 const s=config(),now=review(window.observations,s);
 const el=f.elements[key], label=el?.parentElement.firstChild.textContent.trim()||key;
 const show=(val)=>el?.tagName==='SELECT'?Array.from(el.options).find(x=>x.value==val)?.text:fmt(val);
 change.innerHTML='<strong>'+label+' · '+kind+'</strong>'+(el?' · '+show(prior[key])+' → '+show(s[key]):'')+
 (now.n===0?'<p>No observed account-days. Funding and breach comparisons unavailable.</p>':
 '<ul>'+stats.map(([k,n,u])=>{const delta=now[k]-(prev?.[k]??0);return '<li>'+n+': '+(!prev?'':!prev.n?'N/A → ':fmt(prev[k])+u+' → ')+fmt(now[k])+u+(!prev?.n?'':delta===0?' (unchanged)':' ('+(delta>0?'+':'')+fmt(delta)+u+')')+'</li>'}).join('')+'</ul>');
 let sw='';
 now.bins.forEach((b,i)=>{const a=i*Math.PI/5-Math.PI/2, p=r=>[240+r*Math.cos(a),145+r*Math.sin(a)];
 const base=p(29), tip=p(36+160*b.breaches/Math.max(...now.bins.map(b=>b.breaches),1)*.5), lab=p(116);
 sw+='<path data-spoke="'+i+'" d="M'+base.join(' ')+' L'+tip.join(' ')+'" stroke="var(--primary)" stroke-width="13" stroke-linecap="round"/><text x="'+lab[0]+'" y="'+lab[1]+'" dominant-baseline="central" text-anchor="middle">'+(20*i)+'</text>';
 });
 clock.innerHTML='<circle cx="240" cy="145" r="105" fill="var(--chart-paper)" stroke="var(--border)"/>'+sw+'<text x="240" y="149" text-anchor="middle">'+now.breaches+'</text>';
 bins.innerHTML=now.bins.map((b,i)=>'<tr><th scope="row">'+(20*i)+'–'+(20*i+19)+'</th><td>'+fmt(b.n)+'</td><td>'+fmt(b.breaches)+'</td><td>'+fmt(b.short)+'</td></tr>').join('');
 const view=select('#status');
 view.dataset.level=now.breaches?'risk':'clear';
 select('#verdict').textContent=!now.n?'No comparable account-days':now.breaches?'Review '+fmt(now.breaches)+' observed shortfalls':'No shortfalls in selected scope';
 select('#verdict-detail').textContent=now.n?fmt(now.short)+' uncovered units · '+fmt(now.n)+' holdout account-days.':'Change the account or day scope to see evidence.';
 select('#summary').innerHTML=stats.map(([k,label,u])=>'<article><span class="kicker">'+label+'</span><b>'+(now.n?fmt(now[k]):'—')+'</b><small>'+(u?'synthetic units':'scoped count')+'</small></article>').join('');
 const base=review(window.observations,{...s,q:1,mult:100,extra:0});
 const cmp=select('#compare');
 const cover=x=>((x.n-x.breaches)/x.n*100).toFixed(1)+'%';
 cmp.innerHTML=now.n?'<div class="scroll"><table><thead><tr><th scope="col">Measure</th><th scope="col">90th baseline</th><th scope="col">Current</th></tr></thead><tbody><tr><th scope="row">Coverage</th><td>'+cover(base)+'</td><td>'+cover(now)+'</td></tr><tr><th scope="row">Shortfall days</th><td>'+fmt(base.breaches)+'</td><td>'+fmt(now.breaches)+'</td></tr><tr><th scope="row">Prefunding units</th><td>'+fmt(base.reserve)+'</td><td>'+fmt(now.reserve)+'</td></tr><tr><th scope="row">Uncovered units</th><td>'+fmt(base.short)+'</td><td>'+fmt(now.short)+'</td></tr></tbody></table></div>':'<p>No comparable account-days in the current scope.</p>';
 prev=now;prior=s;refreshQueue();
}
f.addEventListener('input',e=>render(e.target.name,['q','mult','extra'].includes(e.target.name)?'Scenario policy':'Scope change'));
f.addEventListener('submit',e=>e.preventDefault());
f.addEventListener('reset',e=>{e.preventDefault();for(const [k,v] of Object.entries(initial))f.elements[k].value=String(v);active=null;render('Reset baseline','Policy and scope restored');});
document.querySelector('#export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['day,account,actual_peak,bucket,prefunding,deficit\n',prev.out.map(row=>row.join(',')).join('\n')],{type:'text/csv'}));a.download='nostro-evidence.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
render();
