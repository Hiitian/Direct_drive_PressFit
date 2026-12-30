import fs from 'node:fs';
import assert from 'node:assert/strict';
const file=fs.readFileSync('out/轴孔过盈配合计算器.html','utf8');
const logic=file.split('<script>')[1].split('</script>')[0].split("document.addEventListener('click',e=>{")[0];
const {solve,fresh,records,matchQuery,builtInCount}=new Function('document',logic+';return {solve,fresh,records:knownRecords(),matchQuery,builtInCount}')( {querySelector:()=>({addEventListener(){}}),querySelectorAll:()=>[]});
assert.equal(records.length,builtInCount);
let tests=0;const base=fresh();
for(const s of records) {
 assert.ok(s.nu>-1&&s.nu<0.5&&(s.sy===null||s.sy>0)&&s.e>0,s.name);
 assert.ok(matchQuery(records,s.name).includes(s),s.name);
 for(const h of records)for(const shape of [0,1,2])for(const oil of [0,1]){
 const fit=solve({...base,s,h,shape,oil,di:1.2});assert.ok(fit.rows);
 assert.ok(fit.rows.every(r=>r.torque>=0&&r.force>=0&&Number.isFinite(r.torque+r.force)));
 tests++;
 }}
console.log('Total',tests,'pair/shape/lubrication cases; examples', ['42CrMo','20CrMnTi','316L','6061','7075','不锈钢','45号钢'].map(q=>[q,matchQuery(records,q).length]));
