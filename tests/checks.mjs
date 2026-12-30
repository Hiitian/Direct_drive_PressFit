import assert from 'node:assert/strict';
import fs from 'node:fs';
const get = f=>fs.readFileSync('src/'+f,'utf8');
const DB=JSON.parse(get('data.json'));
const {solve,fresh}=new Function('DB',get('model.js')+';return {solve,fresh}')(DB);
const near=(n,m)=>assert.ok(Math.abs(n-m)<1e-8*Math.max(m,1),n+' != '+m);
let y=fresh(),a=solve(y);
const cases=[
 {p:283.1472644509001,eta:.7593066489012112,del:29,g:34.5,hoop:671.3861312882756,force:2107.3372292994254,torque:4.214674458598851,stressH:849.1365362041688,criticalH:22.199021236636145,criticalS:20.99614139493447,bearing:.7994205549184029,play:1.4529796526761463},
 {p:58.03362475789388,eta:.7540248779877663,del:6,g:73,hoop:138.61979060299714,force:430.5220477657431,torque:.8642730108897292,stressH:175.00844797103642,play:3.066985454386229,bearing:.7785046174684463}
];
cases.forEach((row,i)=>Object.entries(row).forEach(([k,z])=>near(a.rows[i][k],z)));
assert.equal(a.rows[0].statusS,'超限');assert.equal(a.rows[1].statusH,'低于阈值');
let n=0;
for (const shape of [0,1,2])for(const s of DB.materials)for(const h of DB.materials)for(const oil of [0,1]){
 const x={...fresh(),s,h,shape,oil,di:1.4};const r=solve(x);assert.ok(r.rows);
 const i=DB.groups.indexOf(s.group),j=DB.groups.indexOf(h.group);const mu=DB.pairs[DB.matrix[i][j]-1][1+oil];
 assert.equal(r.mu,mu);
 r.rows.forEach((row,q)=>{
 const d=q?4.015:4;
 const ps=(1-s.nu+(shape===1?2*1.4**2/(d*d-1.4**2):0))/s.e;
 const ph=(1+h.nu+2*d*d/(6.272**2-d*d))/h.e;
 const p=(q?6:29)/(d*(ph+ps));
 const force=mu*p*d*Math.PI*6.5*(shape===2?cases[q].eta:1);
 near(row.p,p);near(row.force,force);near(row.torque,force*d*.0005);
 near(row.stressS,shape===1?2*d*d*p/(d*d-1.96):p);
 });
 n++;
}
for(const y of [{ds:[4,'',0]},{wh:[3.3,0,0]},{dh:[4,0,.02]},{shape:1,di:4},{shape:1,di:''},{D:4},{L:-1},{mt:-2},{hO:{...fresh().hO,nu:.5}}])assert.ok(!solve({...fresh(),...y}).rows);
const fit=x=>solve({...fresh(),shape:0,...x});
assert.equal(fit({ds:[4,.020,-.025]}).rows[1].force,0);
assert.equal(fit({ds:[4,-.02,-.03]}).rows[0].force,0);
assert.equal(fit({ws:[0,0,0]}).rows[0].eta,1);
assert.equal(fit({L:0}).rows[0].torque,0);
assert.equal(fit({ms:0,mt:.125}).rows[0].force,0);
assert.ok(fit({ms:0,mt:.125}).rows[0].torque>0);
near(fit({sO:{e:210,nu:.3,sy:520,upper:''},hO:{e:70,nu:.3,sy:280,upper:''},ds:[15,.02,.02],dh:[15,0,0],D:23,L:27,ms:.17}).rows[0].force.toFixed(2),6698.93);
const all=JSON.parse(get('profiles.json'));
console.log('OK',n,'material, lubrication & shape cases, plus P06 reference, invalid inputs.');
// UI and export units must agree for every independent choice of force and torque unit.
const surfaces={};
const mockDocument={querySelectorAll:()=>[],querySelector:s=>surfaces[s]??={addEventListener(){}}};
const testUnits=new Function('DB','PROFILES','VARIANTS','STOCK','document',
 ['model','ui','reader','library','storage','dialogs'].map(n=>get(n+'.js')).join('\n')+
 `;return {forceUnits,torqueUnits,builtInCount,catalogStats,resultText,show(i=unit,j=torqueUnit,shape=2){
   unit=i;torqueUnit=j;x.shape=shape;x.di=1.4;lastResult=solve(x);renderResult(lastResult);
   return {rows:exportRows(),data:lastResult.rows,html:$('#results').innerHTML};
 }}`
)(DB,all,JSON.parse(get('variants.json')),JSON.parse(get('stock.json')),mockDocument);
assert.ok(testUnits.builtInCount>800);
const first=testUnits.show();
assert.equal(first.rows[0][2],'kgf');assert.equal(first.rows[1][2],'N·m');
assert.match(first.html,/214\.89/);
for(const shape of [0,1,2])for(let i=0;i<3;i++)for(let j=0;j<3;j++){
 const {rows,html,data}=testUnits.show(i,j,shape);
 const f=['kgf','N','kN'][i],t=['N·m','kgf·m','kgf·cm'][j];
 assert.equal(rows[0][2],f);assert.equal(rows[1][2],t);
 assert.equal(rows.filter(a=>a[1]==='torque').length,3);
 assert.equal(rows.some(a=>a[1]==='bearing'),shape===2);
 for(const [n,k,u,d,m] of rows.filter(a=>['torque','force','bearing','total','extra'].includes(a[1]))){
  near(m,{'N':1,'kN':.001,kgf:1/9.80665,'N·m':1,'kgf·m':1/9.80665,'kgf·cm':1/.0980665}[u]);
 }
 for(const [key,element] of [['force',testUnits.forceUnits[i]],['torque',testUnits.torqueUnits[j]]])
 for(const row of data)assert.ok(html.includes(testUnits.resultText(row[key],element)+'</strong><span>'+element.name+'</span>'));
}
console.log('OK 27 display and export configurations, plus defaults and material counts.');
