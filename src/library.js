const groupNames={steel:'钢',al:'铝',cast:'铸铁',bronze:'青铜',other:'其他'};
const asPublic=m=>({...m,source:'Space Mushroom',group:groupNames[m.group]||'其他'});
const variants=VARIANTS.map(([n,condition,e,nu,sy,slug])=>{
 const al=/^\d{4}$/.test(n),steel=n.startsWith('AISI');
 return {name:al?n+'-'+condition.split(' ')[0]:n,aliases:al?'aluminium aluminum 铝合金':steel?'stainless steel 不锈钢':'alloy steel',
  condition,e,nu,sy,group:al?'铝':steel?'钢':'结构钢',url:slug.startsWith('https://')?slug:'https://www.makeitfrom.com/material-properties/'+slug,source:slug.startsWith('https://')?'Coatings':'MakeItFrom'};
});
const propLabels=['弹性模量 E (GPa)','泊松比 ν','屈服参考 (MPa)'];
let libraryTarget='s',searchMode='all',query='',shown=[],linkRows=[],limit=48,customs=[],archived=[],sessionLinks=[];
function validURL(url){
 try{const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password}catch{return false}
}
function liveLink(url,label){return validURL(url)?'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(label)+'</a>':esc(label)}
function usable(r){return valid(r.e)&&r.e>0&&valid(r.nu)&&r.nu>-1&&r.nu<.5}
const canonical=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/号钢/g,'钢').replace(/[\s_−–—-]/g,'');
function idOf(r){
 const key=v=>String(v||'').normalize('NFKC').trim();
 const cite=key(r.cite);
 return JSON.stringify([key(r.name),key(r.condition),r.group,r.e,r.nu,r.sy,key(r.url),cite==='自定义'||cite==='本地导入'?'':cite]);
}
function uniqueRows(rows){const ids=new Set();return rows.filter(m=>{const k=idOf(m);if(ids.has(k))return false;ids.add(k);return true})}
const baseRows=uniqueRows([...DB.materials,...STOCK.enterprise,...STOCK.gb,...variants,...PROFILES.flatMap(a=>a.rows.map(asPublic)),...STOCK.extra].filter(usable));
const builtInCount=baseRows.length;
function knownRecords(){return uniqueRows([...customs,...baseRows,...archived])}
const qWords=s=>String(s??'').normalize('NFKC').toLowerCase()
 .replace(/不[锈銹鏽][钢鋼]|stainless(?:[\s-]*steel)?|(?:sus|ss)\s*(?=\d{3})/g,' stainless ')
 .replace(/铝青铜/g,' aluminium bronze ').replace(/铝(?:合金|材)?|alumini?um(?:[\s-]+alloy)?|(?:^|\s)(?:aa|al)[ -]?(?=\d{4})/g,' aluminium ')
 .replace(/钛合金|钛/g,' titanium ').replace(/铜合金|铜/g,' copper ').replace(/镁合金|镁/g,' magnesium ')
 .replace(/镍(?:基)?(?:合金)?/g,' nickel ').replace(/碳(?:素)?钢/g,' carbon steel ').replace(/钢/g,' steel ')
 .replace(/尼龙/g,' nylon ').replace(/聚甲醛/g,' pom ').replace(/聚醚醚酮/g,' peek ').replace(/聚碳酸酯/g,' pc ')
 .replace(/(?:^|\s)(aisi|sae|uns|aa|astm|jis|alloys?|gb|iso|en|din)(?=\s|\d)/g,' ')
 .replace(/(?:牌号|材料|材质|合金|号|系列)/g,' ').replace(/[^a-z0-9\u3400-\u9fff]+/g,' ').trim().split(/\s+/).filter(Boolean);
