const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,z=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[z]));
const fmt=(n,f=2)=>valid(n)?n.toLocaleString('en-US',{maximumFractionDigits:f,minimumFractionDigits:f}):'—';
const paths={
 target:'M12 2a10 10 0 1 0 10 10M12 7a5 5 0 1 0 5 5M12 12l9-9m-1-1v4h-4V2z',
 cube:'M12 2 21 7V17L12 22 3 17V7Z M3 7l9 5 9-5M12 12v10M8 4.5l9 5',
 layers:'m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
 book:'M12 6C9 3.5 6.5 3 2 4v15q5-1.5 10 1 5-2.5 10-1V4q-6-1-10 2ZM12 6v14',
 reset:'M3 4v6h6M3.5 9.5a9 9 0 1 1 1 7',
 tick:'M5 12l4.5 4.5L19 7',
 dry:'M3 3l18 18M7.2 8.3C5.7 10.4 5 12.2 5 14a7 7 0 0 0 11.8 5.1M10 5l2-3c2 3.7 7 8 7 12l-.2 1.2',
 wet:'M12 2C9 6 5 10.5 5 14a7 7 0 0 0 14 0c0-3.5-4-8-7-12ZM8.5 14q.3 2.6 2.7 3.2',
 zoom:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
 axis:'M11 3v12m-8 4 8-4 9 4M9 5l2-2 2 2M3 16v3h3M18 20l2-1-.6-3',
 ruler:'M2 15 15 2l7 7L9 22zM12 5l4 4M9 8l2.5 2.5M6 11l4 4',
 chart:'M3 3v18h18M7 16v-4m5 4V6m5 10V9',
 list:'M8 5h13M8 12h13M8 19h13M3 5h.6M3 12h.6M3 19h.6',
 close:'M5 5l14 14M19 5 5 19',caret:'M6 9l6 6 6-6',search:'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0Zm-2 4.7 6 6',
 alert:'M12 3 1.7 21h20.6ZM12 9v5M12 17h.01',
 globe:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 12h18m-9 9C6 17 6 7 12 3c6 4 6 14 0 18',
 info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.5',
 save:'M3 6V3h15l3 3v15H3zM7 3v6h9V3M7 21v-8h10v8',
 plus:'M4 12h16M12 4v16',
 pencil:'M15 5l4 4M4 16 17 3a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L8 20l-5 1z',
 };
