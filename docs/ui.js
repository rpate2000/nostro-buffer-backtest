const f=document.querySelector('#f'), change=document.querySelector('#change'), clock=document.querySelector('#clock'), bins=document.querySelector('#bins');
const fmt=new Intl.NumberFormat('en').format;
const initial={start:240,low:0,high:99,week:-1,q:1,mult:100,extra:0};
let prev=null, prior=initial;
const stats=[['n','Account-days',''],['breaches','Shortfall days',''],['reserve','Prefunding',' units'],['short','Uncovered draw',' units']];
function config(){return Object.fromEntries(Object.entries(initial).map(([k,v])=>{const el=f.elements[k];const x=+el.value;return [k,el.value!==''&&el.validity.valid?x:v]}))}
function render(key='Baseline',kind='Same filed inputs'){
 const s=config(),now=review(window.observations,s);
 const el=f.elements[key], label=el?.parentElement.firstChild.textContent.trim()||key;
 const show=(val)=>el?.tagName==='SELECT'?Array.from(el.options).find(x=>x.value==val)?.text:fmt(val);
 change.innerHTML='<strong>'+label+' · '+kind+'</strong>'+(el?' · '+show(prior[key])+' → '+show(s[key]):'')+
 (now.n===0?'<p>No observed account-days. Funding and breach comparisons unavailable.</p>':
 '<ul>'+stats.map(([k,n,u])=>{const delta=now[k]-(prev?.[k]??0);return '<li>'+n+': '+(!prev?'':!prev.n?'N/A → ':fmt(prev[k])+u+' → ')+fmt(now[k])+u+(!prev?.n?'':delta===0?' (unchanged)':' ('+(delta>0?'+':'')+fmt(delta)+u+')')+'</li>'}).join('')+'</ul>');
 let sw='';
 now.bins.forEach((b,i)=>{const a=i*Math.PI/5-Math.PI/2, p=r=>[240+r*Math.cos(a),145+r*Math.sin(a)];
 const base=p(29), tip=p(36+160*b.breaches/Math.max(...now.bins.map(b=>b.breaches),1)*.5), lab=p(116);
 sw+='<path d="M'+base.join(' ')+' L'+tip.join(' ')+'" stroke="#007761" stroke-width="13" stroke-linecap="round"/><text x="'+lab[0]+'" y="'+lab[1]+'" dominant-baseline="central" text-anchor="middle">'+(20*i)+'</text>';
 });
 clock.innerHTML='<circle cx="240" cy="145" r="105" fill="#ffefe7" stroke="#dfb2b5"/>'+sw+'<text x="240" y="149" text-anchor="middle">'+now.breaches+'</text>';
 bins.innerHTML=now.bins.map((b,i)=>'<tr><th scope="row">'+(20*i)+'–'+(20*i+19)+'</th><td>'+fmt(b.n)+'</td><td>'+fmt(b.breaches)+'</td><td>'+fmt(b.short)+'</td></tr>').join('');
 prev=now;prior=s;
}
f.addEventListener('input',e=>render(e.target.name,['q','mult','extra'].includes(e.target.name)?'Scenario policy':'Scope change'));
f.addEventListener('submit',e=>e.preventDefault());
f.addEventListener('reset',()=>setTimeout(()=>render('Reset baseline','Policy and scope restored')));
document.querySelector('#export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['day,account,actual_peak,bucket,prefunding,deficit\n',prev.out.map(row=>row.join(',')).join('\n')],{type:'text/csv'}));a.download='nostro-evidence.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
render();
