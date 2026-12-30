// Inputs are base units (N, N·m), grid and signed offsets are µm.
// No mutation of the current drawing until the user applies a verified proposal.
function withBand(x,side,code){
 const k='d'+side,band=Fits286.get(side,code,number(x[k][0]));
 if(!band)return null;
 return {...x,['band'+side.toUpperCase()]:code,[k]:[x[k][0],band.hi/1000,band.lo/1000]};
}
function designFits(x,goal){
 const {tMin=0,fMin=0,fMax=Infinity,n=1,check=true,grid=1}=goal;
 const out={custom:null,fixed:[],pairs:[],error:'',issue:'',tested:0};
 const fail=(error,field)=>Object.assign(out,{error,field});
 if(!valid(tMin)||tMin<0)return fail('最低起滑扭矩请填非负数。','tMin');
 if(!valid(fMin)||fMin<0)return fail('压入力下限请填非负数。','fMin');
 if(!(fMax>0)||fMax<fMin)return fail('压入力上限应为正且不低于下限。','fMax');
 if(!tMin&&!fMin&&!valid(fMax))return fail('请至少填写一个压入力或扭矩目标。','tMin');
 if(check&&(!valid(n)||n<1))return fail('屈服安全系数应不小于 1。','n');
 if(![1,0.1,0.01].includes(grid))return fail('请选择轴偏差的取整精度。','grid');
 const S=number(x.ds[0]),H=number(x.dh[0]),flat=x.shape===2;
 if(!(S>0&&valid(S)))return fail('请填写轴的公称直径。','ds');
 // Neutral probe: the original shaft deviations are the unknowns. In particular, a bad
 // original D-flat gap does not rule out all new shaft tolerances.
 const a=solve({...x,ds:[S,0,0]});
 const {mats,dims,mu,mt,loss}=a;
 for(const [k,v] of Object.entries(a.errors)){
  if((k==='ws'&&dims.ws)||(k==='wh'&&dims.wh)||(k==='di'&&number(x.di)>0&&number(x.di)<dims.dh?.[1]))continue;
  return fail(v,k);
 }
 const {dh,ws,wh}=dims;
 if(flat&&!(wh[1]>dh[0]/2&&wh[0]<dh[1]))return fail('孔扁位跨距与孔径不相容，请核对尺寸。','wh');
 if(!(number(x.L)>0))return fail('反向设计需要正的有效配合长度。','L');
 if(tMin>0&&!mt)return fail('周向起滑摩擦系数为零，无法传递目标扭矩。','mt');
 if(fMin>0&&!mu)return fail('压入滑动摩擦系数为零，无法达到压入力下限。','ms');
 if(check&&(!mats.s.sy||!mats.h.sy))return fail('请补全'+(!mats.s.sy?'轴':'孔')+'的屈服强度，或取消屈服约束后仅按载荷筛选。',!mats.s.sy?'ssy':'hsy');
 if(!check&&(!valid(fMax)||!mu))return fail('未约束屈服时，请设置压入力上限和正的压入摩擦系数。',!mu?'ms':'fMax');
 const fits=z=>z.eff>0&&z.force>=fMin&&z.torque>=tMin&&z.force<=fMax&&
  (!check||z.stressS*n<=mats.s.sy&&z.stressH*n<=mats.h.sy);
 function candidate(b,shaft='',hole=''){
  const r=solve(b);
  if(!r.rows||!r.rows.every(fits))return null;
  const width=round((number(b.ds[1])-number(b.ds[2]))*1000,6);
  const total=width+round((number(b.dh[1])-number(b.dh[2]))*1000,6);
  return {x:b,r,shaft,hole,width,total};
 }
 // The loose end controls minimum friction capacity. The tight end controls
 // maximum sliding force and stress. Keep the two hole diameters distinct.
 const evalEnd=(i,s)=>contactAt(x,dh[1-i],s,ws?.[i],wh?.[1-i],mats,loss,mu,mt,(s-dh[1-i])*1000);
 const floor=flat?Math.max(dh[0]+loss/1000,ws[0],dh[0]+2*(ws[0]-wh[1])):dh[0]+loss/1000;
 const ceiling=flat?2*ws[1]:Infinity;
 // Increasing shaft diameter reduces the wrap fraction on a D shaft. With a
 // positive flat gap the product of interference and wrap is still increasing.
 const lowerOK=s=>{const z=evalEnd(1,s);return z.torque>=tMin&&z.force>=fMin};
 function limit(s){
  const z=evalEnd(0,s);
  if(z.force>fMax)return '压入力上限';
  if(check&&z.stressS*n>mats.s.sy)return '轴屈服约束';
  if(check&&z.stressH*n>mats.h.sy)return '孔壁屈服约束';
  return '';
 }
 function boundary(lo,hi,pass){
  for(let i=0;i<64;i++){const mid=(lo+hi)/2;if(mid===lo||mid===hi)break;if(pass(mid))lo=mid;else hi=mid}
  return [lo,hi];
 }
 function fixedWindow(){
  const start=dh[1]+loss/1000;
  if(!valid(start)||!valid(floor)||floor>=ceiling||start>=ceiling)return '扁位跨距或表面压平量已超出可用轴径范围。';
  let max=ceiling;
  if(!flat){
   let jump=Math.max(0.001,dh[0]*0.001);
   for(let j=0;j<60&&!limit(start+jump);j++)jump*=2;
   max=start+jump;
   if(!limit(max))return '未找到有限的轴径上限，请检查工艺参数。';
  }
  if(!lowerOK(max))return '在扁位允许的轴径内无法达到最低载荷。';
  const lo=lowerOK(floor)?floor:boundary(floor,max,s=>!lowerOK(s))[1];
  // At the lower diameter the tight-end Ws may be outside its domain.
  // Bound that search by the first geometrically possible diameter.
  const first=flat?Math.max(start,ws[0]):start;
  if(limit(first))return '满足轴扁位几何要求时已超过'+limit(first)+'。';
  const [hi,rejected]=limit(max)?boundary(first,max,s=>!limit(s)):[max,max];
  out.binding=limit(rejected)||'轴扁位跨距';
  out.min=(lo-dh[0])*1000;out.max=(hi-dh[1])*1000;
  out.lo=(lo-S)*1000;out.hi=(hi-S)*1000;
  out.holeWidth=round((dh[0]-dh[1])*1000,6);
  if(![out.min,out.max,out.lo,out.hi].every(valid))return '计算超出数值范围，请核对尺寸。';
  if(lo>hi+1e-11){
   if(out.min>out.max)return '最低载荷或扁位留隙要求与'+out.binding+'冲突。请调整目标或配合尺寸。';
   return '当前孔公差宽 '+round(out.holeWidth,4)+' μm，超过可分配的 '+round(out.max-out.min,4)+' μm。请收紧孔公差或改选标准组合。';
  }
  // Round inward only. A tiny boundary guard is safe because every proposed
  // endpoint is passed through solve(), including its strict gap and stress checks.
  let l=Math.ceil((out.lo-1e-6)/grid),u=Math.floor((out.hi+1e-6)/grid);
  const build=(l,u)=>({...x,bandS:'',ds:[x.ds[0],round(u*grid/1000),round(l*grid/1000)]});
  for(let j=0;j<3&&l<=u;j++){
   const b=build(l,u);
   const c=candidate(b,'',x.bandH);
   if(c){
    if(l===u)return '仅有一个可用轴径，没有制造公差余量。请提高取整精度或收紧孔公差。';
    out.custom=c;return '';
   }
   if(!candidate(build(l,l)))l++;
   if(!candidate(build(u,u)))u--;
  }
  return '当前取整精度下没有可用的轴公差宽度，请提高精度或收紧孔公差。';
 }
 out.issue=fixedWindow();
 for(const code of Fits286.codes('s',S)){
  const proposal=candidate(withBand(x,'s',code),code,x.bandH);
  if(proposal)out.fixed.push(proposal);
 }
 if(S===H)for(const {hole,shaft} of Fits286.pairs(S)){
  out.tested++;
  const proposal=candidate(withBand(withBand(x,'h',hole),'s',shaft),shaft,hole);
  if(proposal)out.pairs.push(proposal);
 }
 const sort=(a,b)=>b.total-a.total||a.r.rows[0].force-b.r.rows[0].force;
 out.fixed.sort(sort);out.pairs.sort(sort);
 return out;
}
