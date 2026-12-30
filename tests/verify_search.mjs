import assert from 'node:assert/strict'
import fs from 'node:fs'
const html=fs.readFileSync('out/轴孔过盈配合计算器.html','utf8')
function startup(text,mem={}){
 const code=text.split('<script>')[1].split('</script>')[0];
 const mockDoc={currentScript:{textContent:code},querySelector:()=>({addEventListener(){}}),querySelectorAll:()=>[],addEventListener(){}}
 const storage={getItem(k){return mem[k]},setItem(k,v){mem[k]=v}};
 const script=code.slice(0,code.lastIndexOf('render();'));
 return new Function('document','localStorage',script+String.raw`
 let download;
 downloadFile=(name,blob)=>download=blob;
 return {read:()=>download,customs:()=>customs,lookup:(q,mode='all')=>matchQuery(mode==='mine'?customs:mode==='net'?mwRefs:knownRecords(),q),mwURL,templateHTML,packedHTML,commitCustoms,panelFile,parsePropertyText,materialExport,STOCK,fromEG,
 write: async (r,f)=>{boundHandle=f;boundText=templateHTML;return commitCustoms(r)},mode:()=>saveMessage,model:x,solve}
 `)(mockDoc,storage);
}
const w=startup(html)
assert.equal(w.templateHTML,html)
const initialCount=w.lookup('').length
assert.equal(initialCount,830,'Check the change in the number of built-in materials')
for(const n of ['6061','SUS304','304 不锈钢','不锈钢304','AISI 304','铝合金 6061','6061-T6','TC4','SUS420','304','PEEK']){assert(w.lookup(n).length>0,n);assert(w.lookup(n,'net').length>0,n)}
for(const n of ['P06','42CrMo','20CrMnTi','45号钢','45#','52100','D2','H13','PA66','POM','聚甲醛','18Ni300','304L','Q235B','1Cr13','青铜','铜','铸铁','尼龙66','7055','ABS','钕铁硼','ADC12','SMF5030','PIN轴','SUS303Cu'])assert(w.lookup(n).length>0,n)
assert.equal(w.lookup('P06').length,4);assert.equal(w.lookup('45钢')[0].name,'45钢')
assert.equal(w.lookup('52100')[0].id,'steel-52100')
assert(!w.lookup('304').some(m=>m.name.includes('Monel')))
assert(!w.lookup('P06','mine').length)
assert(w.mwURL('304 不锈钢').endsWith('SearchText=304'));assert(w.mwURL('S45C & JIS').endsWith('SearchText=S45C%20%26%20JIS'))
assert(!/(caishuku\.com|setInterval\(|fetch\(|立即更新|国际补充|数据更新|国内查询)/.test(html))
for(const row of w.lookup('','net'))assert.match(row.url,/^https:\/\/(?:apm|www)\.matweb\.com\//)
let rows=await w.panelFile(new File(['牌号,状态,弹性模量(MPa),剪切模量(MPa),屈服强度,摩擦类别\n测试6061,退火,210000,81000,888,结构钢\n测试6061,改性,210000,81000,855,结构钢\n</script><script>alert(2),特殊,70000,26000,,铝'],'材料.csv'),'自定义')
assert.equal(rows.length,3);assert.equal(rows[0].nu,.2962963)
assert.equal(w.fromEG(210,81),.2962963)
assert(await w.commitCustoms(rows.concat(rows)))
assert.equal(w.lookup('测试6061','mine').length,2)
assert.equal(w.lookup('测试6061').length,2)
assert.equal(w.lookup('').length,initialCount+3)
const copy=await w.read().text()
assert(!copy.includes('</script><script>alert(2)'))
const fresh=startup(copy);assert.equal(fresh.customs().length,3)
assert.equal(fresh.lookup('测试6061').length,2);assert.equal(fresh.templateHTML,copy);assert.equal(fresh.packedHTML(),copy)
fresh.materialExport();const csv=await fresh.read().text();assert.match(csv,/退火/);
assert.equal((await fresh.panelFile(new File([csv],'out.csv'),'自定义')).length,3)
let next=rows.slice(0,1),written=''
const withPerm={getFile:async()=>new File([html],'original.html'),createWritable:async()=>({write:async s=>{written=s},close:async()=>{}})}
const v=startup(html);assert(await v.write(next,withPerm));assert(v.mode().includes('写入'))
assert.equal(startup(written).lookup('测试6061').length,1);assert(!v.read())
let f2=startup(html);assert(await f2.write(next,{getFile:async()=>new File(['changed'],'original.html'),createWritable:async()=>{throw Error('unreachable')}}))
assert.match(f2.mode(),/未写回/);assert((await f2.read().text()).includes('测试6061'))
assert(await fresh.commitCustoms([]));assert.equal(startup((await fresh.read().text())).customs().length,0)
const parsed=w.parsePropertyText("Poisson's Ratio 0.31\nTensile Strength, Ultimate 511 MPa\nModulus of Elasticity 89 GPa\nTensile Strength, Yield 300 MPa")
assert.equal(parsed.sy,300);assert.equal(parsed.e,89);assert.equal(parsed.nu,.31)
console.log('PASS matches, three sources, ordering, no old network, MatWeb links, paste, local reads, custom import, HTML persistence, writeback/fallback and escaping.')
