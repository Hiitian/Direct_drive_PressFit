// Material imports are read locally. External links, formulas and macros are never evaluated.
function readMaterialCSV(text) {
  text=String(text).replace(/^\uFEFF/,'');
  if(text.length>5242880) throw Error('材料文件不能超过 5 MB。');
  const sep=text.match(/^sep=([,;\t])\s*?(?:\r\n|\n|\r)/i);
  if(sep)text=text.slice(sep[0].length);
  const scores={',':0,'\t':0,';':0};
  let inside=false;
  for(let n=0;n<text.length;n++){
    const c=text[n];
    if(c==='"')inside=!inside;
    else if(!inside&&Object.hasOwn(scores,c))scores[c]++;
    else if(!inside&&(c==='\r'||c==='\n')&&Object.values(scores).some(Boolean))break;
  }
  const delimiter=sep?.[1]||Object.keys(scores).sort((a,b)=>scores[b]-scores[a])[0];
  const rows=[];
  let row=[],value='',quoted=false,closed=false;
  function add(){
    if(row.length>=64)throw Error('材料表最多支持 64 列。');
    row.push(value);
    value='';closed=false;
  }
  function end(){
    add();
    if(rows.length>=5001)throw Error('材料表最多支持 5001 行（含表头）。');
    rows.push(row);row=[];
  }
  for(let n=0;n<text.length;n++){
    const c=text[n];
    if(quoted){
      if(c!=='"')value+=c;
      else if(text[n+1]==='"'){value+='"';n++;}
      else{quoted=false;closed=true;}
    }else if(c===delimiter)add();
    else if(c==='\r'||c==='\n'){
      if(c==='\r'&&text[n+1]==='\n')n++;
      end();
    }else if(closed){
      if(c!==' '&&c!=='\t')throw Error('第 '+(rows.length+1)+' 行引号后的分隔符有误。');
    }else if(c==='"'&&value==='')quoted=true;
    else value+=c;
    if(value.length>8192)throw Error('材料表单个字段超过 8192 个字符。');
  }
  if(quoted)throw Error('第 '+(rows.length+1)+' 行存在未闭合的引号。');
  if(row.length||value||closed)end();
  return rows;
}
async function readMaterialFile(file) {
  const limit=5*1024*1024;
  if(!file||!file.size)throw Error('请选择非空文件。');
  if(file.size>limit)throw Error('材料文件不能超过 5 MB。');
  const name=file.name||'';
  if(!/\.(csv|tsv|xlsx)$/i.test(name))throw Error('请选择 .csv、.tsv 或 .xlsx 文件，旧版 .xls 请先另存为 .xlsx。');
  const bytes=new Uint8Array(await file.arrayBuffer());
  const decode=(raw,csv=false)=>{
    if(raw[0]===255&&raw[1]===254)return new TextDecoder('utf-16le').decode(raw);
    if(raw[0]===254&&raw[1]===255)return new TextDecoder('utf-16be').decode(raw);
    try{return new TextDecoder('utf-8',{fatal:true}).decode(raw);}
    catch{if(csv)try{return new TextDecoder('gb18030',{fatal:true}).decode(raw);}catch{}
      throw Error('文本编码无法识别，请另存为 UTF-8 CSV。');}
  };
  if(!/\.xlsx$/i.test(name)){
    const body=decode(bytes,true);
    if(body.includes('\0'))throw Error('材料文本格式错误，请另存为 UTF-8 CSV。');
    return readMaterialCSV(body);
  }
  const dv=new DataView(bytes.buffer),u16=n=>dv.getUint16(n,true),u32=n=>dv.getUint32(n,true);
  const bad=()=>{throw Error('Excel 文件损坏、加密或格式不支持，请另存为 .xlsx 或 UTF-8 CSV。');};
  const tooBig=()=>{throw Error('Excel 解压内容过大，请仅保留材料数据或另存为 CSV。');};
  let eocd=bytes.length-22;
  while(eocd>=Math.max(0,bytes.length-65557)&&(u32(eocd)!==0x06054b50||eocd+22+u16(eocd+20)!==bytes.length))eocd--;
  if(eocd<Math.max(0,bytes.length-65557)||u16(eocd+4)||u16(eocd+6))bad();
  const zip=new Map(),count=u16(eocd+10);
  if(count>2048)tooBig();
  let pos=u32(eocd+16);
  for(let n=0;n<count;n++){
    if(pos+46>eocd||u32(pos)!==0x02014b50)bad();
    const len=u16(pos+28),next=pos+46+len+u16(pos+30)+u16(pos+32);
    if(next>eocd||u16(pos+8)&1)bad();
    const path=decode(bytes.subarray(pos+46,pos+46+len));
    if(zip.has(path))bad();
    zip.set(path,{method:u16(pos+10),size:u32(pos+24),packed:u32(pos+20),offset:u32(pos+42)});
    pos=next;
  }
  let expanded=0;
  async function xml(path){
    const part=zip.get(path);
    if(!part)bad();
    const {method,size,packed,offset}=part;
    if(size>12*1024*1024||(expanded+=size)>20*1024*1024)tooBig();
    if(offset+30>eocd||u32(offset)!==0x04034b50||u16(offset+8)!==method)bad();
    const start=offset+30+u16(offset+26)+u16(offset+28);
    if(start+packed>eocd)bad();
    const src=bytes.subarray(start,start+packed);
    let data=src;
    if(method===8){
      let inflater;
      try{inflater=new DecompressionStream('deflate-raw');}
      catch{throw Error('请使用新版 Edge 或 Chrome，或将 Excel 另存为 UTF-8 CSV。');}
      const stream=new Blob([src]).stream().pipeThrough(inflater).getReader();
      data=new Uint8Array(size);let at=0;
      while(true){
        let part;
        try{part=await stream.read();}catch{bad();}
        if(part.done)break;
        if(at+part.value.length>size){await stream.cancel();bad();}
        data.set(part.value,at);at+=part.value.length;
      }
      if(at!==size)bad();
    }else if(method!==0||packed!==size)bad();
    const str=decode(data);
    if(/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i.test(str))bad();
    const doc=new DOMParser().parseFromString(str,'application/xml');
    if(doc.getElementsByTagNameNS('*','parsererror').length)bad();
    return doc;
  }
  const all=(node,key)=>node.getElementsByTagNameNS('*',key);
  const relationships=await xml('xl/_rels/workbook.xml.rels');
  const links=Array.from(all(relationships,'Relationship')).filter(v=>v.getAttribute('TargetMode')!=='External');
  function resolve(link){
    const path=link?.getAttribute('Target')||'';
    if(!path||path.includes('..')||/[:\\]/.test(path))bad();
    return path.startsWith('/')?path.slice(1):'xl/'+path.replace(/^\.\//,'');
  }
  const relations=new Map(links.map(el=>[el.getAttribute('Id'),el]));
  const workbook=await xml('xl/workbook.xml');
  let sheetPath;
  for(const sheet of all(workbook,'sheet')){
    const id=Array.from(sheet.attributes).find(a=>a.localName==='id')?.value;
    const link=relations.get(id);
    if(link?.getAttribute('Type')?.endsWith('/worksheet')){sheetPath=resolve(link);break;}
  }
  if(!sheetPath)throw Error('Excel 中未找到工作表。');
  const strings=[],sst=links.find(el=>el.getAttribute('Type')?.endsWith('/sharedStrings'));
  const plain=el=>Array.from(all(el,'t')).filter(t=>t.parentNode.localName!=='rPh').map(t=>t.textContent).join('');
  if(sst){
    const shared=await xml(resolve(sst));
    for(const si of all(shared,'si')){
      if(strings.length>=100000)tooBig();
      strings.push(plain(si));
    }
  }
  const sheet=await xml(sheetPath),grid=all(sheet,'sheetData')[0],rows=[];
  if(!grid)return rows;
  let line=0,total=0;
  for(const row of all(grid,'row')){
    line=Number(row.getAttribute('r')||line+1);
    if(!Number.isInteger(line)||line<1||line>5001)throw Error('首表最多支持 5001 行（含表头），请移除多余格式。');
    let col=0;
    const fields=[];
    for(const c of all(row,'c')){
      const ref=c.getAttribute('r');
      if(ref){
        const m=ref.toUpperCase().match(/^([A-Z]{1,3})[0-9]+$/);
        if(!m)bad();
        col=0;
        for(const ch of m[1])col=26*col+ch.charCodeAt(0)-64;
        col--;
      }
      if(col>=64)throw Error('首表最多支持 64 列，请删除多余列。');
      const type=c.getAttribute('t');
      if(all(c,'f').length||type==='e')throw Error('单元格 '+(ref||('第 '+line+' 行'))+' 含公式或错误，请修正后粘贴为值再导入。');
      let value=all(c,'v')[0]?.textContent??'';
      if(type==='s'){
        if(!/^\d+$/.test(value)||Number(value)>=strings.length)bad();
        value=strings[Number(value)];
      }else if(type==='inlineStr')value=plain(c);
      else if(type==='b')value=value==='1'?'TRUE':'FALSE';
      if(value.length>8192||(total+=value.length)>limit)tooBig();
      while(fields.length<col)fields.push('');
      fields[col++]=value;
    }
    while(rows.length<line-1)rows.push([]);
    if(rows.length>=line)bad();
    rows.push(fields);
  }
  return rows;
}
