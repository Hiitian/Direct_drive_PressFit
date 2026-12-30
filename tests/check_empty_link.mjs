import assert from 'node:assert/strict';
import fs from 'node:fs';
const body=fs.readFileSync(new URL('../out/轴孔过盈配合计算器.html',import.meta.url),'utf8');
const code=body.split('<script>')[1].split('</script>')[0],fields={};
const doc={currentScript:{textContent:code},querySelector:k=>fields[k]??={addEventListener(){},innerHTML:''},querySelectorAll:()=>[],addEventListener(){}};
const sample={name:'PF-USER999',condition:'私有样例',group:'钢',source:'自定义',e:200,nu:.3,sy:345};
const store={getItem:k=>k==='pressfit-local-v3'?JSON.stringify({customs:[sample]}):null,setItem(){}};
const stop=()=>{throw Error('unexpected network call')};
const lines=code.slice(0,code.lastIndexOf('render();'))+`
return (text,via)=>{
 query=text.trim();searchMode=via;libResults(true);
 const all=matchQuery(knownRecords(),query);
 return {tabs:$('#filters').innerHTML,html:$('#matches').innerHTML,n:all.length,c:all.filter(r=>customs.includes(r)).length,web:webTerm(query)};
}
`;
const show=new Function('document','localStorage','fetch','window',lines)(doc,store,stop,{open:stop,fetch:stop});
const plain=x=>x.replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/\s/g,'');
const runs=[],fails=[];
for (const mode of ['all','local','mine','net']){
 for(const text of ['','   ','6061','P06','PT-XZ9907','EX-997B + Demo / R&D','PF-USER999','6061']){
  const r=show(text,mode),q=text.trim();
  runs.push([mode,q]);
  try{
   const buttons=[...r.tabs.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/g)].map(m=>plain(m[1]));
   assert.deepEqual(buttons,['本地材料'+r.n,'自定义材料'+r.c,'在线数据库']);
   const missing=q!==''&&mode!=='net'&&(mode==='mine'?r.c===0:r.n===0);
   const hints=[...r.html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)].filter(m=>/要不试试/i.test(plain(m[2])));
   assert.equal(hints.length,Number(missing),'manual hint count');
   if(missing){
    const [_,attr,label]=hints[0],url=new URL(attr.match(/href="([^"]+)"/)[1].replaceAll('&amp;','&'));
    assert.match(r.html,mode==='mine'?/暂无匹配的自定义材料/:/没有匹配的本地材料/);
    assert.equal(url.protocol,'https:');assert.match(url.hostname,/^(?:www\.)?matweb\.com$/);
    assert([q,r.web].includes(url.searchParams.get('SearchText')));
    assert.match(plain(label),/MatWeb/i);assert(plain(label).includes(plain(q)));
    assert.match(attr,/target="_blank"/);
   }
  }catch(err){fails.push([mode,q,err.message.slice(0,125)])}
 }
}
console.log(runs.length,'cases,',fails.length,'failures');if(fails.length){console.log(fails.slice(0,3));process.exitCode=1}
