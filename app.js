'use strict';
const $=id=>document.getElementById(id);
const fixed=new URLSearchParams(location.search).get('grupo');
if(['A','B','C'].includes(fixed)){ $('cond').value=fixed; $('cond').disabled=true; }
let step=0, phase='explorar', revision=0, pending=false;
const session={version:'1.0',id:crypto.randomUUID?.() || String(Date.now()),events:[],answers:{}};
const now=()=>new Date().toISOString();
const log=(action,extra={})=>session.events.push({time:now(),action,phase,group:$('cond').value,example:$('example').value,step,...extra});
const element=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e;};
let repositoryTrace=null;
const current=()=>$('example').value==='repository' ? repositoryTrace.trace : CASOS[$('example').value];
function showRepositorySelection(path,source,startLine,block,trace,selectedStep){
 repositoryTrace={trace:trace||{code:source||[],steps:[]},startLine:trace?1:startLine,hasTrace:Boolean(trace)};
 const select=$('example');
 let option=select.querySelector('option[value="repository"]');
 if(!option){option=new Option('Traza del repositorio','repository');select.add(option);}
 option.textContent=block?path+' · '+block+'()':path;
 select.value='repository';
 step=selectedStep||0;
 render();
}
function memory(){
 const objects=new Map(), frames=['main'];
 const bases={stack:0x7ff0,heap:0x2000,data:0x1000,bss:0x1800};
 function add(name, region, bytes, birth, value){
  objects.set(name,{region,bytes,value,frame:frames.at(-1),
   address:'0x'+(bases[region]+(region==='stack'?-1:1)*birth*16).toString(16)});
 }
 function invalidate(name){
  for(const [key,item] of objects){
   if(item.value==='&'+name)objects.set(key,{...item,value:'Indeterminado'});
  }
 }
 for(const e of current().steps.slice(0,step)){
  if(e.action==='enter'){
   frames.push(e.object);
  }else if(e.action==='leave'){
   frames.pop();
   for(const name of e.expired){objects.delete(name);invalidate(name);}
  }else if(e.action==='free'){
   objects.set(e.object,{...objects.get(e.object),value:'Liberado',writer:null,freed:true});
   invalidate(e.object);
  }else{
   if(e.allocation)add(e.allocation.object,'heap',e.allocation.bytes,e.step,'Sin inicializar');
   if(!objects.has(e.object))add(e.object,e.region||'stack',e.bytes,e.step,e.value);
   objects.set(e.object,{...objects.get(e.object),value:e.value,writer:e.step});
  }
 }
 return {objects,frames};
}
let pointerLinks=[];
function drawMemoryLinks(){
 const canvas=$('memory-links'), area=$('mem').getBoundingClientRect();
 const scale=window.devicePixelRatio||1;
 canvas.width=Math.round(area.width*scale);
 canvas.height=Math.round(area.height*scale);
 if(!area.width||!area.height)return;
 const ctx=canvas.getContext('2d');
 ctx.scale(scale,scale);
 for(const [index,[from,to]] of pointerLinks.entries()){
  const a=from.getBoundingClientRect(), b=to.getBoundingClientRect();
  const ax=a.right-area.left, ay=a.top+a.height/2-area.top;
  const bx=b.right-area.left, by=b.top+b.height/2-area.top;
  const lane=area.width-9-index*10;
  ctx.strokeStyle=ctx.fillStyle=['#1a6281','#7846a0','#955817'][index%3];
  ctx.lineWidth=2;
  ctx.beginPath();
  ctx.moveTo(ax,ay);
  ctx.lineTo(lane,ay);
  ctx.lineTo(lane,by);
  ctx.lineTo(bx+2,by);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bx+1,by);
  ctx.lineTo(bx+8,by-4);
  ctx.lineTo(bx+8,by+4);
  ctx.fill();
 }
}
function renderMemory(snapshot,event){
 const {objects,frames}=snapshot;
 const destinations=new Map();
 for(const region of ['stack','heap','data','bss'])$(region+'-memory').replaceChildren();
 const containers=new Map();
 for(const frame of [...frames].reverse()){
  const panel=document.createElement('div');
  panel.className='memory-frame';
  panel.append(element('strong',frame+'()'));
  $('stack-memory').append(panel);
  containers.set(frame,panel);
 }
 for(const [name,item] of objects){
  const cell=document.createElement('div');
  cell.className='memory-cell';
  cell.classList.toggle('is-changed',event?.object===name||event?.allocation?.object===name);
  cell.classList.toggle('is-freed',Boolean(item.freed));
  cell.classList.toggle('is-dangling',item.value==='Indeterminado');
  cell.append(element('code',name),element('code',String(item.value)),
   element('small',item.address+' · '+item.bytes+' bytes'));
  (item.region==='stack'?containers.get(item.frame):$(item.region+'-memory')).append(cell);
  destinations.set(name,cell);
 }
 for(const panel of containers.values()){
  if(panel.childElementCount===1)panel.append(element('small','Sin variables registradas'));
 }
 const empty={heap:'Sin reservas registradas',data:'Sin objetos registrados',bss:'Sin objetos registrados'};
 for(const [region,message] of Object.entries(empty)){
  const panel=$(region+'-memory');
  if(!panel.childElementCount)panel.append(element('small',message));
 }
 const functions=new Set(['main',...current().steps.filter(e=>e.action==='enter').map(e=>e.object)]);
 $('text-memory').textContent=[...functions].map(name=>name+'()').join(' · ');
 $('memory-event').textContent=event?.action==='leave'
  ? 'Retorna '+event.object+'(). Su marco desaparece y la reserva sigue en el heap.'
  : event?.action==='enter'?'Entra '+event.object+'(). Se agrega un marco al stack.'
  : event?.action==='free'?'free() libera el bloque. Los punteros que lo referenciaban quedan indeterminados.'
  : event?.allocation?'malloc() reserva un bloque en el heap.':'';
 pointerLinks=[];
 for(const [name,item] of objects){
  if(typeof item.value==='string'&&item.value.startsWith('&')){
   const target=destinations.get(item.value.slice(1));
   if(target)pointerLinks.push([destinations.get(name),target]);
  }
 }
 drawMemoryLinks();
}
new ResizeObserver(drawMemoryLinks).observe($('mem'));
function drawGraph(){
 const graph=$('graph');graph.replaceChildren();
 const writer=memory().objects.get($('obj').value)?.writer;
 if(!writer){graph.textContent='Avanza hasta una escritura para rastrear su valor.';return;}
 let nodes=0;
 const visit=i=>{
  if(nodes++>=180)return element('li','Continúa desde un paso anterior para ver más dependencias.');
  const ev=current().steps[i-1],li=document.createElement('li');
  const jump=element('button','L'+ev.line+' · '+ev.object+' = '+ev.value);
  jump.onclick=()=>{step=i;log('ir_a_escritura');render();};li.append(jump);
  if(ev.reads.length){const list=document.createElement('ul');for(const r of ev.reads){
   const child=visit(r.producer);child.prepend(document.createTextNode('Leyó '+r.expr+' ('+r.object+') ← '));list.append(child);
  }li.append(list);}return li;
 };
 const ul=document.createElement('ul');ul.append(visit(writer));graph.append(ul);
}
function render(){
 revision++;$('hint').textContent='';$('reason').value='';
 const c=current(),e=c.steps[step-1],group=$('cond').value;
 const external=$('example').value==='repository';
 const missingTrace=external&&!repositoryTrace.hasTrace;
 const firstLine=external?repositoryTrace.startLine:1;
 $('desc').textContent={A:'Código y memoria',B:'Código, memoria y dependencias',C:'Código, memoria, dependencias y tutor LLM'}[group];
 $('progress').textContent=missingTrace?'Sin traza de ejecución':'Paso '+step+' de '+c.steps.length;
 $('prev').disabled=!step;$('next').disabled=step===c.steps.length;
 $('code').replaceChildren(...c.code.map((line,i)=>{const s=element('span',String(i+firstLine).padStart(2)+'  '+line);if(i+firstLine===e?.line)s.className='current';return s;}));
 if(!c.code.length)$('code').textContent='No hay código disponible para esta selección.';
 $('memory-unavailable').hidden=!missingTrace;
 $('memory-key').hidden=missingTrace;
 $('mem').hidden=missingTrace;
 $('memory-event').hidden=missingTrace;
 const snapshot=memory();
 if(!missingTrace)renderMemory(snapshot,e);
 $('obj').replaceChildren();
 for(const [name,item] of snapshot.objects){
  if(item.writer&&item.value!=='Indeterminado')$('obj').append(new Option(name,name));
 }
 if(e?.action==='write')$('obj').value=e.object;
 $('deps').hidden=group==='A'||missingTrace;
 $('tutor').hidden=group!=='C'||external;
 $('ask').disabled=!e||pending||external;
 if(!$('deps').hidden)drawGraph();
}
$('obj').onchange=()=>{log('seleccionar',{object:$('obj').value});drawGraph();};
$('prev').onclick=()=>{step--;log('anterior');render();};$('next').onclick=()=>{step++;log('siguiente');render();};
$('example').onchange=()=>{step=0;log('ejercicio');render();};$('cond').onchange=()=>{log('condicion');render();};
$('ask').onclick=async()=>{
 const token=revision,req={exercise:$('example').value,step,answer:$('reason').value};
 pending=true;$('ask').disabled=true;$('hint').textContent='Consultando el tutor…';
 try{const res=await fetch('/pista',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(req)});
 if(!res.ok)throw Error();const data=await res.json();if(token===revision){$('hint').textContent=data.hint;log('pista',{model:data.model,hint:data.hint});}}
 catch{if(token===revision){$('hint').textContent='Tutor no disponible. Comprueba que el servidor y el modelo local estén activos.';log('tutor_no_disponible');}}
 finally{pending=false;$('ask').disabled=!step;}
};
const tasks={pre:['int a = 2;','int *p = &a;','int *r = p;','*r = 8;','int resultado = *p + 1;'],post:['int b = 4;','int *r = &b;','int *p = r;','int otra = 6;','*r = 11;','int resultado = *p - 3;']};
function exam(id){phase=id;revision++;$('repository').hidden=true;$('lab').hidden=true;$('exam').hidden=false;$('study').hidden=true;$('finish').hidden=true;$('cond').disabled=true;$('phase').textContent=id==='pre'?'Prueba inicial sin ayuda':'Prueba final sin ayuda';$('task').textContent=tasks[id].map((t,i)=>(i+1)+'  '+t).join('\n');$('answers').reset();log('inicio_prueba');}
$('study').onclick=()=>{session.priorExploration=step!==0||session.events.some(e=>e.action==='siguiente');exam('pre');};
$('finish').onclick=()=>exam('post');
$('answers').onsubmit=ev=>{ev.preventDefault();session.answers[phase]={value:Number($('value').value),line:Number($('line').value),explanation:$('why').value,time:now()};log('envio_prueba');$('exam').hidden=true;
 if(phase==='pre'){phase='practica';step=0;$('example').querySelector('option[value="repository"]')?.remove();$('example').value='alias';$('lab').hidden=false;$('finish').hidden=false;render();}else{phase='completo';$('message').textContent='Prueba completada. Descarga el registro para conservar las respuestas.';$('repository').hidden=true;}
};
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({...session,group:$('cond').value,phase},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='sesion-'+session.id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
log('inicio');render();
