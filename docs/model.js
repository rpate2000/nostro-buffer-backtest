function review(rows,s){
 const bins=Array.from({length:10},()=>({n:0,breaches:0,short:0}));
 const out=[];
 let reserve=0, short=0, breaches=0;
 for(const [day,account,actual,peak,...p] of rows){
  if(day < s.start || account < s.low || account > s.high || (s.week!==-1 && day%5!==s.week))continue;
  const held=Math.ceil(p[s.q]*s.mult/100)+s.extra, deficit=Math.max(0,actual-held);
  reserve+=held;short+=deficit;breaches+=+(deficit>0);
  const b=bins[Math.floor(peak/20)];b.n++;b.breaches+=+(deficit>0);b.short+=deficit;
  out.push([day,account,actual,peak,held,deficit]);
 }
 return {bins,out,reserve,short,breaches,n:out.length};
}
if(typeof module!=='undefined') module.exports=review;
