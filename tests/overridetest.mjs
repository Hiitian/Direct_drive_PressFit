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

// Exercise the prompts and reset controls in the actual bundled UI, without a browser dependency.
const controls={},fields=[]
const mock=()=>({
 addEventListener(){},setAttribute(k,v){this[k]=v},
 classList:{toggle(k,v){this[k]=v}},nextElementSibling:{},parentElement:{classList:{toggle(k,v){this[k]=v}}}
})
const doc={
 querySelector:q=>controls[q]??=mock(),
 querySelectorAll:q=>['[data-field]','.valuebox input'].includes(q)?fields:[]
}
const view=new Function('document',script+`;step=2;return {matPane,geometry,refresh,update}`)(doc)
const markup=view.matPane()
assert.ok(view.geometry().includes('可编辑'))
assert.ok(markup.includes('清空恢复默认')&&markup.indexOf('数值可编辑')<markup.indexOf('class="mg"'))
assert.equal(markup.match(/class="editmark"/g)?.length,10)
for(const match of markup.matchAll(/<input [^>]*data-field="([^"]+)" value="([^"]*)" placeholder="([^"]*)"[^>]*aria-describedby="inputHelp"/g)){
 const [,field,value,placeholder]=match
 const el={...mock(),dataset:{field},value,placeholder}
 controls['#in-'+field]=el
 fields.push(el)
}
assert.equal(fields.length,10)
const field=k=>fields.find(f=>f.dataset.field===k)
const set=(k,v)=>{const el=field(k);el.value=v;view.update(el)}
view.refresh()
const reset=controls['[data-act=clearMods]']
assert.equal(reset.disabled,true)
const original=controls['#results'].innerHTML
assert.ok(fields.every(f=>f.nextElementSibling.hidden&&!f.classList.manual))
set('se','210')
assert.notEqual(controls['#results'].innerHTML,original)
assert.equal(field('se').nextElementSibling.hidden,false)
assert.equal(field('se').classList.manual,true)
assert.equal(reset.disabled,false)
set('ms','0')
assert.equal(String(field('mt').placeholder),'0')
assert.match(controls['#nEdited'].textContent,/2 项/)
set('se','-1')
assert.equal(field('se').classList.bad,true)
set('se','')
set('ms','')
assert.equal(field('se').classList.bad,false)
assert.ok(fields.every(f=>f.nextElementSibling.hidden&&!f.classList.manual))
assert.equal(reset.disabled,true)
assert.equal(controls['#results'].innerHTML,original)
console.log('Editor prompts, manual values, invalid input and reset controls OK')
