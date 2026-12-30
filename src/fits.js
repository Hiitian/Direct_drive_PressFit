// Common ISO 286 tolerance classes used by this calculator. Nominal diameter in mm,
// signed deviations in µm. Each interval includes the upper boundary only (except 1 mm).
// ISO 286-1:2010 (deviations, Δ and preferred fits), ISO 286-2:2010 (limits):
// https://www.iso.org/standard/45975.html  https://www.iso.org/standard/54915.html
// Common limits cross-checked against MISUMI, Dimensional Tolerance for Regularly Used Fitting:
// https://uk.misumi-ec.com/files/images/techblog/1_general-tolerances/tolerance-tables-according-to-ji.pdf
const Fits286=(()=>{
 const sizes=[3,6,10,18,30,50,80,120,180,250,315,400,500];
 const it={
  4: [3,4,4,5,6,7,8,10,12,14,16,18,20],
  5: [4,5,6,8,9,11,13,15,18,20,23,25,27],
  6: [6,8,9,11,13,16,19,22,25,29,32,36,40],
  7: [10,12,15,18,21,25,30,35,40,46,52,57,63],
  8: [14,18,22,27,33,39,46,54,63,72,81,89,97],
  9: [25,30,36,43,52,62,74,87,100,115,130,140,155],
  10:[40,48,58,70,84,100,120,140,160,185,210,230,250]
 };
 // Positive magnitudes of hole EI (D…G) or shaft ei (k5…k7, m…p).
 const offsets={
  d:[20,30,40,50,65,80,100,120,145,170,190,210,230],
  e:[14,20,25,32,40,50,60,72,85,100,110,125,135],
  f:[6,10,13,16,20,25,30,36,43,50,56,62,68],
  g:[2,4,5,6,7,9,10,12,14,15,17,18,20],
  k:[0,1,1,1,2,2,2,3,3,4,4,4,5],
  m:[2,4,6,7,8,9,11,13,15,17,20,21,23],
  n:[4,8,10,12,15,17,20,23,27,31,34,37,40],
  p:[6,12,15,18,22,26,32,37,43,50,56,62,68]
 };
 // The asymmetric j and J classes are independent of the centred js and JS.
 const asymmetric={
  j6:[-2,-2,-2,-3,-4,-5,-7,-9,-11,-13,-16,-18,-20],
  j7:[-4,-4,-5,-6,-8,-10,-12,-15,-18,-21,-26,-28,-32],
  J6:[2,5,5,6,8,10,13,16,18,22,25,29,33],
  J7:[4,6,8,10,12,14,18,22,26,30,36,39,43]
 };
 // r…x use finer diameter steps. Null means not tabulated, never extrapolate.
 const steps=[3,6,10,14,18,24,30,40,50,65,80,100,120,140,160,180,200,225,250,280,315,355,400,450,500];
 const fineSteps={
  r:[10,15,19,23,23,28,28,34,34,41,43,51,54,63,65,68,77,80,84,94,98,108,114,126,132],
  s:[14,19,23,28,28,35,35,43,43,53,59,71,79,92,100,108,122,130,140,158,170,190,208,232,252],
  t:[null,null,null,null,null,null,41,48,54,66,75,91,104,122,134,146,166,180,196,218,240,268,294,330,360],
  u:[18,23,28,33,33,41,48,60,70,87,102,124,144,170,190,210,236,258,284,315,350,390,435,490,540],
  v:[null,null,null,null,39,47,55,68,81,102,120,146,172,202,228,252,284,310,340,385,425,475,530,595,660],
  x:[20,28,34,40,45,54,64,80,97,122,146,178,210,248,280,310,350,385,425,475,525,590,660,740,820]
 };
 // Keep the selection to grades with tabulated limits for both holes and shafts.
 const grades={
  h:[5,6,7,8,9,10], js:[5,6,7,8], j:[6,7], k:[5,6,7,8], m:[5,6,7,8], n:[5,6,7,8],
  p:[5,6,7,8], r:[5,6,7,8], s:[5,6,7,8], t:[6,7,8], u:[6,7,8], v:[6,7,8], x:[6,7,8],
  g:[5,6,7,8], f:[5,6,7,8], e:[7,8,9], d:[8,9,10]
 };
 const catalog=new Map();
 for(const [letter,list] of Object.entries(grades)){
  for(const grade of list) catalog.set(letter+grade,{letter,grade});
 }
 function get(side,code,d){
  if(typeof d==='string') d=Number(d);
  if(!Number.isFinite(d)||d<1||d>500||typeof code!=='string') return null;
  const key=code.toLowerCase(),item=catalog.get(key);
  if(!item||(side!=='s'&&side!=='h')) return null;
  const hole=side==='h';
  if(!hole&&d>50&&(code==='m8'||code==='n8')) return null;
  if(code!==(hole?key.toUpperCase():key)) return null;
  const {letter,grade}=item,i=sizes.findIndex(max=>d<=max),width=it[grade][i];
  const lower=lo=>({lo,hi:lo+width}),upper=hi=>({lo:hi-width,hi});
  if(letter==='h') return hole?lower(0):upper(0);
  if(letter==='js') return lower(-width/2);
  if(letter==='j') return hole?upper(asymmetric[code][i]):lower(asymmetric[code][i]);
  const offset=offsets[letter]?.[i]??fineSteps[letter][steps.findIndex(max=>d<=max)];
  if(offset==null) return null;
  if('defg'.includes(letter)) return hole?lower(offset):upper(-offset);
  if(!hole) return lower(letter==='k'&&grade===8?0:offset);
  // ISO 286-1, special rule for K/M/N up to IT8 and P…X up to IT7.
  // The M6 exception replaces the calculated upper limit for (250,315] mm.
  if(code==='M6'&&d>250&&d<=315) return upper(-9);
  const corrected=d>3&&grade<=('kmn'.includes(letter)?8:7);
  return upper((corrected?width-it[grade-1][i]:0)-offset);
 }
 function codes(side,d){
  const all=Array.from(catalog.keys(),key=>side==='h'?key.toUpperCase():key);
  return all.filter(code=>get(side,code,d));
 }
 // Search candidates, including additional combinations beyond the preferred fits.
 // The caller checks actual interference and design targets at both tolerance limits.
 const candidates=[
  ['H7','p6 r6 s6 t6 u6 v6 x6 s7 u7'],
  ['H6','n5 p5 r5 s5 n6 p6 r6 s6 t6 u6 v6 x6'],
  ['H8','r7 s7 t7 u7 v7 x7'],
  ['h6','N6 P6 P7 R7 S7 T7 U7 V7 X7']
 ];
 function pairs(d){
  return candidates.flatMap(([base,others])=>others.split(' ').map(mate=>
   base[0]==='H'?{hole:base,shaft:mate}:{hole:mate,shaft:base}
  )).filter(({hole,shaft})=>get('h',hole,d)&&get('s',shaft,d));
 }
 return {codes,get,pairs};
})();