const searchIndex=new WeakMap();
function keywords(m){
 if(searchIndex.has(m))return searchIndex.get(m);
 const desc=[m.name,m.aliases,m.group,m.condition,m.source,m.cite].filter(Boolean),flags=desc.join(' ');
 const name=canonical(m.name),words=qWords(flags.replace(/Steels and stainless/gi,'steel').replace(/Steels and /gi,'steel '));
 const codes=(m.name+' '+(m.aliases||'')).normalize('NFKC').toLowerCase().replace(/(?:^|\s)(?:aisi|sae|sus|aa|ss|al)\s*(?=\d)/g,' ').split(/[^a-z0-9]+/).filter(Boolean);
 if(m.group==='铝')words.push('aluminium');
 if(m.group==='钢'||m.group==='结构钢'||m.group==='烧结钢'||m.group==='优质结构钢')words.push('steel');
 const a={name,codes:new Set(codes),words:new Set(words),raw:desc.map(canonical),full:words.join(''),short:canonical(m.name).replace(/^(?:aisi|sae|sus|ss|aa|aluminiumalloy|aluminum|stainlesssteel)(?=\d)/,'')};
 searchIndex.set(m,a);return a
}
function matchQuery(records,q){
 if(!q.trim())return records.slice();
 let k=canonical(q).replace(/^(\d{2})(?:#|号)$/,'$1钢');
 const terms=qWords(k===canonical(q)?q:k),base=terms.join(''),grade=k.replace(/^(?:aisi|sae|ss|sus|aa|al|不锈钢|铝合金)(?=\d)/,'').replace(/(?:不锈钢|铝合金|钢)$/,'');
 const altemp=k.match(/^(?:al|aa|铝合金|aluminium|aluminum)?(\d{4})([ht]\d{1,4}|o)(?:铝合金)?$/);
 const bareNum=/^\d{3,5}$/.test(k),shortGrade=/^[a-z]\d{1,2}$/.test(k),cnSteel=/^\d{2}钢$/.test(k);
 const found=[];
 for(const m of records){
  const idx=keywords(m),raw=idx.raw;
  let score=idx.name===k?110:idx.short===grade?103:idx.name.startsWith(k)?95:idx.name.includes(k)?88:0;
  if(bareNum&&idx.name!==k){
   const ends=[...idx.codes].some(w=>new RegExp('^'+k+'[lfch]?$').test(w));
   if(!ends&&!idx.name.startsWith(k)&&!idx.name.includes('sus'+k))continue;
   score=idx.short===k||idx.name.startsWith('aisi'+k)||idx.name.startsWith('sus'+k)||idx.name.startsWith(k)?98:idx.name.includes(k)?88:64;
  }
  if(shortGrade&&!idx.words.has(k)&&!idx.codes.has(k)&&!idx.name.startsWith(k))continue;
  if(cnSteel&&idx.name!==k&&!idx.name.startsWith(grade+'号钢')&&!idx.name.startsWith(k)){
   if(!m.online||!idx.words.has(({'45钢':'1045','20钢':'1020'})[k]))continue;
  }
  if(/^(?:铝合金|铝材|aluminium|aluminum|铝)$/i.test(k)&&m.group!=='铝'&&!/铝合金|^alumini?um\s+(?!bronze)/i.test(m.name))continue;
  if(/^(?:不锈钢|stainless|stainlesssteel)$/.test(k)&&!idx.words.has('stainless'))continue;
  if(!score&&raw.some(s=>s.includes(k)))score=73;
  if(!score&&terms.length&&terms.every(t=>idx.words.has(t)))score=79;
  if(!score&&terms.length&&terms.every(t=>idx.words.has(t)||(/^\d{3,4}$/.test(t)&&[...idx.words].some(w=>new RegExp('^'+t+'[lfch]$').test(w))||(/^[a-z]{3,}$/.test(t)&&idx.full.includes(t)))))score=62;
  if(!score&&base.length>=3&&/[a-z]/.test(base)&&idx.full.includes(base)&&!/^\d+steel$/.test(base))score=60;
  if(!score&&altemp&&raw.some(s=>s.includes(altemp[1]))&&new RegExp('(?:^|[^a-z0-9])'+altemp[2]+'(?![0-9])','i').test(m.condition||''))score=76;
  if(!score&&/^tc4(?:钛合金)?$|^钛合金tc4$/.test(k)&&/ti6al4v/.test(idx.name))score=56;
  if(!score&&/^(?:45钢|20钢|40cr|42crmo)$/.test(k)&&m.online&&idx.words.has(({'45钢':'1045','20钢':'1020','40cr':'5140','42crmo':'4140'})[k]))score=39;
  if(!score)continue;
  if(altemp&&!new RegExp(altemp[1]+altemp[2]+'(?!\\d)').test(idx.name)&&!new RegExp('(?:^|[^a-z0-9])'+altemp[2]+'(?!\\d)','i').test(m.condition||''))continue;
  if(m.source==='自定义')score+=3;
  found.push([m,score]);
 }
 return found.sort((a,b)=>b[1]-a[1]).map(p=>p[0])
}
function groupFor(s){
 if(/bronze|青铜/i.test(s))return '青铜';
 if(/铝|alumini?um|\b(?:aa|al)\s*\d{4}/i.test(s))return '铝';
 if(/不锈钢|stainless|sus\d/i.test(s))return '钢';
 if(/钢|steel/i.test(s))return '结构钢';
 return '其他'
}
function webTerm(q){
 let s=q.trim().normalize('NFKC').replace(/[−–—]/g,'-');
 const tr={'不锈钢':'stainless steel','合金钢':'alloy steel','铝合金':'aluminum','铝材':'aluminum','钛合金':'titanium','镁合金':'magnesium','镇静钢':'killed steel','轴承钢':'bearing steel','工具钢':'tool steel','碳钢':'carbon steel','铸铁':'cast iron','青铜':'bronze','黄铜':'brass','铜合金':'copper','聚甲醛':'POM','聚碳酸酯':'polycarbonate','尼龙':'nylon','聚醚醚酮':'PEEK','聚四氟乙烯':'PTFE','工程塑料':'engineering plastics','钢':'steel','铝':'aluminum','钛':'titanium','铜':'copper','镍':'nickel','退火':'annealed','调质':'quenched tempered','正火':'normalized','冷拉':'cold drawn'};
 if(/^tc4$/i.test(s))return 'Ti-6Al-4V';
 if(/^(?:sus|aisi|ss)\s*\d+/i.test(s))s=s.replace(/^(?:sus|aisi|ss)\s*/i,'');
 if(/\d/.test(s)&&/[\u3400-\u9fff]/.test(s)&&!s.includes('尼龙'))s=s.replace(/[\u3400-\u9fff#]+/g,' ').trim();
 for(const [k,v] of Object.entries(tr))s=s.replaceAll(k,' '+v+' ');
 return s.replace(/\s+/g,' ').trim()||q.trim();
}
const mwBase='https://www.matweb.com/search/';
function mwURL(q){return q?mwBase+'QuickText.aspx?SearchText='+encodeURIComponent(webTerm(q)):mwBase+'Search.aspx'}
const mwRefs=STOCK.links.map(r=>({...r,online:true,source:'MatWeb',group:groupFor(r.name+' '+r.aliases)}));
function importWebLinks(e){
 const html=(e.clipboardData||e.dataTransfer)?.getData('text/html');if(!html||html.length>1600000||!/matweb\.com/i.test(html))return false;
 const box=document.createElement('template');box.innerHTML=html;
 const next=[];
 for(const a of box.content.querySelectorAll('a[href]')){
  let url;
  try{url=new URL(a.getAttribute('href'),mwBase)}catch{continue}
  if(!/^(?:(?:www|apm)\.)?matweb\.com$/i.test(url.hostname)||!/^\/search\/datasheet(?:text|_print)?\.aspx$/i.test(url.pathname))continue;
  const key=[...url.searchParams].find(([k,v])=>/^(?:matguid|matid|bassnum)$/i.test(k)&&/^[a-z0-9-]{2,50}$/i.test(v));
  const name=a.textContent.replace(/\s+/g,' ').trim().slice(0,155);if(!key||name.length<2)continue;
  const link=mwBase+'datasheet.aspx?'+key.join('=');
  if(next.concat(mwRefs,sessionLinks).some(r=>r.url.toLowerCase().includes(key.join('=').toLowerCase())))continue;
  next.push({name,url:link,condition:'从搜索结果粘贴',group:groupFor(name),source:'MatWeb',online:true});if(next.length>=100)break
 }
 if(!next.length)return false;
 e.preventDefault();sessionLinks=next.concat(sessionLinks);searchMode='net';query='';$('#query').value='';limit=48;libResults(true);return true
}
function libDialog(key,resume=false){
 if(!resume){libraryTarget=key==='h'?'h':'s';query='';searchMode='all';limit=48}
 modal('材料库','<div class="seekhead"><div class="bar libtop"><div class="seg">'+['轴材料','孔材料'].map((v,i)=>btn('target',v,i?'h':'s',libraryTarget===(i?'h':'s'))).join('')+'</div>'+
 '<div class="libtools">'+btn('importLib',icon('book',16)+'导入材料','',null,'bare')+btn('custom',icon('plus',16)+'新建材料','',null,'addmat')+'</div></div>'+
 '<div class="swrap"><i>'+icon('search',20)+'</i><input type="search" id="query" value="'+esc(query)+'" placeholder="搜索材料、牌号或状态，如 6061、304、P06" maxlength="100" autocomplete="off" aria-label="材料搜索"></div>'+
 '<div class="subbar"><div id="filters" role="group" aria-label="按分类筛选"></div><span id="filterHint"></span></div></div>'+
 '<div id="matches"></div><div class="libfoot"></div>','library');
 const q=$('#query');
 q.oninput=()=>{query=q.value.trim();limit=48;libResults(true)};
 q.onpaste=importWebLinks;q.ondrop=importWebLinks;
 q.onkeydown=e=>{if(e.isComposing)return;if(e.key==='Enter'||e.key==='ArrowDown'){e.preventDefault();$('#matches .use, #matches a')?.focus()}};
 libResults(true);q.focus({preventScroll:true});if(resume)q.select()
}
function localRow(m,i){
 const similar=/^(?:42crmo|40cr|tc4|20cr|20crmnti|45cr|adc12)$/i.test(canonical(query))&&canonical(m.name)!==canonical(query);
 const mine=customs.includes(m),who=libraryTarget==='s'?'轴':'孔',p06=m.condition?.startsWith('P06 ');
 const cite=[m.cite,m.note].filter(Boolean).join(' · ');
 const from=liveLink(m.url,m.source==='Excel'?(p06?'P06 图纸与材料表':'压入力计算校核表'):m.source);
 return '<div class="mrow localrow"><div class="mdata"><div class="mtitle">'+(similar?'<span class="mtag">相关牌号</span>':'')+(mine?'<span class="mtag">自定义</span>':'')+'<strong>'+esc(m.name)+'</strong>'+
 (m.condition?'<span class="mcond">'+esc(m.condition)+'</span>':'')+'</div>'+
 '<div class="params"><span>E <b>'+esc(round(m.e,6))+'</b> GPa</span><span>ν <b>'+esc(round(m.nu,5))+'</b></span><span>屈服 '+(m.sy==null?'—':'<b>'+esc(round(m.sy,4))+'</b> MPa')+'</span></div>'+
 '<details class="msource"><summary>来源与操作</summary><div>'+from+(cite?' · '+esc(cite):'')+(m.aux?'　'+liveLink(m.aux,m.auxLabel||'补充来源'):'')+(m.strengthSource?'　'+liveLink(m.strengthSource,'屈服来源'):'')+'</div>'+
 btn('copyMat','另存为自定义材料',i,null,'bare')+(mine?btn('removeMat','移除',i,null,'bare danger'):'')+'</details></div>'+
 btn('apply','用作'+who,i,null,'use','aria-label="选 '+esc(m.name)+' 用作'+who+'"')+'</div>'
}
function onlineRow(r,i){
 const compare=/^(42crmo|40cr|20钢|45钢|45号钢|tc4|adc12)$/i.test(canonical(query))&&!canonical(r.name).includes(canonical(query));
 return '<div class="mrow webrow"><div class="mdata"><strong>'+liveLink(r.url,r.name+' ↗')+'</strong>'+
 '<div class="mcond">'+(compare?'相关牌号 · ':'')+esc(r.condition)+'</div></div>'+btn('matweb','录入参数',i,null,'use')+'</div>'
}
function libResults(reset=false){
 if(!$('#matches'))return;
 const local=matchQuery(knownRecords(),query),mine=local.filter(m=>customs.includes(m));
 linkRows=matchQuery([...sessionLinks,...mwRefs],query);
 const tabs=[['local','本地材料',local.length,'含自定义材料'],['mine','自定义材料',mine.length,'手动新建和导入的材料'],['net','在线数据库',null,'查看 MatWeb 资料链接和全站检索入口']];
 $('#filters').innerHTML=tabs.map(([k,t,n,tip])=>btn('filter',t+(n===null?'':'<em>'+n+'</em>'),k,k===searchMode,'','title="'+tip+'"')).join('');
 $('#filterHint').innerHTML=searchMode==='all'?'<span>全部结果 · 本地优先</span>':btn('all','显示全部 '+icon('close',14),'',null,'bare');
 const rows=searchMode==='mine'?mine:local,net=searchMode==='all'||searchMode==='net';
 shown=searchMode==='net'?[]:rows.slice(0,limit);
 const more=rows.length>limit?btn('more','更多本地结果（还剩 '+(rows.length-limit)+' 组）','',null,'morebtn'):'';
 const banner='<div class="kicker">本地材料 <b>'+rows.length+'</b>'+(mine.length&&searchMode!=='mine'?'<span>含 '+mine.length+' 组自定义材料</span>':'')+'</div>';
 const key=query.trim();
 const suggestion=key&&!rows.length&&searchMode!=='net'
  ?'<div class="emptytip" style="margin-top:5px;font-size:.9rem;overflow-wrap:anywhere">'+liveLink(mwBase+'QuickText.aspx?SearchText='+encodeURIComponent(key),'要不试试在 MatWeb 搜索「'+key+'」？')+'</div>':'';
 const empty='<div class="mmessage">'+(searchMode==='mine'?'暂无匹配的自定义材料':'没有匹配的本地材料')+'　'+btn('custom','新建材料','',null,'bare')+suggestion+'</div>';
 const remote='<section class="matweb"><div class="kicker">'+icon('globe',16)+'在线数据库 · MatWeb</div>'+
 '<div class="webquery">'+liveLink(mwURL(query),(query?'在 MatWeb 搜索「'+webTerm(query)+'」':'打开 MatWeb 全站检索')+' ↗')+btn('matweb','粘贴物性','-1',null,'bare')+'</div>'+
 linkRows.map(onlineRow).join('')+'<div class="mwhelp">上方为匹配的资料页链接。全站结果在 MatWeb 打开，可复制结果链接列表，粘贴回搜索框选用。</div></section>';
 $('#matches').innerHTML=(searchMode==='net'?'':shown.length? (searchMode==='mine'?'<div class="kicker">自定义材料 <b>'+mine.length+'</b></div>':banner)+shown.map(localRow).join('')+more:empty)+(net?remote:'');
 if(reset){$('#matches').scrollTop=0;popup.scrollTop=0}
}

function choose(m){
 if(!m||!usable(m))return;
 x[libraryTarget]=m;x[libraryTarget+'O']={e:'',nu:'',sy:'',upper:''};
 x.mt=x.ms='';closeModal();if(!designMode&&step!==2)go(2);else render();
 notice((libraryTarget==='s'?'轴材料':'孔材料')+'已选用 '+m.name);
}
function fromEG(e,g){
 if(!valid(e)||!valid(g)||e<=0||g<=0)throw Error('请填入正的 E、G，单位均为 GPa。');
 const v=round(e/(2*g)-1,7);
 if(v<=-1||v>=.5)throw Error('推算值超出 −1 至 0.5，请核对单位、温度和材料状态。');
 return v;
}
function customMat(m={},derive=false){
 const fromWeb=!!m.online;
 const paste='<details class="egbox pastebox" '+(fromWeb?'open':'')+'><summary>粘贴材料物性，自动识别数值和单位</summary>'+
 (fromWeb?'<p>'+liveLink(m.url,'打开 MatWeb 资料 ↗')+'</p>':'')+
 '<textarea id="pasteProps" maxlength="100000" aria-label="粘贴物性" placeholder="从资料页复制带名称和单位的参数行，每项一行。支持中英文。"></textarea>'+
 '<div id="pasteResult" role="status"></div></details>';
 modal(fromWeb?'从 MatWeb 录入':'自定义材料','<form id="customForm">'+paste+'<div class="formgrid"><label>名称或牌号<input name="name" required maxlength="180" value="'+esc(m.name||query)+'"></label><label>加工或热处理状态<input name="condition" maxlength="900" placeholder="可选" value="'+esc(m.condition)+'"></label><label>摩擦类别<select name="group">'+DB.groups.map(g=>'<option '+(g===(m.group||groupFor(query))?'selected':'')+'>'+g+'</option>').join('')+'</select></label>'+
 ['e','nu','sy'].map((k,i)=>'<label>'+propLabels[i]+'<input inputmode="decimal" name="'+k+'" value="'+esc(m[k])+'" placeholder="'+(i===2?'可选':'必填')+'"></label>').join('')+
 '<label style="grid-column:1/-1">来源或备注<input name="cite" maxlength="900" placeholder="可选，如供应商报告及批次" value="'+esc(m.cite||[m.source,m.url,m.note].filter(Boolean).join(' '))+'"></label></div>'+
 '<details class="egbox" '+(derive?'open':'')+'><summary>由 E 和剪切模量 G 推算泊松比</summary><div class="egrow"><label>剪切模量 G (GPa)<input name="G" inputmode="decimal" placeholder="例如 81"></label>'+btn('derive','推算并填入 ν','',null,'outline')+'</div><p class="fine">ν = E / (2G) − 1。仅适用于同温度、同一状态的各向同性线弹性材料。</p></details>'+
 saveHint()+'<div id="customError" role="status"></div><div class="actions">'+btn('backlib','取消','',null,'outline')+'<button type="submit" class="primary">保存并用于'+(libraryTarget==='s'?'轴':'孔')+'</button></div></form>','custom');
 const f=$('#customForm'),note=$('#customError');
 f.querySelector('[data-act=derive]').onclick=()=>{
  try{const v=fromEG(number(f.elements.e.value),number(f.elements.G.value));f.elements.nu.value=v;f.dataset.pair=[f.elements.e.value,f.elements.G.value,v].join('|');note.textContent='已填入 ν = '+v+'（推算值）。'}
  catch(err){note.textContent=err.message}
 };
 const propBox=$('#pasteProps'),propHint=$('#pasteResult');
 let auto={};
 propBox.oninput=()=>{
  const data=parsePropertyText(propBox.value),keys=['e','nu','sy','g'],labels=['E','ν','屈服','G'],used=[];
  keys.forEach((k,i)=>{
   const el=f.elements[k==='g'?'G':k];
   if(el.value!==''&&el.value!==auto[k])return;
   el.value=auto[k]=data[k]==null?'':String(data[k]);if(el.value)used.push(labels[i]);
  });
  if(data.g!=null&&data.nu==null)f.querySelector('.egbox:not(.pastebox)').open=true;
  propHint.textContent=(used.length?'已填入 '+used.join('、')+'，请核对材料状态和单位。':'')+data.issues.join('');
 };
 f.onsubmit=async e=>{
  e.preventDefault();const a=Object.fromEntries(new FormData(f));
  if(f.dataset.pair&&f.dataset.pair.split('|')[2]===a.nu&&f.dataset.pair!==[a.e,a.G,a.nu].join('|')){note.textContent='E 或 G 已变动，请重新推算或手动填写 ν。';return}
  if(f.dataset.pair===[a.e,a.G,a.nu].join('|'))a.note='ν 由 E 与 G = '+a.G+' GPa 推算';
  delete a.G;a.name=a.name.trim();a.e=number(a.e);a.nu=number(a.nu);a.sy=a.sy.trim()?number(a.sy):null;a.source='自定义';
  if(!a.name||!valid(a.e)||a.e<=0||!valid(a.nu)||a.nu<=-1||a.nu>=.5||a.sy!==null&&(!valid(a.sy)||a.sy<=0)){note.textContent='请核对名称、正的弹性模量、泊松比和屈服强度。';return}
  if(fromWeb&&validURL(m.url))a.url=m.url;
  if(m.aliases)a.aliases=m.aliases;
  const submit=f.querySelector('[type=submit]');submit.disabled=true;
  const ok=await commitCustoms([a,...customs]);
  if(ok){choose(customs[0]);notice(saveMessage)}else{submit.disabled=false;note.textContent=saveMessage}
 };
}
