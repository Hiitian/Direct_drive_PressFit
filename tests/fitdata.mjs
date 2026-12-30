import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source=readFileSync(new URL('../src/fits.js',import.meta.url),'utf8');
const {codes,get,pairs}=new Function(source+';return Fits286')();

// Drawing limits (µm), checked separately against ISO 286-2 and the MISUMI tables
// linked in fits.js. Exercise both the main size steps and finer interference steps.
const references=[
 [1,'H7',0,10], [3,'k6',0,6], [3,'P7',-16,-6], [3,'r6',10,16],
 [3.001,'P7',-20,-8], ['4','p6',12,20], [6,'s6',19,27], [6.001,'s6',23,32],
 [8,'g6',-14,-5], [10,'js6',-4.5,4.5], [10.1,'JS6',-5.5,5.5],
 [14,'x6',40,51], [14.01,'x6',45,56], [14.01,'v6',39,50],
 [18,'h6',-11,0], [18.001,'h6',-13,0], [20,'H7',0,21], [20,'p6',22,35],
 [20,'J7',-9,12], [20,'j6',-4,9], [20,'m6',8,21], [20,'M7',-21,0],
 [24,'u6',41,54], [24.001,'u6',48,61], [24.001,'T7',-54,-33],
 [30,'k6',2,15], [30.001,'k6',2,18], [40,'U7',-76,-51], [40.01,'U7',-86,-61],
 [50,'H6',0,16], [50,'P7',-42,-17], [50,'r6',34,50], [50.001,'r6',41,60],
 [65,'R7',-60,-30], [65.1,'R7',-62,-32], [75,'K8',-32,14], [75,'k8',0,46],
 [80,'S8',-105,-59], [100,'s6',71,93], [101,'s6',79,101], [120,'N7',-45,-10],
 [160,'u6',190,215], [180,'N8',-67,-4], [200,'s6',122,151], [225,'p6',50,79],
 [250,'M6',-37,-8], [250.001,'M6',-41,-9], [315,'J6',-7,25], [315,'M6',-41,-9], [315.01,'M6',-46,-10],
 [355,'H7',0,57], [400,'G6',18,54], [450,'r6',126,166], [450.01,'r6',132,172],
 [500,'H8',0,97], [500,'x6',820,860], [500,'U7',-580,-517], [500,'F7',68,131]
];
for(const [d,code,lo,hi] of references){
 const side=code===code.toLowerCase()?'s':'h';
 assert.deepEqual(get(side,code,d),{lo,hi},d+' '+code);
}
for(const d of [-1,0,0.999,500.01,NaN,null,undefined,Infinity,'','x',true]){
 assert.equal(get('h','H7',d),null);
 assert.deepEqual(codes('s',d),[]);
 assert.deepEqual(pairs(d),[]);
}
for(const [side,code,d] of [['s','m8',50.001],['s','n8',450],['s','H7',20],['h','p6',20],['x','p6',20],['s','p99',20],
 ['s',undefined,20],['s','t6',24],['h','T7',24],['s','v6',14],['h','V7',14]]){
 assert.equal(get(side,code,d),null);
}
const borders=[1,3,6,10,14,18,24,30,40,50,65,80,100,120,140,160,180,200,225,250,280,315,355,400,450,500];
for(const d of borders.flatMap(d=>d===500?[d]:[d,d+.001])){
 const holes=codes('h',d),shafts=codes('s',d),options=pairs(d);
 assert.equal(holes.length,d<=14?56:d<=24?59:62);
 assert.equal(new Set(shafts).size,holes.length-(d>50?2:0));
 assert.equal(new Set(options.map(x=>x.hole+'/'+x.shaft)).size,options.length);
 assert.deepEqual(options[0],{hole:'H7',shaft:'p6'});
 for(const {hole,shaft} of options) assert.ok(holes.includes(hole)&&shafts.includes(shaft));
 for(const shaft of shafts){
  const hole=shaft.toUpperCase(),a=get('s',shaft,d),b=get('h',hole,d);
  assert.ok(holes.includes(hole));
  for(const {lo,hi} of [a,b]) assert.ok(Number.isFinite(lo)&&Number.isFinite(hi)&&hi>lo);
  assert.equal(a.hi-a.lo,b.hi-b.lo);
  // Same minimum and maximum interference for equivalent hole- and shaft-basis fits.
  if(d>3&&/^[nprstuvx]6$/.test(shaft)){
   const inv=get('h',hole[0]+'7',d);
   assert.equal(a.lo-get('h','H7',d).hi,get('s','h6',d).lo-inv.hi);
   assert.equal(a.hi,-inv.lo);
  }
 }
}
console.log('OK',references.length,'ISO 286 examples and all tolerance-pair boundaries.');
