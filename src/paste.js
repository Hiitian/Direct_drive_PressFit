// Parse one user-supplied property table. Return candidates only, never infer missing fields.
function parsePropertyText(text){
 const out={e:null,nu:null,sy:null,g:null,issues:[]};
 if(typeof text!=='string'||!text.trim()||text.length>200000){
  out.issues.push('请粘贴一组材料的物性文本。');return out;
 }
 const fields=[
  ['e','弹性模量',/^(?:modulus of elasticity|young(?:'s|s)? modulus|elastic modulus|tensile modulus|杨氏模量|弹性模量|拉伸模量|E(?=\s*[:=(]))/i],
  ['nu','泊松比',/^(?:poisson(?:'s|s)? ratio|泊松(?:比|系数)|ν(?=\s*[:=]))/i],
  ['sy','屈服强度',/^(?:tensile strength\s*,?\s*yield|(?:tensile )?yield strength(?:\s*,\s*tensile)?|屈服强度|屈服点|拉伸屈服强度|[Rr]p0[.]2)/i],
  ['g','剪切模量',/^(?:shear modulus|modulus of rigidity|剪切模量|切变模量|G(?=\s*[:=(]))/i]
 ];
 const bad=new Set(), rows=text.normalize('NFKC').replace(/[’‘′]/g,"'").replace(/−/g,'-')
  .replace(/[|]/g,'\t').split(/[\r\n;]+/).map(s=>s.trim().replace(/ +/g,' ')).filter(Boolean);
 const units={gpa:1000,mpa:1,kpa:.001,pa:1,'n/mm2':1,psi:.006894757293,ksi:6.894757293,kpsi:6.894757293,mpsi:6894.757293};
 const particle=/^([+-]?(?:\d[\d,]*(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?)\s*(GPa|MPa|kPa|Pa|N\/mm\^?2|Mpsi|ksi|kpsi|psi)?(?![.\da-z,])/i;
 const canonicalUnit=u=>u.toLowerCase().replace('^','');
 const scaled=(raw,unit,k)=>{
  if(raw.includes(',')&&!/^[1-9]\d{0,2}(?:,\d{3})+(?:\.\d+)?$/.test(raw)){
   if(!/^[+-]?\d+,\d+$/.test(raw))return NaN;
   raw=raw.replace(',','.');
  }
  const n=Number(raw.replaceAll(',',''));
  return k==='nu'?(unit?NaN:n):n*units[unit]/(k==='sy'?1:1000);
 };
 const range=/^(?:[~±/…%−–—-]|\.{2}|至|到|or\b|to\b|through\b|min(?:imum)?\b|max(?:imum)?\b|\+\s*\/)/i;
 function read(s,k){
  s=s.trim().replace(/^\(\s*0\.2\s*%(?:\s*offset)?\s*\)\s*/i,'');
  const prefix=s.match(/^[([]\s*(GPa|MPa|kPa|Pa|N\/mm\^?2|Mpsi|ksi|kpsi|psi)\s*[\])]\s*/i);
  if(prefix)s=s.slice(prefix[0].length);
  s=s.replace(/^[:=]\s*/,'');
  const a=s.match(particle);if(!a)return null;
  const unit=canonicalUnit(a[2]||prefix?.[1]||'');
  if(a[2]&&prefix&&unit!==canonicalUnit(prefix[1]))return null;
  let v=scaled(a[1],unit,k), tail=s.slice(a[0].length).trim();
  if(range.test(tail)||/^[(\[]\s*(?:min|max|[~±<>])/i.test(tail))return null;
  const b=tail.match(particle);
  if(b&&!/^\s*%/.test(tail.slice(b[0].length))){
   const unit2=canonicalUnit(b[2]||''), w=scaled(b[1],unit2,k);
   if(!Number.isFinite(w))return null;
   const dual=unit.endsWith('si')!==unit2.endsWith('si');
   if(Math.abs(v-w)>(dual ? .03 : 1e-8)*Math.max(Math.abs(v),Math.abs(w)))return null;
   if(dual&&!unit2.endsWith('si'))v=w;
   if(range.test(tail.slice(b[0].length).trim()))return null;
  }
  if(!Number.isFinite(v)||(k==='nu'?v<=-1||v>=.5:v<=0))return null;
  return Number(v.toPrecision(9));
 }
 for(let i=0;i<rows.length;i++){
  const row=rows[i].replace(/^[•*]\s*/,'');
  const field=fields.find(([,,re])=>re.test(row));if(!field)continue;
  const [k,,re]=field;
  let s=row.replace(re,'').trim();
  if(!s&&rows[i+1])s=rows[i+1];
  const val=read(s,k);
  if(val===null||out[k]!==null&&out[k]!==val)bad.add(k);
  else out[k]=val;
 }
 for(const [k,label] of fields)if(bad.has(k)){
  out[k]=null;out.issues.push(label+'有多值、范围或格式不明确，请手填。');
 }
 if(!bad.size&&fields.every(([k])=>out[k]===null))out.issues.push('未识别到参数，请粘贴含属性名和单位的完整行。');
 return out;
}
