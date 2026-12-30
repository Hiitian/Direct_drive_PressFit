// Tolerance controls keep the numerical deviations editable in both units.
const signed=(v,d=5)=>valid(v)?(round(v,d)>0?'+':'')+round(v,d):'—';
function bandOptions(side){
 const d=number(x['d'+side][0]),key=x['band'+side.toUpperCase()],list=Fits286.codes(side,d);
 const option=(v,label)=>'<option value="'+esc(v)+'"'+(key===v?' selected':'')+'>'+esc(label)+'</option>';
 return option('',list.length?'自定义':'手填偏差')+
  (key&&!list.includes(key)?option(key,key+' · 超范围'):'')+
  list.map(v=>{const b=Fits286.get(side,v,d);return option(v,v+'   ('+signed(b.hi)+' / '+signed(b.lo)+')')}).join('');
}
function bandControls(){
 return '<div class="bands">'+['s','h'].map((s,i)=>'<label><span>'+(i?'孔':'轴')+'公差带</span><select data-band="'+s+'" id="band-'+s+'" title="上偏差 / 下偏差，单位 μm">'+bandOptions(s)+'</select></label>').join('')+
  '</div><div class="bandnote">ISO 286 · 1–500 mm　选项内为上 / 下偏差（μm），手改即自定义。</div>';
}
function syncBand(k,j){
 const s=k[1],key='band'+s.toUpperCase(),sel=$('#band-'+s);
 if(j){x[key]='';sel.value='';return}
 if(x[key]){
  const next=withBand(x,s,x[key]);
  x[k]=next?next[k]:[x[k][0],'',''];
  for(const i of [1,2]){
   const v=x[k][i];$('#in-'+k+i).value=v!==''&&devUnit?round(v*1000):v;
  }
 }
 sel.innerHTML=bandOptions(s);
}
function roughControls(){
 const field=(k,label,ph)=>'<label><span>'+label+'</span>'+input(k,x[k],label,ph)+'</label>';
 return '<div class="rough"><div class="bar"><h3>表面粗糙度修正 '+hint('粗糙度')+'</h3>'+
 btn('rough','<i></i>'+(x.rough?'已开启':'未开启'),'',x.rough,'toggle','aria-label="启用表面粗糙度修正"')+'</div>'+
 (x.rough?'<div class="rzgrid">'+field('rzS','轴 Rz · μm','必填')+field('rzH','孔 Rz · μm','必填')+field('kRz','压平系数 k','0.4')+
 '</div><div class="loss"><span>请填写 Rz，勿直接填 Ra</span><b id="lossValue"></b></div>':'')+'</div>';
}
$('#pane').addEventListener('change',e=>{
 const side=e.target.dataset.band;
 if(!side)return;
 undoFit=null;
 const code=e.target.value;
 if(!code)x['band'+side.toUpperCase()]='';
 else x=withBand(x,side,code)??x;
 activeDim='d'+side;view=2;render();$('#band-'+side).focus({preventScroll:true});
});
// Keep each typed target in the unit in which it was entered. This prevents
// display rounding from changing the design after repeated unit switches.
function exampleGoals(){
 return {tMin:{v:'0.5',factor:1},fMax:{v:'200',factor:1/g0},fMin:{v:'',factor:1/g0},n:'1',check:true,grid:1,example:true};
}
let goals=exampleGoals(),fitGroup='auto',proposals=null,undoFit=null;
function setDirection(next,toStep){
 designMode=next;
 if(next||toStep==null)returnDesign=false;
 $('#forward').hidden=next;$('#inverse').hidden=!next;
 $('#designTab').setAttribute('aria-pressed',next);$('#forwardTab').setAttribute('aria-pressed',!next);
 $('#modehint').textContent=next?'由载荷目标反求公差，按两个极限工况复算':'由图纸尺寸计算压入力与起滑扭矩';
 if(next){fitGroup='auto';renderDesign()}
 else if(toStep!=null)go(toStep);
 else render();
}
function goalValue(key){
 const g=goals[key];
 if(g.v.trim()==='')return key==='fMax'?Infinity:0;
 const base=number(g.v)/g.factor;
 return valid(base)?base:NaN;
}
function getGoals(){
 return {tMin:goalValue('tMin'),fMin:goalValue('fMin'),fMax:goalValue('fMax'),n:number(goals.n),grid:goals.grid,check:goals.check};
}
function goalText(k,factor){
 const a=goals[k],v=goalValue(k);
 return a.factor===factor||a.v.trim()===''||!valid(v)?a.v:Number((v*factor).toPrecision(12));
}
function designTarget(k,label,ph){
 const t=k==='tMin',opts=t?torqueUnits:forceUnits,idx=t?torqueUnit:unit;
 return '<div class="targetField"><label for="goal-'+k+'">'+label+'</label><span><input inputmode="decimal" maxlength="20" data-goal="'+k+'" id="goal-'+k+'" value="'+esc(goalText(k,opts[idx].factor))+'" placeholder="'+ph+'" aria-label="'+label+'">'+
 '<select data-design-unit="'+(t?'torque':'force')+'" aria-label="'+label+'单位">'+opts.map((o,i)=>'<option value="'+i+'"'+(i===idx?' selected':'')+'>'+o.name+'</option>').join('')+'</select></span></div>';
}
function conditions(){
 const f=friction(x),show=v=>valid(number(v))?number(v):'—';
 const link=(label,value,n)=>btn('editConditions','<span>'+label+'</span><b>'+esc(value)+'</b>'+icon('pencil',15),n,null,'condition');
 return '<div class="conditions"><h3>当前设计条件</h3>'+
 link('轴型与润滑',shapeNames[x.shape]+' · '+(x.oil?'有润滑':'无润滑'),0)+
 link('尺寸 / mm','轴 ⌀'+show(x.ds[0])+'　孔 ⌀'+show(x.dh[0])+' '+x.bandH+'\nD '+show(x.D)+'　L '+show(x.L)+(x.shape===1?'　dᵢ '+show(x.di):''),1)+
 link('粗糙度',x.rough?'轴 Rz '+show(x.rzS)+' · 孔 Rz '+show(x.rzH)+' μm':'不修正',1)+
 link('轴 / 孔材料',x.s.name+' / '+x.h.name,2)+link('摩擦系数','μ '+show(f.mu)+'　μ₀ '+show(f.mt),2)+'</div>';
}
function renderDesign(){
 $('#inverse').innerHTML='<section class="goalcard"><div class="bar"><h2>设计目标</h2><span id="exampleTag"></span></div>'+
 designTarget('tMin','最低起滑扭矩','不限')+designTarget('fMax','最大滑动压入力','不限')+designTarget('fMin','最小滑动压入力','不限')+
 '<div class="safety">'+btn('reverseCheck','<i></i>屈服约束','',goals.check,'toggle')+
 (goals.check?'<label>安全系数 n<input data-goal="n" inputmode="decimal" maxlength="12" id="goal-n" value="'+esc(goals.n)+'"></label>':'<span class="warn">仅按载荷筛选</span>')+'</div>'+
 '<label class="rounding">自定义轴偏差取整<select id="gridSize">'+[1,0.1,0.01].map(g=>'<option value="'+g+'"'+(goals.grid===g?' selected':'')+'>'+g+' μm</option>').join('')+'</select></label>'+
 conditions()+'</section><div id="recommend"></div>';
 updateDesign();
}
function rangeText(values,d=3){return values.map(v=>valid(v)?round(v,d):'—').join(' ～ ')}
function deviationText(row){return [row[2],row[1]].map(v=>signed(number(v)*1000,5)).join(' ～ ')}
function factorOf(r){
 const a=r.mats;
 if(!a.s.sy||!a.h.sy)return '—';
 const n=Math.min(...r.rows.map(z=>Math.min(a.s.sy/z.stressS,a.h.sy/z.stressH)));
 return valid(n)?fmt(Math.floor(n*1000)/1000,3):'—';
}
function designResult(c){
 const {r}=c,f=forceUnits[unit],t=torqueUnits[torqueUnit],loose=r.rows[1],tight=r.rows[0];
 const cell=(text,value,u)=>'<div><span>'+text+'</span><b>'+value+'</b> <small>'+u+'</small></div>';
 return '<div class="testvalues">'+cell('最小压入力',resultText(loose.force,f),f.name)+cell('最大压入力',resultText(tight.force,f),f.name)+
  cell('最低起滑扭矩',resultText(loose.torque,t),t.name)+cell('最低屈服安全系数',factorOf(r),'')+'</div>';
}
// Directly compare drawing deviations with the inward-rounded interval.
function tolerancePlot(o){
 const a=x.ds.slice(1).reverse().map(v=>round(number(v)*1000,6));
 const b=o.custom.x.ds.slice(1).reverse().map(v=>round(number(v)*1000,6));
 if(!a.every(valid)||a[0]>a[1])return '';
 const from=Math.min(a[0],b[0]),span=Math.max(a[1],b[1])-from;
 if(!(span>0&&valid(span)))return '';
 function bar(v,style){
  const l=(v[0]-from)/span*100,w=(v[1]-v[0])/span*100;
  return '<div class="track"><i class="'+style+'" style="left:'+l+'%;width:'+w+'%"></i></div>';
 }
 const old=deviationText(x.ds)+' μm';
 return '<div class="tolerancePlot" role="img" aria-label="原轴偏差 '+old+'，建议 '+deviationText(o.custom.x.ds)+' μm">'+
  '<span>原轴偏差</span>'+bar(a,'before')+'<b>'+old+'</b>'+
  '<span>建议偏差</span>'+bar(b,'after')+'<b>'+deviationText(o.custom.x.ds)+' μm</b></div>';
}
function windowPanel(o){
 const c=o.custom,loss=c?.r.loss??surfaceLoss(x,{});
 const dims='<div class="invhead"><h2>固定孔，反求轴偏差</h2><span>孔 '+esc(x.bandH)+'　'+deviationText(x.dh)+' μm</span></div>';
 const label='<div class="bounds">'+(valid(o.min)?'<div>所需最小几何过盈 <b>'+fmt(o.min,3)+' μm</b></div><div>允许最大几何过盈 <b>'+fmt(o.max,3)+' μm</b></div>':'')+'</div>';
 const info=(o.binding?'<span>上限由'+o.binding+'决定</span>':'')+(x.rough?'<span>粗糙度已计入，直径扣减 '+round(loss,5)+' μm</span>':'');
 const head='<section class="window">'+dims;
 if(!c)return head+'<h3>当前孔公差下无可用轴偏差</h3><p>'+esc(o.issue)+'</p>'+label+'<div class="invfoot">'+info+'</div></section>';
 const row=c.x.ds;
 return head+'<div class="proposal"><div><strong>'+deviationText(row)+'</strong> <small>μm</small></div>'+btn('adopt','应用到正向计算','custom',null,'primary')+'</div>'+
 '<div class="actual">轴极限尺寸　'+rangeText(c.r.dims.ds.slice().reverse(),8)+' mm　·　公差宽度 '+c.width+' μm</div>'+tolerancePlot(o)+label+
 '<div class="invfoot">'+info+'<span>有效过盈 '+rangeText(c.r.rows.map(z=>z.eff).reverse(),5)+' μm</span></div>'+
 '<div class="checkhead">'+icon('tick',16)+'方案回算'+(goals.check?'':' · 未约束屈服')+'</div>'+designResult(c)+'</section>';
}
function fitList(o){
 const group=fitGroup==='auto'?(o.fixed.length?'fixed':'pairs'):fitGroup;
 const list=o[group],fixed=group==='fixed',f=forceUnits[unit],t=torqueUnits[torqueUnit];
 const option=(v,t)=>btn('group',t+' '+o[v].length,v,group===v);
 let empty=number(x.ds[0])!==number(x.dh[0])&&!fixed?'组合筛选需要轴孔公称直径相同。':!Fits286.codes('s',number(x.ds[0])).length?'常用公差带支持 1–500 mm。':fixed?'保留当前孔时，没有单个内置轴公差带满足目标。':'已核对 '+o.tested+' 组常用配合，没有同时满足目标的组合。';
 const items=list.map((c,i)=>{
  const tag=(c.hole||'原孔')+' / '+c.shaft;
  const [a,b]=c.r.rows;
  return '<div class="fitrow"><div><strong>'+esc(tag)+'</strong><span>孔 '+deviationText(c.x.dh)+' μm</span><span>轴 '+deviationText(c.x.ds)+' μm</span></div>'+
  '<div><span>压入力 · '+f.name+'</span><b>'+resultText(b.force,f)+' ～ '+resultText(a.force,f)+'</b></div>'+
  '<div><span>最低扭矩 · '+t.name+'</span><b>'+resultText(b.torque,t)+'</b><span>安全系数 '+factorOf(c.r)+'</span></div>'+
  btn('adopt','应用',group+'-'+i,null,'outline','aria-label="应用 '+esc(tag)+'"')+'</div>';
 });
 return '<section class="matches"><div class="bar"><h2>标准公差带</h2><div class="seg">'+option('fixed','保留原孔')+option('pairs','轴孔一起选')+'</div></div>'+
 '<p class="fine">'+(fixed?'仅替换轴公差带。':'应用后将同时替换轴、孔偏差。')+(list.length?'按轴孔公差总宽度从大到小排列。':'')+'</p>'+
 (items.length?items.slice(0,4).join('')+(items.length>4?'<details><summary>查看其余 '+(items.length-4)+' 个方案</summary>'+items.slice(4).join('')+'</details>':''):'<div class="nomatch">'+empty+'</div>')+'</section>';
}
function updateDesign(){
 const o=proposals=designFits(x,getGoals());
 $('#exampleTag').innerHTML=goals.example?'示例目标':btn('reverseExample','恢复示例目标','',null,'bare');
 for(const el of $$('[data-goal]')){
  const bad=el.dataset.goal===o.field;
  el.classList.toggle('bad',bad);el.setAttribute('aria-invalid',bad);
 }
 if(o.error){
  const isTarget=['n','fMax','fMin','tMin','grid'].includes(o.field);
  $('#recommend').innerHTML='<section class="matches"><h2>请核对输入</h2><p class="warn" role="status">'+esc(o.error)+'</p>'+
   (isTarget?'':btn('editConditions','修改'+(isGeometry(o.field)?'尺寸':'材料与摩擦系数'),isGeometry(o.field)?1:2,null,'outline'))+'</section>';
  return;
 }
 $('#recommend').innerHTML=windowPanel(o)+fitList(o);
}
function adoptDesign(key){
 const [name,id]=key.split('-'),p=name==='custom'?proposals.custom:proposals[name]?.[Number(id)];
 if(!p)return;
 undoFit={ds:x.ds.slice(),dh:x.dh.slice(),bandH:x.bandH,bandS:x.bandS};
 x={...p.x,ds:p.x.ds.slice(),dh:p.x.dh.slice()};
 devUnit=1;returnDesign=false;setDirection(false,1);
 $('#results').scrollIntoView({behavior:'smooth',block:'center'});
}
function undoDesign(){
 if(!undoFit)return;
 x={...x,...undoFit};undoFit=null;go(1);notice('已恢复应用前的轴孔尺寸');
}
$('#inverse').addEventListener('input',e=>{
 const k=e.target.dataset.goal;
 if(!k)return;
 goals.example=false;
 if(k==='n')goals.n=e.target.value;
 else goals[k]={v:e.target.value,factor:(k==='tMin'?torqueUnits[torqueUnit]:forceUnits[unit]).factor};
 updateDesign();
});
$('#inverse').addEventListener('change',e=>{
 const which=e.target.dataset.designUnit;
 if(which){
  if(which==='force')unit=Number(e.target.value);else torqueUnit=Number(e.target.value);
  renderDesign();
 }else if(e.target.id==='gridSize'){goals.grid=number(e.target.value);goals.example=false;updateDesign()}
});