function icon(n,size=19){return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" stroke="currentColor" stroke-width="'+(n==='tick'?3:1.7)+'" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[n]+'"/></svg>'}
function btn(act,label,val,on,style='',other=''){
 return '<button type="button" data-act="'+act+'" data-key="'+esc(val)+'" class="'+style+(on?' active':'')+'" '+(typeof on==='boolean'?'aria-pressed="'+on+'"':'')+' '+other+'>'+label+'</button>';
}
const tips={ds:'轴外径取配合段的圆弧直径。偏差保留正负号，29 μm 对应 0.029 mm。',dh:'填写孔的圆弧直径。轴与孔可分别设置公称尺寸，未标偏差的固定尺寸请填 0。',ws:'从轴的扁平面垂直量到对侧圆弧最远点。上、下偏差都可以为负。',wh:'从孔的扁平面垂直量到对侧内圆弧最远点。两平面应对齐且留有间隙。',D:'填写孔所在轮毂的外径。齿轮可用齿根圆直径近似。',di:'填写空心轴的通孔直径。实心轴请在第一步选择实心圆轴。',L:'只计入压装后的有效重叠长度，扣除倒角、退刀槽和导向段。'};
const titles=['轴型与润滑','尺寸公差','材料参数'];
let step=0,unit=0,torqueUnit=0,view=0,activeDim='ds',devUnit=0,designMode=false,returnDesign=false,x=fresh(),lastResult,toastTimer;
const has=(obj,key)=>Object.hasOwn(obj,key);
// Keep all model values in N and N·m. Convert once, before formatting.
const g0=9.80665;
const forceUnits=[
 {name:'kgf',factor:1/g0,digits:2},
 {name:'N',factor:1,digits:2},
 {name:'kN',factor:1/1000,digits:4}
];
const torqueUnits=[
 {name:'N·m',factor:1,digits:3},
 {name:'kgf·m',factor:1/g0,digits:4},
 {name:'kgf·cm',factor:100/g0,digits:3}
];
function unitPicker(title,action,options,index){
 return '<div class="unitpick" role="group" aria-label="'+title+'"><span>'+title+'</span><div class="seg">'+
  options.map((u,i)=>btn(action,u.name,i,index===i)).join('')+'</div></div>';
}
function resultText(value,option){
 if(!valid(value))return '—';
 const n=value*option.factor;
 if(n!==0 && (Math.abs(n)<10**-option.digits || Math.abs(n)>=1e7))return n.toExponential(3);
 return fmt(n,option.digits);
}
function notice(t){clearTimeout(toastTimer);$('#toast').textContent=t;$('#toast').className='on';toastTimer=setTimeout(()=>$('#toast').className='',2500)}
function hint(k){return btn('tip','?',k,null,'info','aria-label="查看'+k+'说明"')}
function setup(){
 return '<div class="gset"><div class="bar"><h2>选择轴型'+hint('轴型')+'</h2></div><div class="options">'+
 shapeNames.map((label,i)=>btn('shape','<img alt="" src="'+ART[i]+'"/><span>'+label+'</span>'+(x.shape===i?'<span class="check">'+icon('tick',13)+'</span>':''),i,x.shape===i,'opt')).join('')+
 '</div></div><div class="gset"><div class="bar"><h2>润滑状态'+hint('润滑')+'</h2></div><div class="lube">'+['无润滑','有润滑'].map((label,i)=>btn('oil',icon(i?'wet':'dry',21)+label+'<span class="tick"></span>',i,x.oil===i)).join('')+'</div></div>';
}
function input(k,v,name,ph='',extra=''){
 return '<input id="in-'+k+'" data-field="'+k+'" value="'+esc(v)+'" placeholder="'+esc(ph)+'" aria-label="'+esc(name)+'" autocomplete="off" inputmode="decimal" maxlength="20" '+extra+'>';
}
const syms={ds:'dₛ',dh:'dₕ',ws:'Wₛ',wh:'Wₕ',di:'dᵢ',D:'D',L:'L'};
function geometry(){
 const fields=x.shape===2?['ds','dh','ws','wh']:['ds','dh'];
 const names=['公称尺寸','上偏差','下偏差'];
 const hdr='<div class="bar dimbar"><h2>图纸尺寸 <span class="fine">mm</span></h2><div class="flex"><span class="fine">偏差单位</span><div class="seg">'+['mm','μm'].map((u,i)=>btn('dev',u,i,i===devUnit)).join('')+'</div></div></div>';
 return hdr+bandControls()+'<div class="gridform"><div class="editkey">'+icon('pencil',15)+'可编辑</div>'+['公称尺寸','上偏差','下偏差'].map(t=>'<div class="fine">'+t+'</div>').join('')+
 fields.map(k=>'<label for="in-'+k+'0">'+dimensions[k]+'<small>'+syms[k]+'</small></label>'+x[k].map((v,i)=>input(k+i,i&&devUnit&&valid(number(v))?round(number(v)*1000):v,dimensions[k]+names[i],i?'0':'必填')).join('')).join('')+
 '</div><div class="extrafields">'+(x.shape===1?['D','L','di']:['D','L']).map(k=>'<label class="singlefield"><span>'+dimensions[k]+'<small>'+syms[k]+' · mm</small></span>'+input(k,x[k],dimensions[k],'必填')+'</label>').join('')+'</div><div class="hint">'+icon('ruler',17)+'<span id="fieldHint">'+tips[activeDim]+'</span></div>'+roughControls();
}
function valueBox(k,v,label,base){
 return '<div class="valuebox">'+input(k,v,label,base,'aria-describedby="inputHelp"')+
 btn('revert',icon('close',13),k,null,'revert','aria-label="清空'+esc(label)+'并恢复默认值" title="恢复默认" hidden')+
 '<span class="editmark" aria-hidden="true">'+icon('pencil',15)+'</span></div>';
}
function matPane(){
 let fr=friction(x);
 return '<div class="bar dimbar"><h2>材料与摩擦系数</h2>'+btn('library',icon('search',16)+'查找材料','lookup',null,'bare')+'</div>'+
 '<div class="matlegend" id="inputHelp"><strong class="editkey">'+icon('pencil',16)+'数值可编辑</strong><span>点击修改，清空恢复默认。仅影响本次计算。</span></div>'+
 '<div class="mg"><div class="fine">材料与属性</div><strong class="matcol">轴材料</strong><strong class="matcol">孔材料</strong><label>牌号</label>'+
 ['s','h'].map(k=>btn('library','<span>'+esc(x[k].name)+'</span>'+icon('caret',16),k,null,'matname','title="'+esc(x[k].name+' '+x[k].condition)+'" aria-label="选择'+(k==='s'?'轴':'孔')+'材料"')).join('')+
 ['e','nu','sy'].map((k,i)=>'<label>'+['弹性模量 <small>GPa</small>','泊松比 ν','屈服强度 <small>MPa</small>'][i]+'</label>'+['s','h'].map(side=>valueBox(side+k,x[side+'O'][k],(side==='s'?'轴':'孔')+['弹性模量 GPa','泊松比','屈服强度 MPa'][i],x[side][k]??(i===2?'待核实':'请补填'))).join('')).join('')+
 '</div>'+(['s','h'].map(s=>x[s].source==='Excel'?'':'<div class="fine">'+(s==='s'?'轴':'孔')+' · '+esc(x[s].condition)+' · '+esc(x[s].source)+'</div>').join(''))+
 '<details class="mrange" '+(x.sO.upper||x.hO.upper?'open':'')+'><summary>屈服强度上限（可选）</summary><div class="allmu">'+['s','h'].map(k=>'<label class="singlefield"><span>'+(k==='s'?'轴':'孔')+'强度上限 · MPa</span>'+valueBox(k+'upper',x[k+'O'].upper,k==='s'?'轴强度上限':'孔强度上限','不设上限')+'</label>').join('')+'</div></details>'+
 '<div class="pairlabel flex"><h3>摩擦系数</h3><span class="fine">'+fr.pair+(fr.id>=9?' · 试算值':'')+'</span></div>'+
 '<div class="allmu"><label class="singlefield"><span>压入滑动 μ</span>'+valueBox('ms',x.ms,'压入滑动摩擦系数',fr.base)+'</label><label class="singlefield"><span>周向起滑 μ₀'+hint('起滑摩擦')+'</span>'+valueBox('mt',x.mt,'周向起滑摩擦系数',fr.mu)+'</label></div>'+
 '<div class="editstatus"><span id="nEdited" aria-live="polite"></span>'+btn('clearMods',icon('reset',15)+'全部恢复默认','',null,'bare','title="恢复轴、孔材料属性及摩擦系数的默认值"')+'</div>';
}
function render(){
 if(designMode){renderDesign();return}
 $('#editor').className=step===0?'first':'';
 $('#steps').innerHTML=titles.map((t,i)=>btn('step','<b>'+(i<step?icon('tick',15):'0'+(i+1))+'</b>'+t,i,null,i===step?'current':i<step?'done':'',i===step?'aria-current="step"':'')).join('');
 $('#pane').innerHTML=[setup,geometry,matPane][step]();
 $('#pager').innerHTML=(step?btn('step','上一步',step-1,null,'outline'):'')+btn('next',step===2?'查看计算结果':'下一步'+(step===0?'，填写尺寸':'，选择材料'),'',null,'primary');
 if(returnDesign)$('#pager').innerHTML=btn('mode',icon('target',18)+'返回反向配合设计','design',null,'primary');
 draw();refresh();
}
function refresh(){
 const r=lastResult=solve(x);
 const list=Object.entries(r.errors),visible=list.filter(([k])=>step===1?isGeometry(k):step===2?!isGeometry(k):false);
 $('#warnings').textContent=visible[0]?.[1]||'';
 for(const el of $$('[data-field]')){
  let key=el.dataset.field.replace(/[0-2]$/,'');
  const bad=!!r.errors[key];el.classList.toggle('bad',bad);el.setAttribute('aria-invalid',bad);
  el.classList.toggle('manual',step===2&&el.value.trim()!=='');
 }
 if(step===2){
  $('#in-mt').placeholder=valid(r.mu)?r.mu:'待补填';
  let count=0;
  for(const field of $$('.valuebox input')){
   const changed=field.value.trim()!=='',def=field.placeholder,clear=field.nextElementSibling;
   field.classList.toggle('long-default',def.length>=7);
   field.title=changed?'自定义值，清空恢复为 '+def:'点击修改 · '+def;
   clear.hidden=!changed;
   clear.title='清空并恢复默认值 '+def;
   if(changed)count++;
  }
  $('#nEdited').textContent=count?'已自定义 '+count+' 项':'当前使用默认参数';
  const reset=$('[data-act=clearMods]');if(reset){reset.disabled=!count;reset.parentElement.classList.toggle('has-edits',count>0)}
 }
 if(step===1&&x.rough)$('#lossValue').textContent=valid(r.loss)?'直径扣减 '+round(r.loss,5)+' μm':'待填写';
 renderResult(r);
}
function renderResult(r){
 const head='<div class="resultHead"><h2>计算结果</h2>'+
  unitPicker('压入力单位','unit',forceUnits,unit)+unitPicker('扭矩单位','torqueUnit',torqueUnits,torqueUnit)+
  btn('detail',icon('list',18)+'计算明细','',null,'more')+'</div>';
 let cards=['最大滑动压入力','最小滑动压入力','最大失效滑动扭矩','最小失效滑动扭矩'].map((lbl,i)=>{
  const a=r.rows?.[i%2],opt=i<2?forceUnits[unit]:torqueUnits[torqueUnit];
  const sp=resultText(i<2?a?.force:a?.torque,opt);
  return '<div class="metric"><label>'+lbl+'</label><div class="val"><strong style="--chars:'+Math.max(6.7,sp.length)+'">'+sp+'</strong><span>'+opt.name+'</span></div></div>';
 }).join('');
 $('#results').innerHTML=head+'<div class="rgrid" aria-live="polite">'+cards+'</div>';
 if(!r.rows){let [k,v]=Object.entries(r.errors)[0];$('#bottom').innerHTML=btn('step',icon('alert',17)+esc(v)+' · 去修改',isGeometry(k)?1:2,null,'warn','style="margin:0"');return}
 const st=r.rows[0],ss=st.statusS,hs=st.statusH;
 let danger=ss==='超限'||hs==='超限',reached=[ss,hs].includes('达到阈值');
 let txt=danger?'最紧配合下'+(ss===hs?'轴、孔':ss==='超限'?'轴':'孔壁')+'应力超限':reached?'达到屈服阈值':[ss,hs].includes('待补强度')?'待补屈服强度':st.p?'名义应力低于阈值':'无过盈载荷';
 $('#bottom').innerHTML='<span class="flex">'+icon('ruler',17)+'<span>'+r.fit+'　几何过盈 '+r.deltas.slice().reverse().map(a=>round(a,4)).join(' ~ ')+' μm'+(x.rough?'　有效过盈 '+r.rows.slice().reverse().map(a=>round(a.eff,4)).join(' ~ ')+' μm':'')+'</span></span>'+btn('yield',icon(danger||reached?'alert':'info',17)+txt,'',null,danger||reached?'warn':'');
 if(typeof undoFit!=='undefined'&&undoFit)$('#bottom').innerHTML+='<div class="applied">已应用反向设计的尺寸'+btn('undoDesign','撤销尺寸变更')+btn('mode','返回反向设计','design')+'</div>';
}
function go(n){
 step=n;view=n===1?2:0;activeDim='ds';render();
 if(window.innerWidth<781&&step>0)$('#board').scrollIntoView({behavior:'smooth',block:'start'});
}
function update(el){
 let k=el.dataset.field,v=el.value;
 if(step===2&&v.trim()===''){v='';el.value=''}
 if(/[0-2]$/.test(k)){
  let j=Number(k.slice(-1));k=k.slice(0,-1);x[k][j]=devUnit&&j&&valid(number(v))?round(number(v)/1000,12):v;
  if(k==='ds'||k==='dh'){undoFit=null;syncBand(k,j)}
 }else if(/^[sh](e|nu|sy|upper)$/.test(k))x[k[0]+'O'][k.slice(1)]=v;
 else x[k]=v;
 if(step===1) draw();
 refresh();
}
function focusDim(k){
 activeDim=k;
 if(view!==2)view=2;
 if($('#fieldHint'))$('#fieldHint').textContent=tips[k];draw();
}
$('#pane').addEventListener('focusin',e=>{const a=e.target.dataset.field;if(a&&step===1&&dimensions[a.replace(/[0-2]$/,'')])focusDim(a.replace(/[0-2]$/,''))});
$('#pane').addEventListener('input',e=>{if(e.target.dataset.field)update(e.target)});
$('#pane').addEventListener('keydown',e=>{
 if(e.key==='Enter'&&e.target.matches('input')){e.preventDefault();const a=$$('#pane input'),n=a.indexOf(e.target);if(n<a.length-1)a[n+1].focus();else $('#pager .primary').click()}
});
$$('i[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon));
