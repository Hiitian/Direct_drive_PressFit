const packData=/*PACK*/null;
const storageKey='pressfit-local-v3',nameHTML='轴孔过盈配合计算器_含自定义材料.html';
let boundHandle=null,boundText='',saving=false,saveMessage='';
function safeEntry(m){
 return m&&typeof m.name==='string'&&m.name.trim()&&DB.groups.includes(m.group)&&usable(m)&&(m.sy==null||valid(m.sy)&&m.sy>0)&&(!m.url||validURL(m.url))
}
function asMine(m){
 return {...m,cite:m.cite||(m.source==='自定义'?'':m.source),source:'自定义'}
}
function initialData(){
 let recent={},old={},mine=[];
 try{recent=JSON.parse(localStorage.getItem(storageKey)||'{}')||{}}catch{}
 if(!recent.customs){
   try{old=JSON.parse(localStorage.getItem('pf-stock-2026-2')||'{}')||{};mine=JSON.parse(localStorage.getItem('pf-materials-v1')||'[]')}catch{}
 }
 const list=m=>Array.isArray(m)?m.filter(safeEntry):[];
 const removed=new Set(Array.isArray(recent.removed)?recent.removed:[]);
 customs=uniqueRows([...list(recent.customs),...list(packData?.customs).filter(m=>!removed.has(idOf(m))),...list(mine),...list(old.local),...list(old.teams)].map(asMine));
 archived=list(packData?.archived);
}
initialData();
function catalogStats(){return '<span>本地材料 <b>'+knownRecords().length+'</b> 组，含自定义材料 <b>'+customs.length+'</b> 组</span>'}
const fields=['牌号','状态','摩擦类别','弹性模量(GPa)','泊松比','屈服强度(MPa)','剪切模量(GPa)','来源','备注','链接'];
const cleanHeader=v=>String(v||'').normalize('NFKC').toLowerCase().replace(/[ \s()（）_.\[\]\/·\-]/g,'');
function parseTable(input,source='自定义'){
 let table=input.filter(a=>Array.isArray(a)&&a.some(v=>String(v??'').trim()));
 if(table.length<2||table.length>5001)throw Error('数据应有表头和 1 至 5000 条材料记录。');
 const headers=table.shift().map(cleanHeader);
 const options=[/^(?:牌号|名称|名称或牌号|材料牌号|材料|材料名称|材料名|name|grade|material)$/, /^(?:状态|热处理状态|处理状态|材料状态|工况|condition|temper)$/, /^(?:类别|摩擦类别|摩擦分类|材料类别|group)$/, /^(?:e|杨氏模量e?|弹性模量e?|elasticmodulus|youngsmodulus)(?:gpa|mpa)?$/, /^(?:泊松比[νμ]?|泊松系数|nu|ν|μ|poisson|poissonratio)$/, /^(?:屈服强度|屈服参考|屈服点|sy|yield|yieldstrength|rp02|rel)(?:mpa|gpa)?$/, /^(?:g|剪切模量g?|切变模量g?)(?:mpa|gpa)?$/, /^(?:来源|数据来源|source|cite)$/, /^(?:备注|说明|参数说明|note)$/, /^(?:链接|来源链接|url)$/];
 const pos=options.map(re=>headers.findIndex(h=>re.test(h)));
 if(pos[0]<0||pos[3]<0||(pos[4]<0&&pos[6]<0))throw Error('未识别必要字段。至少需要牌号、弹性模量和泊松比（或剪切模量），请下载模板核对表头。');
 const results=[];
 const builtKeys=new Set(baseRows.map(m=>idOf({...m,cite:m.source})));
 table.forEach((line,j)=>{
  const value=k=>String(line[pos[k]]??'').trim().normalize('NFKC');
  const fail=t=>{throw Error('数据第 '+(j+1)+' 条'+(value(0)?'（'+value(0).slice(0,48)+'）':'')+'，'+t)};
  const numeric=k=>{
   const str=value(k);if(!str)return null;
   if(!/^[+−-]?(?:\d+(\.\d*)?|\.\d+)(?:[Ee][+-]?\d+)?$/.test(str)||!valid(number(str)))fail(fields[k]+' 应为数字。');
   return number(str);
  };
  const modulus=k=>{const n=numeric(k);return n===null?null:n/(headers[pos[k]]?.endsWith('mpa')?1000:1)};
  const name=value(0),condition=value(1),group=value(2)||'其他',e=modulus(3),g=modulus(6),cite=value(7),url=value(9);
  let nu=numeric(4),sy=numeric(5),note=value(8);
  if(!name||name.length>180||[condition,cite,note,url].some(s=>s.length>900))fail('名称缺失或字段过长。');
  if(!DB.groups.includes(group))fail('摩擦类别应使用 '+DB.groups.join('、')+'。');
  if(!valid(e)||e<=0||e>2000)fail('请检查弹性模量及表头单位。');
  if(g!=null&&(g<=0||g>2000))fail('请检查剪切模量及单位。');
  if(nu==null&&g!=null){try{nu=fromEG(e,g)}catch(e){fail(e.message)}note=[note,'ν 由 G = '+g+' GPa 与 E 推算'].filter(Boolean).join(' · ')}
  if(!valid(nu)||nu<=-1||nu>=.5)fail('缺少有效泊松比或剪切模量。');
  if(sy!=null&&headers[pos[5]].endsWith('gpa'))sy*=1000;
  if(sy!=null&&(!valid(sy)||sy<=0))fail('屈服强度应为正值或留空。');
  if(url&&!validURL(url))fail('来源链接请用 HTTPS 或留空。');
  const row={name,condition,group,e,nu,sy,cite,note,url,source};
  if(builtKeys.has(idOf(row)))row.cite='';
  results.push(row);
 });
 return uniqueRows(results);
}
function jsonTable(obj){
 const rows=Array.isArray(obj)?obj:obj?.rows||obj?.materials;
 if(!Array.isArray(rows)||!rows.length||rows.length>5000)throw Error('未识别材料记录。');
 if(Array.isArray(rows[0]))return rows;
 return [fields,...rows.map(r=>[r.name,r.condition,r.group,r.e,r.nu,r.sy,r.g,r.cite||r.source,r.note,r.url])];
}
async function panelFile(f,label){
 if(f.size>5242880)throw Error('文件超过 5 MB。');
 return parseTable(/\.json$/i.test(f.name)?jsonTable(JSON.parse(await f.text())):await readMaterialFile(f),label)
}
function downloadFile(name,blob){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(blob);
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function materialExport(template=false){
 const rows=template?[['示例钢材','示例状态','结构钢',206,.30,785,'','示例，导入前替换','','']]:
  customs.map(r=>[r.name,r.condition,r.group,r.e,r.nu,r.sy,'',r.cite||r.source,[r.note,r.aux].filter(Boolean).join(' · '),r.url]);
 const quote=x=>{let s=String(x??'');if(typeof x==='string'&&/^\s*[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
 downloadFile(template?'材料导入模板.csv':'自定义材料.csv',new Blob(['\uFEFF'+[fields,...rows].map(r=>r.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
}
function packedHTML(){
 const start='const pack'+'Data=/*PACK*/',end=';\nconst storage'+'Key=';
 const i=templateHTML.indexOf(start)+start.length,j=templateHTML.indexOf(end,i);
 if(i<start.length||j<0)throw Error('HTML 模板不完整');
 const encoded=JSON.stringify({customs,archived}).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
 return templateHTML.slice(0,i)+encoded+templateHTML.slice(j);
}
function downloadHTML(html=packedHTML()){downloadFile(nameHTML,new Blob([html],{type:'text/html;charset=utf-8'}))}
function saveHint(){
 const support=typeof window.showOpenFilePicker==='function'&&window.isSecureContext;
 return '<div class="savehint"><span id="howSave">'+esc(boundHandle?'会写回 '+boundHandle.name:'保存时自动下载含自定义材料的 HTML，下次打开下载的版本。')+'</span>'+
 (support?btn('writeHere',boundHandle?'取消写回':'允许写回原 HTML','',null,'bare'):'')+'</div>'
}
async function bindHTML(button){
 const out=$('#howSave');if(!out)return;
 if(boundHandle){boundHandle=null;boundText='';button.textContent='允许写回原 HTML';out.textContent='保存时自动下载含自定义材料的 HTML。';return}
 try{
  const [handle]=await window.showOpenFilePicker({multiple:false,types:[{description:'选择当前打开的计算器 HTML',accept:{'text/html':['.html','.htm']}}]});
  const file=await handle.getFile();
  if(!/\.html?$/i.test(file.name)||file.size>new Blob([templateHTML]).size*1.15||!file.size)throw Error('请选择当前打开的计算器 HTML。');
  const current=await file.text();
  if(current.replace(/\r\n/g,'\n')!==templateHTML&&(!boundText||current!==boundText))throw Error('所选文件与当前计算器内容不同，已保留原文件。');
  if(await handle.requestPermission({mode:'readwrite'})!=='granted')throw Error('没有取得写入许可。');
  boundHandle=handle;boundText=current;button.textContent='取消写回';out.textContent='本次打开期间，保存时写回 '+file.name;
 }catch(e){out.textContent=(e.name==='AbortError'?'':e.name==='Error'?e.message:'未获得写入许可。')+'保存时自动下载含自定义材料的 HTML。'}
}
async function commitCustoms(next){
 if(saving)return false;
 saving=true;
 const prev=customs;customs=uniqueRows(next.filter(safeEntry).map(asMine));
 try{
  const html=packedHTML();
  let cached=false;
  try{
   const removed=(packData?.customs||[]).map(idOf).filter(k=>!customs.some(m=>idOf(m)===k));
   localStorage.setItem(storageKey,JSON.stringify({customs,archived,removed}));
   cached=true;
  }catch{}
  let written=false,fail='';
  if(boundHandle){
   let writer;
   try{
    const file=await boundHandle.getFile();
    if(file.size!==new Blob([boundText]).size||await file.text()!==boundText)throw Error('文件已变更');
    writer=await boundHandle.createWritable();await writer.write(html);await writer.close();writer=null;
    boundText=html;written=true;
   }catch(e){
    if(writer)try{await writer.abort()}catch{}
    fail='原文件未写回。';boundHandle=null;boundText='';
   }
  }
  if(!written)downloadHTML(html);
  saveMessage=fail+(written?'材料已写入 '+boundHandle.name:'已生成含自定义材料的 HTML，请使用下载的版本。')+(cached?'':' 浏览器未缓存。');
  return true;
 }catch(e){customs=prev;saveMessage='保存失败，请重试或导出 CSV。';return false}
 finally{saving=false}
}
function importDialog(){
 modal('导入自定义材料','<div class="importpanel"><div class="libcounts">'+catalogStats()+'</div><div class="dropfile">'+
 '<input type="file" accept=".xlsx,.csv,.tsv,.json" id="matFile" hidden>'+btn('import',icon('plus',17)+'选择材料表','',null,'primary')+
 '<p class="fine">支持 XLSX、CSV、TSV、JSON，最大 5 MB</p></div>'+
 '<p class="smallnote">表头至少包含牌号、弹性模量和泊松比，也可以提供同状态的剪切模量来推算泊松比。屈服强度留空时跳过该侧校核。</p>'+
 '<div class="filetools">'+btn('template','下载模板','',null,'bare')+btn('exportLib','导出自定义 CSV','',null,'bare')+btn('portable','另存 HTML','',null,'bare')+'</div>'+
 '<div role="status" id="localState"></div><div id="previewImport"></div>'+saveHint()+
 '<div class="actions">'+btn('backlib','返回材料库','',null,'outline')+'</div></div>','custom');
 const picker=$('#matFile');picker.onchange=()=>{const f=picker.files[0];if(f){picker.value='';previewFile(f)}};
 const drop=$('.dropfile');
 drop.ondragover=e=>{e.preventDefault();drop.classList.add('drag')};
 drop.ondragleave=()=>drop.classList.remove('drag');
 drop.ondrop=e=>{e.preventDefault();drop.classList.remove('drag');const file=e.dataTransfer.files[0];if(file)previewFile(file)};
}
let previewSerial=0;
async function previewFile(f){
 const serial=++previewSerial,area=$('#previewImport'),info=$('#localState');area.innerHTML='';info.textContent='正在核对材料表…';
 try{
  const rows=await panelFile(f,'自定义');if(!area.isConnected||serial!==previewSerial)return;
  const current=new Set(customs.map(idOf)),add=rows.filter(r=>!current.has(idOf(r)));
  info.textContent=f.name+'　'+rows.length+' 组有效参数，可新增 '+add.length+' 组。';
  if(!add.length)return;
  area.innerHTML=table(['牌号','状态','E (GPa)','ν','屈服 (MPa)'],add.slice(0,4).map(r=>[r.name,r.condition,round(r.e,6),round(r.nu,5),r.sy??'—']))+
  '<div class="actions"><button type="button" class="primary" id="useFile">确认导入 '+add.length+' 组</button></div>';
  $('#useFile').onclick=async e=>{
   e.currentTarget.disabled=true;
   const ok=await commitCustoms([...add,...customs]);
   if(ok){query='';searchMode='mine';limit=48;libDialog(libraryTarget,true);$('#matches').insertAdjacentHTML('afterbegin','<div class="savedmsg">'+esc(saveMessage)+'</div>')}
   else info.textContent=saveMessage;
  }
 }catch(e){info.textContent='未导入。'+e.message}
}

