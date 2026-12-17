const fs=require('node:fs');const vm=require('node:vm');const assert=require('node:assert/strict');
const ctx={window:{}};vm.runInNewContext(fs.readFileSync('docs/data.js','utf8'),ctx);
const rows=ctx.window.observations, review=require('./docs/model.js');
const baseline={start:240,low:0,high:99,week:-1,q:1,mult:100,extra:0};
let tests=0;
for(const start of [240,275,299])for(const high of [40,99])for(const week of [-1,4])for(const q of [0,1,2,3])for(const mult of [75,100,130])for(const extra of [0,1000]){
const r=review(rows,{...baseline,start,high,week,q,mult,extra});
assert.equal(r.n,rows.filter(x=>x[0]>=start&&x[1]<=high&&(week===-1||x[0]%5===week)).length);
assert.equal(r.breaches,r.out.filter(x=>x[5]>0).length);
assert.equal(r.short,r.out.reduce((s,x)=>s+x[5],0));
assert.equal(r.reserve,r.out.reduce((s,x)=>s+x[4],0));
assert.equal(r.breaches,r.bins.reduce((s,b)=>s+b.breaches,0));
tests++;
}
const b=review(rows,baseline);console.log(JSON.stringify({tests,n:b.n,breaches:b.breaches,short:b.short,reserve:b.reserve}));
assert.equal(review(rows,{...baseline,low:99,high:0}).n,0);
assert.ok(review(rows,{...baseline,q:3}).breaches<=b.breaches);
