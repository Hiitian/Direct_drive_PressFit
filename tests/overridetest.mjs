import fs from 'node:fs'
import assert from 'node:assert/strict'
const text=fs.readFileSync('out/轴孔过盈配合计算器.html','utf8')
const script=text.split('<script>')[1].split('</script>')[0].split("document.addEventListener('click',e=>{")[0]
const api=new Function('document',script+';return {solve,fresh,knownRecords,matchQuery,friction,customs,DB}')( {querySelector:()=>({addEventListener(){}}),querySelectorAll:()=>[]});
const all=api.knownRecords()
const base=api.fresh(),values=JSON.stringify(all)
const count=all.filter(m=>m.sy>0).length
console.log('usable',all.length,'sy',count)
let steps=0
for(const m of all)for (const s of ['s','h']){
 let input={...api.fresh(),[s]:m}
 const def=api.solve(input)
 assert(def.rows)
 input[s+'O'].e='209.3';input[s+'O'].nu='0.2931';input[s+'O'].sy='575';
 let a=api.solve(input);assert.equal(a.mats[s].e,209.3);assert.equal(a.mats[s].nu,.2931);assert.equal(a.mats[s].sy,575)
 input[s+'O'].nu=''
 a=api.solve(input);assert.equal(a.mats[s].nu,m.nu);assert.equal(a.mats[s].e,209.3);assert.equal(a.mats[s].sy,575)
 input[s+'O'].sy='';a=api.solve(input)
 assert.equal(a.mats[s].sy,m.sy??null)
 input[s+'O'].e=''
 assert.deepEqual(api.solve(input),def)
 input[s+'O'].nu='0';assert.equal(api.solve(input).mats[s].nu,0)
 input[s+'O'].nu='';input.ms='0.15';input.mt='0.2'
 assert.equal(api.solve(input).mt,.2)
 input.mt='';assert.equal(api.solve(input).mt,.15)
 input.ms='';assert.deepEqual(api.solve(input),def);steps++
}
assert.equal(JSON.stringify(all),values)
console.log(steps,'override and blank reset cases in both roles, no database mutation')
console.log('P06 default change and clear', [base,{...base,sO:{...base.sO,e:'210'}},base].map(x=>(api.solve(x).rows[0].force/9.80665).toFixed(2)))
