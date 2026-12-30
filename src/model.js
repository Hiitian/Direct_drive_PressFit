// All lengths are mm. The fit model follows the repaired workbook's 计算明细 sheet.
const shapeNames=['实心圆轴','空心圆轴','D 形轴'], dimensions={ds:'轴外径',dh:'孔径',ws:'轴扁位跨距',wh:'孔扁位跨距',di:'空心轴内径',D:'轮毂等效外径',L:'有效配合长度'};
const number = v => v==null || String(v).trim()==='' ? NaN : Number(String(v).trim().replace(/[−－]/g,'-').replace(/＋/g,'+'));
const valid=Number.isFinite;
const round=(v,n=9)=>Math.round(v*10**n)/10**n;
function friction(x){
 const a=DB.groups.indexOf(x.s.group),b=DB.groups.indexOf(x.h.group),id=DB.matrix[a]?.[b]??10,row=DB.pairs[id-1];
 const base=row[1+x.oil], mu=x.ms===''?base:number(x.ms), mt=x.mt===''?mu:number(x.mt);
 return {base,id,mu,mt,pair:row[0]};
}
// Rz is in micrometres. Subtract this loss ONCE from diametral interference.
function surfaceLoss(x,errors){
 if(!x.rough)return 0;
 for(const [key,label] of [['rzS','轴面 Rz'],['rzH','孔面 Rz'],['kRz','压平系数']]){
  if(!valid(number(x[key]))||number(x[key])<0)errors[key]=label+' 请填入非负数';
 }
 if(errors.rzS||errors.rzH||errors.kRz)return null;
 const loss=number(x.kRz)*(number(x.rzS)+number(x.rzH));
 if(!valid(loss))errors.kRz='请检查压平系数与表面粗糙度';
 return valid(loss)?(loss<1e12?round(loss,9):loss):null;
}
function isGeometry(k){return !!dimensions[k]||['rzS','rzH','kRz'].includes(k)}
// Both directions use the same contact law, including the actual D-flat overlap.
function contactAt(x,d,shaft,sw,hw,mats,loss,mu,mt,del){
 const {s,h}=mats,dShape=x.shape===2,hollow=x.shape===1;
 const D=number(x.D),L=number(x.L),di=hollow?number(x.di):0;
 const rad=d/2,eff=Math.max(0,del-loss),delta=eff/2000;
 const as=dShape?Math.acos(2*sw/shaft-1):0,ah=dShape?Math.acos(2*hw/d-1):0;
 const eta=1-as/Math.PI,beta=2*(Math.PI-Math.max(as,ah)),K=(D*D+d*d)/(D*D-d*d),ratio=(di/d)**2;
 const cs=((1+ratio)/(1-ratio)-s.nu)/(1000*s.e),ch=(K+h.nu)/(1000*h.e);
 const p=L>0?delta/(rad*(cs+ch)):0,q=p*Math.PI*d*eta,force=mu*q*L,extra=q*delta/2;
 const torque=mt*p*rad**2*beta*L/1000,stressS=hollow?2*p/(1-ratio):p,stressH=p*Math.sqrt(K*K+K+1);
 return {d,shaft,del,loss,eff,eta,beta,p,K,q,as,ah,cs,ch,force,extra,torque,stressS,stressH};
}
function solve(x){
 const f=friction(x), {mu,mt}=f, dShape=x.shape===2,hollow=x.shape===1;
 let errors={},dims={},mats={};
 const err=(k,v)=>errors[k]=v,loss=surfaceLoss(x,errors);
 for (const k of (dShape?['ds','dh','ws','wh']:['ds','dh'])){
  const [n,hi,lo]=x[k].map(number);
  if(![n,hi,lo].every(valid))err(k,'请填全'+dimensions[k]+'和偏差，零偏差填 0');
  else if(lo>hi)err(k,dimensions[k]+'的上偏差不能小于下偏差');
  else if(Math.min(n,n+lo)<=0)err(k,dimensions[k]+'必须为正');
  else dims[k]=[round(n+hi),round(n+lo)];
 }
 const {ds,dh,ws,wh}=dims, D=number(x.D), L=number(x.L),di=hollow?number(x.di):0;
 if(!valid(D)||D<=0||dh&&D<=dh[0])err('D','轮毂等效外径须大于最大孔径'+(dh?' '+dh[0]+' mm':''));
 if(!valid(L)||L<0)err('L','有效配合长度应大于或等于 0');
 if(hollow&&(!valid(di)||di<=0||ds&&dh&&di>=Math.min(ds[1],dh[1])))err('di','轴内径应为正，且小于最小轴外径和最小孔径');
 let gmin=null;
 if(dShape&&ds&&dh&&ws&&wh){
  if(ws[1]<=ds[0]/2||ws[0]>=ds[1])err('ws','轴扁位跨距须大于最大轴半径且小于最小轴外径');
  if(wh[1]<=dh[0]/2||wh[0]>=dh[1])err('wh','孔扁位跨距须大于最大孔半径且小于最小孔径');
  gmin=round((wh[1]-dh[0]/2-ws[0]+ds[1]/2)*1000,6);
  if(gmin<=0&&!errors.wh&&!errors.ws)err('wh','最小扁位间隙 '+gmin+' μm，平面可能接触，请复核跨距');
 }
 for(const side of ['s','h']){
  const mat=x[side],part=side==='s'?'轴':'孔',get=k=>number(x[side+'O'][k]===''?mat[k]:x[side+'O'][k]);
  const e=get('e'),nu=get('nu'),sy=get('sy'),upper=number(x[side+'O'].upper);
  if(!valid(e)||e<=0)err(side+'e',part+'的弹性模量须为正');
  if(!valid(nu)||nu<=-1||nu>=.5)err(side+'nu','请补充'+part+'的泊松比，范围为 −1 到 0.5 之间');
  if(x[side+'O'].sy!==''&&(!valid(sy)||sy<=0))err(side+'sy',part+'的强度参考值须为正');
  if(x[side+'O'].upper!==''&&(!valid(upper)||!valid(sy)||upper<sy))err(side+'upper',part+'的强度上限不能低于参考值，请补全或清空上限');mats[side]={e,nu,sy:valid(sy)&&sy>0?sy:null,upper:valid(upper)?upper:null};
 }
 if(!valid(mu)||mu<0)err('ms','滑动摩擦系数须大于或等于 0');
 if(!valid(mt)||mt<0)err('mt','起滑摩擦系数须大于或等于 0');
 const deltas=ds&&dh?[round((ds[0]-dh[1])*1000,6),round((ds[1]-dh[0])*1000,6)]:null;
 const fit=!deltas?'待核对':deltas[0]<=0?(deltas[1]===0?'零间隙':'间隙配合'):deltas[1]>=0?'过盈配合':'过渡配合';
 const result={errors,fit,deltas,loss,gmin,dims,mats,...f};
 if(Object.keys(errors).length)return result;
 const {s,h}=mats;
 const check=(v,t)=>!v?'无过盈载荷':t==null?'待补强度':Math.abs(v-t)<1e-9?'达到阈值':v>t?'超限':'低于阈值';
 result.rows=[0,1].map(i=>{
  const d=dh[1-i],shaft=ds[i],rad=d/2;
  const contact=contactAt(x,d,shaft,ws?.[i],wh?.[1-i],mats,loss,mu,mt,deltas[i]);
  const {eff,p,K,cs,ch,force,extra,stressS,stressH}=contact;
  const g=dShape?round((wh[1-i]-rad-ws[i]+shaft/2)*1000,6):null;
  const rs=rad*(1+p*ch),fs=dShape?ws[i]-shaft/2:0,fh=dShape?wh[1-i]-rad:0;
  const play=dShape&&p>0&&fh>fs&&rs>fh?(Math.acos(fs/rs)-Math.acos(fh/rs))*180/Math.PI:null;
  const width=play==null?null:2*Math.sqrt(rs*rs-fh*fh), bearing=width&&s.sy&&h.sy?Math.min(s.sy,h.sy)*width**2*L/12000:null;
  return {...contact,g,us:p*rad*cs*1000,uh:p*rad*ch*1000,total:force+extra,hoop:p*K,play,width,bearing,
  statusS:check(stressS,s.sy),statusH:check(stressH,h.sy),criticalS:stressS&&s.sy?loss+eff*s.sy/stressS:null,criticalH:stressH&&h.sy?loss+eff*h.sy/stressH:null};
 });
 if(result.rows.some(r=>Object.values(r).some(n=>typeof n==='number' && !valid(n)))){delete result.rows;err('ds','数值超出计算范围，请检查尺寸和单位')}
 return result;
}
const fresh=()=>({...structuredClone(DB.base),bandS:'',bandH:'',rough:false,rzS:'',rzH:'',kRz:0.4,s:DB.materials[0],h:DB.materials[1],sO:{e:'',nu:'',sy:'',upper:''},hO:{e:'',nu:'',sy:'',upper:''}});
