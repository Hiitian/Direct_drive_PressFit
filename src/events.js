document.addEventListener('click',e=>{
 const target=e.target.closest('[data-act]');if(!target)return;
 const a=target.dataset.act,k=target.dataset.key,i=Number(k);
 switch(a){
 case 'mode':setDirection(k==='design');break;
 case 'editConditions':returnDesign=true;setDirection(false,i);break;
 case 'rough':x.rough=!x.rough;render();if(x.rough)$('#in-rzS').focus({preventScroll:true});break;
 case 'reverseCheck':goals.check=!goals.check;goals.example=false;renderDesign();break;
 case 'reverseExample':goals=exampleGoals();renderDesign();break;
 case 'group':fitGroup=k;updateDesign();break;
 case 'adopt':adoptDesign(k);break;
 case 'undoDesign':undoDesign();break;
 case 'step':if(popup.open)closeModal();if(designMode){returnDesign=true;setDirection(false,i)}else go(i);break;
 case 'shape':x.shape=i;activeDim='ds';render();break;
 case 'oil':if(x.oil!==i){x.ms=x.mt='';x.oil=i;render()}break;
 case 'next':{
  if(step===1&&$('#warnings').textContent){$('#pane .bad')?.focus();return}
  if(step<2)go(step+1);else if(!lastResult.rows)detail();else{$('#results').scrollIntoView({behavior:'smooth',block:'center'});detail()}
 }break;
 case 'dev':devUnit=i;render();break;
 case 'unit':case 'torqueUnit':
  if(a==='unit')unit=i;else torqueUnit=i;
  renderResult(lastResult);
  $('#results [data-act="'+a+'"][data-key="'+i+'"]')?.focus({preventScroll:true});break;
 case 'view':view=i;draw();break;
 case 'zoom':modal('配合示意图','<div class="viewport">'+diagram()+'</div>','zoom');break;
 case 'focus':if(popup.open)closeModal();if(step!==1)go(1);focusDim(k);document.getElementById('in-'+k+(Array.isArray(x[k])?'0':'')).focus();break;
 case 'tip':modal(k, '<p>'+infoText[k]+'</p>','reset');break;
 case 'guide':guide();break;
 case 'reset':modal('重置计算','<p>恢复 P06 算例的尺寸、材料和润滑状态，保留已保存的自定义材料。</p><div class="actions">'+btn('close','取消','',null,'outline')+btn('confirm','确认重置','',null,'primary')+'</div>','reset');break;
 case 'confirm':closeModal();x=fresh();goals=exampleGoals();undoFit=null;unit=torqueUnit=devUnit=0;returnDesign=false;setDirection(false,0);break;
 case 'revert':{
  const field=document.getElementById('in-'+k);if(field){field.value='';update(field);field.focus()}
 }break;
 case 'clearMods':x.hO={e:'',nu:'',sy:'',upper:''};x.sO={e:'',nu:'',sy:'',upper:''};x.ms=x.mt='';render();break;
 case 'library':libDialog(k);break;
 case 'target':libraryTarget=k;$$('[data-act=target]').forEach(b=>{b.classList.toggle('active',b===target);b.setAttribute('aria-pressed',b===target)});libResults();break;
 case 'filter':searchMode=searchMode===k?'all':k;limit=48;libResults(true);break;
 case 'all':searchMode='all';limit=48;libResults(true);break;
 case 'importLib':importDialog();break;
 case 'writeHere':bindHTML(target);break;
 case 'matweb':customMat(i<0?{name:query,url:mwURL(query),source:'MatWeb',online:true}:linkRows[i]);break;
 case 'backlib':libDialog(libraryTarget,true);break;
 case 'copyMat':customMat(shown[i]);break;
 case 'calcNu':customMat({},true);break;
 case 'template':materialExport(true);break;
 case 'exportLib':materialExport();break;
 case 'portable':downloadHTML();break;
 case 'import':$('#matFile').click();break;
 case 'apply':choose(shown[i]);break;
 case 'more':limit+=100;libResults();break;
 case 'custom':customMat();break;
 case 'removeMat':{
  const item=shown[i];if(!customs.includes(item))break;
  modal('移除自定义材料','<p>确认移除「'+esc(item.name)+'」？已选用的参数会保留在当前算例中。</p>'+saveHint()+'<div class="actions">'+btn('backlib','取消','',null,'outline')+'<button id="confirmRemove" class="primary">确认移除</button></div>','reset');
  $('#confirmRemove').onclick=async e=>{e.currentTarget.disabled=true;await commitCustoms(customs.filter(m=>m!==item));libDialog(libraryTarget,true);$('#matches').insertAdjacentHTML('afterbegin','<div class="savedmsg">'+esc(saveMessage)+'</div>')};
 }break;
 case 'detail':detail();break;
 case 'yield':detail(true);break;
 case 'print':window.print();break;
 case 'csv':csv();break;
 case 'close':closeModal();break;
 }
});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList.contains('dimsSpot')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
const templateHTML=PF_HEADER+'<scr'+'ipt>'+document.currentScript.textContent+'</scr'+'ipt>'+PF_FOOTER;
render();
