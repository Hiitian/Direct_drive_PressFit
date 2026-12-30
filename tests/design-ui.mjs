import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
// Exercise the actual event handlers from the single-file release with a minimal
// DOM facade. No browser, external packages or network needed for npm test.
const html=readFileSync('out/轴孔过盈配合计算器.html','utf8');
const code=html.split('<script>')[1].split('</script>')[0];
const elements=new Map();
function element(){
 return {events:{},classList:{toggle(){}},addEventListener(k,f){this.events[k]=f},
  setAttribute(k,v){this[k]=v},focus(){},scrollIntoView(){},showModal(){this.open=true},close(){this.open=false}};
}
const $=s=>{if(!elements.has(s))elements.set(s,element());return elements.get(s)};
const doc=Object.assign(element(),{currentScript:{textContent:code},querySelector:$,querySelectorAll:()=>[]});
const app=new Function('document','window','setTimeout',code+
 ';return {state:()=>x,goal:getGoals,result:()=>lastResult,design:()=>proposals,geometry,detail,solve,packedHTML,templateHTML}')(
 doc,{innerWidth:1100},()=>0);
const click=(act,key='')=>doc.events.click({target:{closest:()=>({dataset:{act,key:String(key)}})}});
const emit=(id,type,dataset,value,field='')=>$(id).events[type]({target:{dataset,value,id:field}});
const set=(k,v)=>emit('#pane','input',{field:k},v);
const goal=(k,v)=>emit('#inverse','input',{goal:k},v);
const band=(side,v)=>emit('#pane','change',{band:side},v);
const unit=(u,i)=>emit('#inverse','change',{designUnit:u},String(i));
const rec=()=>$('#recommend').innerHTML;
assert.match($('#results').innerHTML,/214\.89/);
click('mode','design');
assert.equal($('#forward').hidden,true);
assert.equal($('#inverse').hidden,false);
assert.match(rec(),/\+19 ～ \+20/);
assert.match(rec(),/148\.55/);
assert.match(rec(),/0\.576/);
assert.match(rec(),/tolerancePlot/);
const first=app.goal();
for(const u of [1,2,0]){
 unit('force',u);unit('torque',u);
 assert.deepEqual(app.goal(),first);
 assert.deepEqual(app.design().custom.x.ds,[4,.020,.019]);
}
goal('tMin','0.8');assert(!app.design().custom);
emit('#inverse','change',{},'0.1','gridSize');
assert.deepEqual(app.design().custom.x.ds,[4,.0209,.0206]);
goal('fMax','-1');assert.match(rec(),/核对输入/);assert(!rec().includes('data-act="adopt"'));
goal('fMax','not-a-number');assert(app.design().error);
click('reverseExample');
const before=structuredClone(app.state());
click('adopt','custom');
assert.equal($('#forward').hidden,false);
assert.deepEqual(app.state().ds,[4,.02,.019]);
assert.match($('#results').innerHTML,/148\.55/);
assert.match($('#bottom').innerHTML,/撤销/);
click('undoDesign');assert.deepEqual(app.state(),before);
click('mode','design');
click('group','pairs');
assert(app.design().pairs.length>0);
const pair=app.design().pairs[0];
click('adopt','pairs-0');
assert.deepEqual(app.state().ds,pair.x.ds);
assert.deepEqual(app.state().dh,pair.x.dh);
assert.equal(app.state().bandH,pair.hole);
assert.equal(app.state().bandS,pair.shaft);
assert.deepEqual(app.result(),pair.r);
click('undoDesign');
click('shape',0);click('step',1);
set('D','60');set('ds0','25');set('dh0','25');
band('s','s6');band('h','H7');
assert.deepEqual(app.state().ds,['25',.048,.035]);
assert.deepEqual(app.state().dh,['25',.021,0]);
set('ds0','35');assert.deepEqual(app.state().ds,['35',.059,.043]);
set('ds0','501');assert(!app.result().rows);
set('ds0','25');assert.deepEqual(app.state().ds,['25',.048,.035]);
click('dev',1);set('ds1','51');assert.equal(app.state().bandS,'');
assert.equal(app.state().bandH,'H7');assert.equal(app.state().ds[1],.051);
click('dev',0);assert.equal(app.state().ds[1],.051);
click('rough');assert(!app.result().rows);
set('rzS','2');set('rzH','8');assert.equal(app.result().loss,4);
assert.equal(app.result().rows[1].eff,10);
assert.match($('#bottom').innerHTML,/有效过盈/);
app.detail();
for(const token of ['H7','有效过盈量','轴 Rz 2','孔 Rz 8','粗糙度扣减'])assert($('#popup').innerHTML.includes(token));
click('close');set('kRz','-1');assert(!app.result().rows);
click('rough');assert.equal(app.result().loss,0);
click('mode','design');click('editConditions',1);
assert.match($('#pager').innerHTML,/返回反向配合设计/);
click('mode','design');click('confirm');
assert.equal($('#forward').hidden,false);assert.deepEqual(app.state(),before);
assert.ok(app.templateHTML===html);
assert(app.packedHTML().includes('function designFits('));
console.log('OK bundled controls, band changes, directions, units, loss, reports, apply and undo.');
