const popup=$('#popup');
function modal(title,html,kind=''){
 popup.className=kind;
 popup.innerHTML='<div class="modalhead"><h2 id="modtitle">'+esc(title)+'</h2>'+btn('close',icon('close',22),'',null,'square','aria-label="关闭"')+'</div><div class="modalbody">'+html+'</div>';
 popup.setAttribute('aria-labelledby','modtitle');
 if(!popup.open)popup.showModal();popup.scrollTop=0;
}
function closeModal(){popup.close()}
popup.addEventListener('close',()=>{if(!popup.open){popup.innerHTML='';popup.className='';++reqN}});
popup.addEventListener('click',e=>{
 if(e.target!==popup)return;
 const b=popup.getBoundingClientRect();
 if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom) closeModal();
});
const infoText={
 粗糙度:'轴、孔均填配合面的 Rz，单位 μm。直径过盈损失 G = k × (Rzₛ + Rzₕ)。k 默认 0.4，可按工艺数据修改。仅有 Ra 时先关闭修正。D 形轴仅修正圆弧接触部分。',
 轴型:'实心圆轴按整圆接触计算。空心圆轴另填通孔内径。D 形轴只适用于单面削平、轴孔扁位对齐且留隙的情况。',
 润滑:'选择压装当时的表面状态。润滑会改变压入滑动摩擦系数。若有实测值，可在材料参数中直接填写。',
 起滑摩擦:'周向起滑摩擦系数用于扭矩计算，默认跟随压入滑动摩擦系数。已有扭转试验数据时可单独覆盖。',
};
function guide(){
 modal('计算说明','<h3>三步完成一次估算</h3><p>先选轴型和润滑状态，再按图纸填写公称尺寸和有符号的偏差，最后分别选择轴材和孔材。默认尺寸和材料取自 P06 算例，所有结果随输入更新。</p>'+
 '<h3>尺寸如何测量</h3><p>'+tips.ws+' 孔扁位跨距的测量方向相同。'+tips.D+tips.L+'</p>'+
 '<h3>极限配合</h3><p>最紧配合取最大轴径与最小孔径，最松配合取最小轴径与最大孔径。无过盈时，过盈产生的滑动力和摩擦扭矩都为零。两种工况使用相同的有效长度和工艺参数。</p>'+
 '<h3>公差带与表面粗糙度</h3><p>常用公差带按 ISO 286 查取，支持 1–500 mm。选定后随公称直径重查偏差，手动改偏差即解除关联。'+infoText.粗糙度+' 修正参考 DIN 7190-1:2017 的圆柱配合压平量。D 形轴为近似处理。有效过盈 = max(0，几何过盈 − G)。</p>'+
 '<h3>反向配合设计</h3><p>输入最低起滑扭矩或压入力范围，留空表示不限制该项。先保留孔尺寸，按最松工况求轴下限，按最紧工况求轴上限，向内取整后复算。D 形轴逐次重算有效圆弧和扁位留隙。启用屈服约束时，两侧名义应力均不得超过相应参考强度除以安全系数 n。</p>'+
 '<p>标准方案可保留原孔、只更改轴，也可在公称直径相同时重新选择轴孔组合。仅筛选内置常用组合。应用前不会改动图纸。示例目标用于演示，可自行修改。</p>'+
 '<h3>弹性模型</h3><p>接触压力 p = Δd / [d (Cₛ + Cₕ)]。这里 d 取各工况孔径，Δd 取修正后的有效直径过盈量，两者均为 mm。轴、孔的柔度采用厚壁圆筒平面应力解，弹性模量按 MPa 计算。</p>'+
 '<p>Cₛ = [(d² + dᵢ²) / (d² − dᵢ²) − νₛ] / Eₛ<br>Cₕ = [(D² + d²) / (D² − d²) + νₕ] / Eₕ</p>'+
 '<h3>滑动压入力与失效滑动扭矩</h3><p>F = μpπdLη，单位 N。T₀ = μ₀p(d/2)²βL / 1000，单位 N·m。圆轴取 η = 1 和 β = 2π。D 形轴按轴的剩余圆弧比例 η 计算压入力，传扭角 β 取对齐后轴孔圆弧的重叠角。</p>'+
 '<p>1 kgf = 9.80665 N，1 kgf·m = 9.80665 N·m = 100 kgf·cm。切换单位只改变显示值。</p>'+
 '<p>'+infoText.起滑摩擦+' 失效滑动扭矩指纯扭矩下首次相对滑动的估算值。D 形轴扁位抵住后的承载能力另计。</p>'+
 '<h3>如何看预警</h3><p>计算明细用名义等效应力与材料参考强度进行比较。红色代表超过阈值，橙色代表达到阈值。计算沿用线弹性模型，未模拟局部塑性、刮削、裂纹和轴肩触底。</p>'+
 '<h3>数据来源</h3><p>基础材料、摩擦系数矩阵和公式取自《轴孔压入力估算与屈服初筛_引用修复版》。企业材料同时收录《有限元分析用的材料属性表》中的可用参数。部分本地记录取自 '+liveLink('https://spacemushroom.com/','Space Mushroom (spacemushroom.com)')+'，按 '+liveLink('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')+' 筛选、换算、翻译并整理。展开材料名称下的说明，可核对各组数据及补充来源。</p>'+
 '<h3>材料检索与保存</h3><p>本地材料包括自定义材料。默认合并显示，点分类可单独查看，再点一次恢复全部。在线数据库提供 MatWeb 资料页链接与全站检索，可将查到的参数粘贴到自定义表单。保存后，使用含自定义材料的 HTML 即可离线复用。</p>','guide')
}
function unitRows(title,key,options,index){
 const make=o=>[title,key,o.name,Math.max(o.digits,key==='torque'?4:2),o.factor];
 return [make(options[index]),...options.filter((o,i)=>i!==index).map(make)];
}
function mainRows(){
 const [first,...forces]=unitRows('滑动压入力','force',forceUnits,unit);
 const [second,...torques]=unitRows('失效滑动扭矩','torque',torqueUnits,torqueUnit);
 return [first,second,...forces,...torques];
}
const contactRows=[['轴外径','shaft','mm',5],['孔径','d','mm',5],['几何过盈量','del','μm',4],['粗糙度扣减','loss','μm',4],['有效过盈量','eff','μm',4],['接触圆弧比例','eta','%',3,100],['共同传扭圆心角','beta','°',3,180/Math.PI],['接触压力','p','MPa',3],['轴径向收缩','us','μm',3],['孔径向扩张','uh','μm',3],['孔壁环向应力','hoop','MPa',2],['单位长度法向力','q','N/mm',2]];
function energyRows(){
 const o=forceUnits[unit];
 return [['新增储能等效力','extra',o.name,Math.max(4,o.digits),o.factor],...unitRows('含储能压入力','total',forceUnits,unit)];
}
function flatRows(){
 const o=torqueUnits[torqueUnit];
 return [['扁位间隙','g','μm',3],['单侧空程角','play','°',3],['扁位承压参考扭矩','bearing',o.name,Math.max(o.digits,4),o.factor]];
}
function exportRows(){
 return [...mainRows(),...contactRows,...energyRows(),...(x.shape===2?flatRows():[])];
}
function rowsOf(arr){return arr.map(([name,key,unit,dec,factor])=>[name+' ('+unit+')',...lastResult.rows.map(z=>valid(z[key])?resultText(z[key],{factor:factor??1,digits:dec}):'—')])}
function table(head,body,styles=[]){
 return '<div class="tablebox"><table><thead><tr>'+head.map(t=>'<th>'+esc(t)+'</th>').join('')+'</tr></thead><tbody>'+body.map((row,i)=>'<tr class="'+(styles[i]||'')+'">'+row.map(t=>'<td>'+esc(t)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function detail(first=false){
 const r=lastResult;
 if(!r.rows){
  const k=Object.keys(r.errors)[0];modal('请核对输入','<p>'+esc(Object.values(r.errors).join('。'))+'</p><div class="actions">'+btn('step','返回修改',isGeometry(k)?1:2,null,'primary')+'</div>');return;
 }
 let checks=[],styles=[];
 r.rows.forEach((z,i)=>['S','H'].forEach(k=>{
 const flag=z['status'+k],t=r.mats[k.toLowerCase()].sy,upper=r.mats[k.toLowerCase()].upper;
 checks.push([(i?'最松':'最紧')+' · '+(k==='H'?'孔壁':x.shape===1?'轴内壁':'轴表面'),fmt(z['stress'+k]),fmt(t)+(upper?' ~ '+fmt(upper):''),upper&&flag==='超限'?(z['stress'+k]>=upper?'达到或超过上限':'强度区间内'):flag]);
 styles.push(flag==='超限'?'high':flag==='达到阈值'?'equal':'');
 }));
 const header=['计算项目','最紧配合','最松配合'];
 const results='<h3>极限配合结果</h3>'+table(header,rowsOf(mainRows()),['emph','emph'])+'<p>起滑按纯扭矩下首次相对滑动计算。'+(x.shape===2?'D 形轴只计入共同圆弧的摩擦传扭。':'')+'</p>';
 const ys='<h3>屈服初筛</h3>'+table(['工况','等效应力 (MPa)','阈值 (MPa)','判断'],checks,styles)+'<p>应力超限时需复核材料状态及塑性变形，结果仍按线弹性计算。</p>';
 let body='<p>'+shapeNames[x.shape]+'　'+r.fit+'　'+(x.oil?'有润滑':'无润滑')+'　μ = '+round(r.mu,6)+'　μ₀ = '+round(r.mt,6)+(x.mt===''?'（随 μ）':'')+'</p>'+(first?ys+results:results+ys);
 const crit=['s','h'].map(k=>{const a=r.mats[k],lower=r.rows[0]['critical'+k.toUpperCase()];return [lower,lower&&a.upper?r.loss+(lower-r.loss)*a.upper/a.sy:null]});
 const summary=[...crit,[0,1].map(j=>crit[0][j]&&crit[1][j]?Math.min(crit[0][j],crit[1][j]):null)].map((pair,k)=>[['轴','孔壁','先达到阈值'][k],...pair.map(n=>fmt(n,3))]);
 body+='<h3>几何与接触</h3><p>'+roughDescription(x)+'</p>'+table(header,rowsOf(contactRows))+
 '<h3>名义屈服临界几何过盈量</h3>'+table(['按最紧配合几何','参考值 (μm)','强度上限 (μm)'],summary)+
 '<h3>新增弹性储能</h3>'+table(header,rowsOf(energyRows()))+'<p>假定压入每前进 1 mm，有效接触长度也增加 1 mm。</p>';
 if(x.shape===2)body+='<h3>D 形扁位</h3>'+table(header,rowsOf(flatRows()))+'<p>全公差组合最小平面间隙为 '+fmt(r.gmin,3)+' μm。扁位承压参考扭矩仅供对照，不与起滑扭矩相加。</p>';
 body+='<h3>本次输入</h3>'+table(['尺寸 (mm)','公称','上偏差','下偏差'],(x.shape===2?['ds','dh','ws','wh']:['ds','dh']).map(k=>[dimensionTitle(k),...x[k]]))+
 '<p>轮毂外径 '+number(x.D)+' mm　有效配合长度 '+number(x.L)+' mm'+(x.shape===1?'　轴内径 '+number(x.di)+' mm':'')+'</p><h3>材料与工艺</h3>'+
 table(['部件','材料','E (GPa)','ν','屈服 (MPa)'],['s','h'].map(k=>[k==='s'?'轴':'孔',x[k].name,r.mats[k].e,r.mats[k].nu,r.mats[k].sy??'待补']))+
 ['s','h'].map(k=>'<p>'+(k==='s'?'轴':'孔')+'　'+liveLink(x[k].url,x[k].source)+'　'+esc(x[k].condition)+' '+esc(x[k].note)+(x[k].aux?'　'+liveLink(x[k].aux,x[k].auxLabel):'')+(Object.values(x[k+'O']).some(o=>o!=='')?'（有手动覆盖）':'')+'</p>').join('')+
 '<p>滑动摩擦配对为 '+r.pair+'，'+(x.ms!==''?'使用手动值。':r.id>=9?'采用试算默认值。':'按原表默认值计算。')+'</p>'+
 '<div class="actions">'+btn('csv','导出 CSV','',null,'outline')+btn('print','打印报告','',null,'primary')+'</div>';
 modal('计算明细',body,'detail');
}
function dimensionTitle(k){return dimensions[k]+(k==='ds'&&x.bandS?' '+x.bandS:k==='dh'&&x.bandH?' '+x.bandH:'')}
function roughDescription(y){
 return y.rough?'轴 Rz '+number(y.rzS)+' μm　孔 Rz '+number(y.rzH)+' μm　压平系数 '+number(y.kRz):'未启用表面粗糙度修正';
}
function csv(){
 const r=lastResult,entries=(x.shape===2?['ds','dh','ws','wh']:['ds','dh']).map(k=>[dimensionTitle(k),...x[k].map(number)]);
 const data=[['轴型',shapeNames[x.shape],x.oil?'有润滑':'无润滑'],['图纸 (mm)','公称','上偏差','下偏差'],...entries,['表面粗糙度',roughDescription(x)],['轮毂外径 (mm)',number(x.D)],['有效长度 (mm)',number(x.L)],['内径 (mm)',x.shape===1?number(x.di):0],['材料','牌号','E (GPa)','ν','屈服 (MPa)','强度上限 (MPa)','来源','状态','链接','参数说明','参考来源'],...['s','h'].map(k=>[k==='s'?'轴':'孔',x[k].name,r.mats[k].e,r.mats[k].nu,r.mats[k].sy,r.mats[k].upper,x[k].source,x[k].condition,x[k].url,x[k].note,x[k].aux]),['μ',r.mu],['μ₀',r.mt],['项目','最紧配合','最松配合'],...exportRows().concat([['轴应力','stressS','MPa'],['孔壁应力','stressH','MPa'],['轴判定','statusS',''],['孔判定','statusH','']]).map(([t,k,u,f,m])=>[t+(u?' ('+u+')':''),...r.rows.map(v=>valid(v[k])?round(v[k]*(m??1),7):v[k])])];
 const quote=n=>{let str=String(n??'');if(typeof n==='string'&&/^\s*[=@+\-]/.test(str))str="'"+str;return '"'+str.replaceAll('"','""')+'"'};
 const blob=new Blob(['\ufeff'+data.map(line=>line.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8;'}),link=document.createElement('a');
 link.href=URL.createObjectURL(blob);link.download='PressFit_配合计算.csv';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),5000);
}
