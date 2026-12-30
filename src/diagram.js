function diagram(){
 const part=x.shape,d=part===2,h=part===1,tag=k=>{const val=number(Array.isArray(x[k])?x[k][0]:x[k]);return valid(val)?val+' mm':'—'};
 if(view===2)return section(part,tag);
 const joined=view===1, path=ART[''+part+view];
 const pin=(points,tx,ty,txt,k)=>{
  const [cx,cy]=points.split(' ')[0].split(',');
  return '<g class="diagram"><polyline points="'+points+'" stroke="#383a3e" stroke-width="1.3" fill="none"/><circle cx="'+cx+'" cy="'+cy+'" r="6.6" fill="#ffd400" stroke="#101214" stroke-width="1.6"/><circle cx="'+cx+'" cy="'+cy+'" r="2.4"/><text x="'+tx+'" y="'+ty+'" font-size="17">'+txt+'</text><text x="'+tx+'" y="'+(ty+31)+'" font-weight="600" font-size="19">'+tag(k)+'</text></g>';
 };
 const left=joined?'292,237 202,117 93,117':'233,255 178,132 74,132';
 const right=joined?'524,248 581,350 693,350':'495,228 572,347 674,347';
 return '<svg class="drawing" viewBox="0 0 760 462" role="img" aria-label="'+shapeNames[part]+'与轮毂'+(joined?'装配图':'分解图')+'"><defs><radialGradient id="shadow"><stop offset="0" stop-color="#21242b" stop-opacity=".21"/><stop offset=".64" stop-color="#414448" stop-opacity=".09"/><stop offset="1" stop-color="#34363c" stop-opacity="0"/></radialGradient></defs>'+
 (joined?'<ellipse transform="rotate(-13 396 333)" cx="396" cy="333" rx="268" ry="58" fill="url(#shadow)"/>':'<ellipse transform="rotate(-18 213 373)" cx="213" cy="373" rx="215" ry="43" fill="url(#shadow)"/><ellipse transform="rotate(-16 536 299)" cx="536" cy="299" rx="176" ry="51" fill="url(#shadow)"/>')+
 '<path d="M 5 369 L755 91" stroke="#70757b" stroke-width="1.2" stroke-dasharray="11 5 2 5"/>'+
 '<image width="760" height="456" y="3" href="'+path+'"/>'+
 pin(left,joined?94:75,joined?107:122,'轴外径 dₛ','ds')+pin(right,joined?590:583,joined?340:337,joined?'外径 D':'孔径 dₕ',joined?'D':'dh')+'</svg>';
}
function section(part,tag){
 const d=part===2,h=part===1;
 function mark(k,xy,tx,ty,txt){
  const sel=activeDim===k;
  return '<g class="dimsSpot" role="button" tabindex="0" data-act="focus" data-key="'+k+'" aria-label="'+dimensions[k]+'"><path d="'+xy+'" fill="none" stroke="'+(sel?'#c07d00':'#282a2d')+'" stroke-width="'+(sel?2.8:1.6)+'" marker-start="url(#tick)" marker-end="url(#tick)"/><rect x="'+(tx-64)+'" y="'+(ty-19)+'" rx="4" width="128" height="29" fill="'+(sel?'#ffd400':'#f7f8fa')+'"/><text x="'+tx+'" y="'+(ty+2)+'" text-anchor="middle" font-size="18" fill="#17191d" font-weight="'+(sel?'700':'500')+'">'+txt+' '+tag(k)+'</text></g>'
 }
 function end(cx,hole){
  const r=hole?66:67, cy=168;
  const wide=number(x[hole?'wh':'ws'][0]),dia=number(x[hole?'dh':'ds'][0]);
  const g=d?Math.max(.12,Math.min(.91,2*(wide/dia||.875)-1)):1;
  const top=cy-r*g,a=r*Math.sqrt(1-g*g),bottom=cy+r;
  const path=d?'M'+(cx-a)+' '+top+'H'+(cx+a)+'A'+r+' '+r+' 0 1 1 '+(cx-a)+' '+top+'Z':'M'+(cx+r)+' '+cy+'a'+r+' '+r+' 0 1 1 '+(-2*r)+' 0a'+r+' '+r+' 0 1 1 '+(2*r)+' 0Z';
  let draw=hole?'<circle cx="'+cx+'" cy="168" r="99" fill="url(#hat)" stroke="#34383c" stroke-width="1.8"/>':'';
  draw+='<path d="'+path+'" stroke="#191b1e" stroke-width="2.1" fill="'+(hole?'#fff':'#d0d4d9')+'"/>';
  if(h&&!hole)draw+='<circle cx="'+cx+'" cy="168" r="35" stroke="#191b1e" stroke-width="2" fill="white"/>';
  draw+='<path d="M'+(cx-114)+' 168h228M'+cx+' 55v227" stroke="#737980" stroke-dasharray="13 5 2 5" fill="none"/>'+
    '<path stroke="#777d84" stroke-width="1" fill="none" d="M'+(cx-r)+' 165V42 M'+(cx+r)+' 165V42"/>'+
    mark(hole?'dh':'ds','M'+(cx-r)+' 50H'+(cx+r),cx,27,hole?'dₕ':'dₛ');
  if(d)draw+='<path stroke="#777d84" stroke-width="1" fill="none" d="M'+cx+' '+top+'h180 M'+cx+' '+bottom+'h180"/>'+mark(hole?'wh':'ws','M'+(cx+175)+' '+top+'V'+bottom,cx+175,cy+4,hole?'Wₕ':'Wₛ');
  if(h&&!hole)draw+=mark('di','M'+(cx-35)+' 168H'+(cx+35),cx,208,'dᵢ');
  return draw+'<text text-anchor="middle" font-size="17" x="'+cx+'" y="293" font-weight="600">'+(hole?'孔端面':'轴端面')+'</text>';
 }
 return '<svg class="drawing section diagram" viewBox="0 0 760 478" aria-label="轴孔剖面尺寸图"><defs><pattern id="hat" patternUnits="userSpaceOnUse" width="7" height="7"><rect width="7" height="7" fill="#fcfcfd"/><path stroke="#a3a8ae" d="M0 7L7 0"/></pattern><marker id="tick" viewBox="0 0 8 8" markerWidth="6" markerHeight="6" refX="8" refY="4" orient="auto-start-reverse"><path d="M0 1L8 4 0 7Z" fill="#171717"/></marker></defs>'+
 end(137,false)+end(491,true)+
 '<g fill="url(#hat)" stroke="#26282b" stroke-width="1.8"><path d="M263 321h234v30H263z M263 406h234v30H263z"/><path d="M146 351H560V406H146Z" fill="#d0d4d9"/>'+(h?'<path d="M146 367H560V390H146Z" fill="white"/>':'')+'</g>'+
 '<path d="M115 378.5H650" stroke="#6d7377" stroke-dasharray="12 5 2 5"/><path d="M263 440v26M497 440v26M501 321H658M501 436H658" fill="none" stroke="#777d84"/>'+
 '<path d="M263 351H497M263 406H497" stroke="#f8c900" stroke-width="4"/>'+mark('L','M263 459H497',380,462,'L')+mark('D','M641 321V436',641,381,'D')+'</svg>';
}
function draw(){
 $('#views').innerHTML=['分解','装配','剖面'].map((t,i)=>btn('view',t,i,view===i)).join('');
 $('#graphic').innerHTML=diagram();
 $('#legend').innerHTML=view===2?icon('ruler',16)+'点击尺寸可定位输入项':icon('axis',25)+'<span>'+shapeNames[x.shape]+'　/　'+(x.oil?'有润滑':'无润滑')+'</span>';
}
