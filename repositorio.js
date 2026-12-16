'use strict';
(() => {
 const maxSourceBytes = 500000;
 const maxIndexedBytes = 20000000;
 const ignored = new Set(['.git','node_modules','.venv','venv','vendor','build','dist']);
 const keywords = new Set(['if','for','while','switch','return','sizeof','_Alignof','_Generic','_Static_assert']);
 let files = new Map(), functionsByName = new Map(), traces = [], sourceVersion = 0, selectionVersion = 0;
 let activeTrace = null;
 const status = () => $('repo-status');

 function codeTokens(source) {
  return source.replace(/^[ \t]*#(?:[^\n]*\\\n)*[^\n]*|\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'/gm,
   fragment => fragment.replace(/[^\n]/g, ' ')).split('\n');
 }

 function parseFunctions(source, path) {
  const tokens = codeTokens(source).flatMap((line,index) =>
   [...line.matchAll(/[A-Za-z_]\w*|->|[{}();,.=*]/g)].map(m => ({text:m[0],line:index+1})));
  const blocks = [];
  let depth = 0, current = null, parameterDepth = 0, candidate = null, closed = false;
  for(let i=0;i<tokens.length;i++){
   const {text,line} = tokens[i], previous = tokens[i-1]?.text;
   if(depth===0){
    if(text==='('){
     if(parameterDepth++===0){
      candidate = /^[A-Za-z_]\w*$/.test(previous||'') && !keywords.has(previous) ? tokens[i-1] : null;
      closed = false;
     }
    }else if(text===')' && parameterDepth){
     closed = --parameterDepth===0;
    }else if(text==='{' && !parameterDepth && closed && candidate && previous===')'){
     current = {name:candidate.text,path,start:candidate.line,end:line,calls:[]};
    }else if(text===';' || text==='=' || text==='{'){
     candidate=null;
     closed=false;
    }
   }else if(current && text==='(' && /^[A-Za-z_]\w*$/.test(previous||'') &&
            !keywords.has(previous) && !['.','->'].includes(tokens[i-2]?.text)){
    current.calls.push({name:previous,line:tokens[i-1].line});
   }
   if(text==='{')depth++;
   if(text==='}' && --depth===0 && current){
    current.end=line;
    blocks.push(current);
    current=null;
    candidate=null;
    closed=false;
   }
  }
  return blocks;
 }

 function outgoing(block) {
  return block.calls.map(call => {
   const matches = functionsByName.get(call.name)||[];
   return {...call, target:matches.length===1 ? matches[0] : null, candidates:matches.length};
  });
 }

 function refreshFileList(preferred='',blockStart) {
  const query=$('repo-filter').value.toLowerCase();
  const matches=[...files.keys()].filter(path=>path.toLowerCase().includes(query));
  const visibleFiles=matches.slice(0,500);
  if(matches.includes(preferred)&&!visibleFiles.includes(preferred))visibleFiles.unshift(preferred);
  $('repo-file-count').textContent=matches.length>500?'Mostrando hasta 500 archivos. Filtra por ruta para acotar.':'';
  $('repo-files').replaceChildren(...visibleFiles.map(path=>new Option(path,path)));
  if(visibleFiles.includes(preferred))$('repo-files').value=preferred;
  selectFile(blockStart);
 }

 async function selectFile(blockStart) {
  const version=++selectionVersion, entry=files.get($('repo-files').value);
  $('repo-blocks').replaceChildren(new Option('Archivo completo',''));
  $('repo-blocks').disabled=true;
  $('repo-code').textContent=entry?'Cargando archivo…':'Ningún archivo coincide.';
  $('repo-map').replaceChildren();
  $('repo-memory').disabled=true;
  $('repo-memory-status').textContent='';
  activeTrace=null;
  if(!entry)return;
  const source=entry.file.size<=maxSourceBytes ? await entry.file.text().catch(()=>null) : null;
  if(version!==selectionVersion)return;
  $('repo-blocks').append(...entry.blocks.map(block=>new Option(block.name+'() · L'+block.start,block.start)));
  $('repo-blocks').disabled=!entry.blocks.length;
  if(blockStart)$('repo-blocks').value=blockStart;
  renderBlock(entry,source);
  $('repo-blocks').onchange=()=>renderBlock(entry,source);
 }

 function normalizeCode(lines) {
  return lines.map(line=>line.replace(/[ \t]*\/\/\s*@.*$/,'').trimEnd()).join('\n').trimEnd();
 }

 function renderBlock(entry,source){
  const block=entry.blocks.find(b=>String(b.start)===$('repo-blocks').value);
  const lines=source?.split(/\r?\n/);
  const selected=lines?.slice(block?block.start-1:0,block?.end);
  $('repo-code').textContent=selected
   ? selected.map((line,index)=>String((block?.start||1)+index).padStart(4)+'  '+line).join('\n')
   : 'Archivo fuera del límite de lectura o no disponible.';
  const scope=block?[block]:entry.blocks;
  const edges=scope.flatMap(b=>outgoing(b).map(call=>({...call,from:b})));
  $('repo-map').replaceChildren();
  const related=new Set(edges.filter(edge=>edge.target&&edge.target.path!==entry.path)
   .map(edge=>edge.target.path));
  repositoryCity.select(entry.path,edges.flatMap(edge=>edge.target?[edge.target.path]:[]));
  if(edges.length)$('repo-map').append(element('p',edges.length+' llamadas candidatas · '+related.size+' archivos externos relacionados'));
  for(const edge of edges){
   const row=element('div',edge.from.name+'() · L'+edge.line+' → ');
   row.className='repo-edge';
   if(edge.target){
    const button=element('button',edge.target.path+' · '+edge.target.name+'()');
    button.type='button';
    button.onclick=()=>{
     $('repo-filter').value='';
     refreshFileList(edge.target.path,edge.target.start);
    };
    row.append(button);
   }else{
    row.append(document.createTextNode(edge.name+'() · '+(edge.candidates?'varias definiciones':'sin destino identificado')));
   }
   $('repo-map').append(row);
  }
  if(!edges.length)$('repo-map').textContent='No se detectaron llamadas directas en esta selección.';
  const available=lines ? traces.filter(item=>item.source===normalizeCode(lines)) : [];
  activeTrace=available.map(item=>({...item, step:item.trace.steps.find(e=>!block||e.line>=block.start&&e.line<=block.end)?.step}))
   .find(item=>item.step);
  $('repo-memory').disabled=!activeTrace;
  $('repo-memory-status').textContent=activeTrace?'Traza asociada al código de esta selección.':'Sin traza para esta selección.';
  showRepositorySelection(entry.path,selected,block?.start||1,block?.name,activeTrace?.trace,activeTrace?.step);
 }

 async function indexFiles(chosen, version, label=''){
  const next=new Map(), byName=new Map();
  let bytes=0, indexed=0, omitted=0;
  status().textContent='Leyendo el repositorio…';
  $('repo-workspace').hidden=true;
  for(const file of chosen){
   const path=(file.webkitRelativePath||file.name).split('/').slice(file.webkitRelativePath?1:0);
   if(path.some(part=>ignored.has(part)))continue;
   const name=path.join('/');
   const entry={file,path:name,blocks:[]};
   next.set(name,entry);
   if(!/\.(c|h)$/i.test(name))continue;
   if(file.size>maxSourceBytes||bytes+file.size>maxIndexedBytes){omitted++;continue;}
   bytes+=file.size;
   try{
    entry.blocks=parseFunctions(await file.text(),name);
    if(version!==sourceVersion)return;
    indexed++;
   }catch{omitted++;}
   for(const block of entry.blocks){
    if(!byName.has(block.name))byName.set(block.name,[]);
    byName.get(block.name).push(block);
   }
  }
  if(version!==sourceVersion)return;
  files=new Map([...next].sort(([a],[b])=>a.localeCompare(b)));
  functionsByName=byName;
  const rootDistrict=path=>path.includes('/')?path.split('/')[0]+'/':path;
  const districtLinks=new Map();
  for(const [path,file] of files){
   const from=rootDistrict(path);
   for(const block of file.blocks){
    for(const call of outgoing(block)){
     if(!call.target)continue;
     const to=rootDistrict(call.target.path);
     if(from===to)continue;
     const key=JSON.stringify([from,to]);
     districtLinks.set(key,(districtLinks.get(key)||0)+1);
    }
   }
  }
  const overview=[...districtLinks].sort((a,b)=>b[1]-a[1])
   .slice(0,18).map(([key])=>JSON.parse(key));
  repositoryCity.load(files,path=>{
   $('repo-filter').value='';
   refreshFileList(path);
  },overview);
  status().textContent=(label?label+' · ':'')+files.size+' archivos · '+indexed+' fuentes C indexadas'+(omitted?' · '+omitted+' fuentes omitidas por tamaño o lectura':'');
  $('repo-workspace').hidden=!files.size;
  $('repo-filter').value='';
  refreshFileList([...files.keys()].find(path=>files.get(path).blocks.length));
 }

 $('repo-folder').onchange=event=>{
  const chosen=[...event.target.files];
  if(chosen.length)indexFiles(chosen,++sourceVersion);
 };

 $('repo-github').onsubmit=async event=>{
  event.preventDefault();
  const version=++sourceVersion, url=$('repo-url').value.trim();
  status().textContent='Descargando el repositorio desde GitHub…';
  try{
   const response=await fetch('/github',{
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({url})
   });
   const result=await response.json().catch(()=>null);
   if(!response.ok||!result){
    throw new Error(result?.error||'Inicia o reinicia servidor.py para cargar desde GitHub.');
   }
   if(version!==sourceVersion)return;
   const sources=result.files.map(file=>({
    name:file.path,
    size:file.size,
    text:async()=>{
     if(file.source===null)throw new Error('Archivo fuera del presupuesto de lectura o no textual.');
     return file.source;
    }
   }));
   await indexFiles(sources,version,result.repository);
  }catch(error){
   if(version===sourceVersion)status().textContent=location.protocol==='file:'
    ?'Abre Topicos_DOC desde servidor.py para cargar repositorios de GitHub.'
    :error.message;
  }
 };

 const builtins=Object.entries(CASOS).map(([name,trace])=>({name,trace,source:normalizeCode(trace.code)}));
 traces=builtins;
 $('repo-trace').onchange=async event=>{
  const [file]=event.target.files;
  traces=builtins;
  if(!file){selectFile($('repo-blocks').value);return;}
  try{
   if(file.size>maxSourceBytes)throw Error();
   const content=(await file.text()).trim().replace(/^const CASOS =\s*/,'').replace(/;$/,'');
   const parsed=JSON.parse(content);
   const items=parsed?.code ? [[file.name,parsed]] : Object.entries(parsed);
   const validated=items.map(([name,trace])=>{
    if(!validTrace(trace))throw Error();
    return {name,trace,source:normalizeCode(trace.code)};
   });
   if(!validated.length)throw Error();
   traces=[...validated,...builtins];
   status().textContent='Trazas cargadas: '+validated.length+'. Se vinculan por coincidencia del código fuente.';
  }catch{
   status().textContent='Traza inválida. Selecciona un trazas.js generado por el laboratorio o su JSON equivalente.';
  }
  selectFile($('repo-blocks').value);
 };

 function validTrace(trace){
  const shapeValid=Array.isArray(trace?.code)&&trace.code.every(line=>typeof line==='string')&&
   Array.isArray(trace.steps)&&trace.steps.length>0&&trace.steps.length<=1000&&
   trace.steps.every((e,i)=>e?.step===i+1&&Number.isInteger(e.line)&&e.line>0&&e.line<=trace.code.length&&
    typeof e.object==='string'&&['write','enter','leave','free'].includes(e.action)&&
    (e.action!=='write'||((Number.isFinite(e.value)||typeof e.value==='string')&&
      Number.isInteger(e.bytes)&&e.bytes>0&&(!e.region||['stack','heap','data','bss'].includes(e.region))))&&
    (!e.allocation||(typeof e.allocation.object==='string'&&Number.isInteger(e.allocation.bytes)&&e.allocation.bytes>0))&&
    (e.action!=='leave'||(Array.isArray(e.expired)&&e.expired.every(name=>typeof name==='string')))&&
    Array.isArray(e.reads)&&e.reads.length<=24&&e.reads.every(r=>typeof r?.expr==='string'&&typeof r.object==='string'&&
     Number.isInteger(r.producer)&&r.producer>0&&r.producer<e.step));
  if(!shapeValid)return false;
  const frames=['main'], regions=new Map();
  for(const event of trace.steps){
   if(event.reads.some(read=>trace.steps[read.producer-1].action!=='write'))return false;
   if(event.action==='enter'){
    frames.push(event.object);
   }else if(event.action==='leave'){
    if(frames.length===1||frames.pop()!==event.object)return false;
    for(const name of event.expired)regions.delete(name);
   }else if(event.action==='free'){
    if(regions.get(event.object)!=='heap')return false;
    regions.delete(event.object);
   }else{
    if(event.allocation)regions.set(event.allocation.object,'heap');
    if(!regions.has(event.object))regions.set(event.object,event.region||'stack');
   }
  }
  return frames.length===1;
 }

 $('repo-files').onchange=()=>selectFile();
 $('repo-filter').oninput=()=>refreshFileList($('repo-files').value);
 $('repo-memory').onclick=()=>{
  if(activeTrace){
   if($('example').value!=='repository')$('repo-blocks').onchange();
   $('lab').scrollIntoView({block:'start'});
  }
 };
 $('repo-export').onclick=()=>{
  const entry=files.get($('repo-files').value);
  if(!entry)return;
  const scope=entry.blocks.filter(b=>!$('repo-blocks').value||String(b.start)===$('repo-blocks').value);
  const evidence=scope.flatMap(b=>outgoing(b).map(e=>({desde:b.name,linea:e.line,llamada:e.name,archivoDestino:e.target?.path??null})));
  const report={archivo:entry.path,explicacion:$('repo-notes').value,llamadasCandidatas:evidence};
  const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
  const link=document.createElement('a');
  link.href=url;
  link.download='explicacion-repositorio.json';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
})();
