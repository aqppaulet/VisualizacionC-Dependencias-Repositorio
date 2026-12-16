'use strict';
const repositoryCity = (() => {
 const perPage = 15;
 const buildings = $('city-buildings');
 const canvas = $('city-canvas');
 const ctx = canvas.getContext('2d');
 let tree = new Map(), directory = '', page = 0;
 let selected = '', targets = [], overview = [], chooseFile;
 let zoom = 1, pan = [0, 0], drag = null, hitFaces = [];

 const materials = {
  ground: ['#203a48','#132631','#172d39'],
  base: ['#b1c8cc','#4d6671','#667f8a'],
  folder: ['#41967c','#225a53','#297669'],
  inner: ['#6eaa77','#356952','#50845e'],
  file: ['#528fae','#204762','#346784'],
  selected: ['#e4ac5d','#885c31','#af7739']
 };
 const sortedEntries = path => [...(tree.get(path)?.values() || [])]
  .sort((a,b) => Number(b.folder)-Number(a.folder) || a.name.localeCompare(b.name));

 function visiblePath(path) {
  if(!path.startsWith(directory)) {
   const parts = path.split('/');
   return parts.length > 1 ? parts[0]+'/' : path;
  }
  const relative = path.slice(directory.length);
  return relative.includes('/') ? directory+relative.split('/')[0]+'/' : path;
 }

 function polygon(points, fill, stroke) {
  ctx.beginPath();
  points.forEach(([x,y],index) => index ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.closePath();
  if(fill){ctx.fillStyle=fill;ctx.fill();}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=.65;ctx.stroke();}
 }

 function prism(project,x,y,w,d,bottom,top,material,entry) {
  const plane = h => [project(x,y,h),project(x+w,y,h),project(x+w,y+d,h),project(x,y+d,h)];
  const upper = plane(top), lower = plane(bottom);
  const faces = [[upper[1],lower[1],lower[2],upper[2]], [upper[2],lower[2],lower[3],upper[3]],upper];
  faces.forEach((face,i) => {
   polygon(face,material[[1,2,0][i]],'#17303d');
   if(entry)hitFaces.push({face,entry});
  });
 }

 function arrows(origin,destination,featured) {
  const [x,y]=origin,[tx,ty]=destination;
  if(Math.hypot(tx-x,ty-y)<12)return;
  const lift=Math.min(y,ty)-Math.max(20,Math.min(75,Math.abs(tx-x)*.25));
  ctx.strokeStyle=ctx.fillStyle=featured?'#ffcb77':'#89dbdf';
  ctx.globalAlpha=featured?.98:.55;
  ctx.lineWidth=featured?2.5:1.4;
  ctx.beginPath();
  ctx.moveTo(x,y);
  ctx.bezierCurveTo(x,lift,tx,lift,tx,ty-3);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(tx,ty+2);
  ctx.lineTo(tx-4,ty-7);
  ctx.lineTo(tx+4,ty-7);
  ctx.fill();
  ctx.globalAlpha=1;
 }

 function activate(entry) {
  if(entry.folder){
   directory=entry.path;
   page=0;
   resetCamera();
   buildings.firstElementChild?.focus({preventScroll:true});
  }else{
   chooseFile(entry.path);
  }
 }

 function render(focusPath) {
  const entries=sortedEntries(directory);
  const pages=Math.max(1,Math.ceil(entries.length/perPage));
  page=Math.min(page,pages-1);
  $('city-path').textContent=directory||'Raíz';
  $('city-page').textContent=pages>1?'Página '+(page+1)+' de '+pages:'';
  $('city-up').disabled=!directory;
  $('city-prev').disabled=page===0;
  $('city-next').disabled=page+1>=pages;
  $('city-selection').textContent=selected
   ? selected+' · '+targets.length+(targets.length===1?' archivo de destino identificado.':' archivos de destino identificados.')
   : 'Selecciona un edificio para abrir su archivo.';

  const nearby=entries.slice(page*perPage,(page+1)*perPage);
  const outside=directory ? [...new Set(targets.filter(path=>!path.startsWith(directory)).map(visiblePath))]
   .slice(0,4).flatMap(path=>tree.get('').has(path)?[{...tree.get('').get(path),name:'/'+path}]:[]) : [];
  const districts=[...nearby,...outside];
  const width=canvas.clientWidth, height=canvas.clientHeight;
  if(!width||!height)return;
  const resolution=window.devicePixelRatio||1;
  canvas.width=Math.round(width*resolution);
  canvas.height=Math.round(height*resolution);
  ctx.scale(resolution,resolution);
  hitFaces=[];
  const columns=Math.min(4,Math.max(2,Math.ceil(Math.sqrt(districts.length))));
  const rows=Math.max(2,Math.ceil(districts.length/columns));
  const spacing=101, size=82;
  const extentX=columns*spacing, extentY=rows*spacing;
  const fit=Math.min(width/(extentX*.83+extentY*.67+30),height/(extentX*.35+extentY*.47+90));
  const scale=fit*zoom;
  const project=(x,y,z)=>[
   width/2+pan[0]+((x-extentX/2)*.83-(y-extentY/2)*.67)*scale,
   height/2+pan[1]+((x-extentX/2)*.35+(y-extentY/2)*.47-z+18)*scale
  ];

  prism(project,3,3,extentX-6,extentY-6,-9,0,materials.ground);
  for(let x=spacing;x<extentX;x+=spacing){
   polygon([project(x-2,4,0),project(x+2,4,0),project(x+2,extentY-4,0),project(x-2,extentY-4,0)],'#294758');
  }
  for(let y=spacing;y<extentY;y+=spacing){
   polygon([project(4,y-2,0),project(extentX-4,y-2,0),project(extentX-4,y+2,0),project(4,y+2,0)],'#294758');
  }

  const scene=districts.map((entry,i)=>({entry,x:(i%columns)*spacing+9,y:Math.floor(i/columns)*spacing+9}))
   .sort((a,b)=>a.x+a.y-b.x-b.y);
  const ports=new Map(), labels=[];
  for(const {entry,x,y} of scene){
   const highlighted=visiblePath(selected)===entry.path;
   prism(project,x,y,size,size,0,5,highlighted?materials.selected:materials.base,entry);
   let top=8;
   if(entry.folder){
    prism(project,x+4,y+4,74,72,5,12,materials.folder,entry);
    const children=sortedEntries(entry.path).slice(0,6);
    prism(project,x+9,y+8,63,57,12,19,materials.inner,entry);
    const terrace=children.some(child=>child.folder)?24:19;
    if(terrace>19)prism(project,x+12,y+11,56,50,19,terrace,materials.folder,entry);
    top=terrace;
    for(const [i,child] of children.entries()){
     const bx=x+16+(i%3)*17, by=y+15+Math.floor(i/3)*22;
     const h=child.folder?10:Math.min(30,8+Math.log2(child.functions+1)*6);
     prism(project,bx,by,12,15,terrace,terrace+h,child.folder?materials.inner:materials.file,entry);
     top=Math.max(top,terrace+h);
    }
   }else{
    top=Math.min(62,14+Math.log2(entry.functions+1)*9);
    prism(project,x+18,y+16,44,42,5,top,highlighted?materials.selected:materials.file,entry);
   }
   ports.set(entry.path,project(x+40,y+37,top));
   labels.push({entry,point:project(x+55,y+76,7)});
  }
  if(!directory){
   for(const [from,to] of overview){
    if(ports.has(from)&&ports.has(to))arrows(ports.get(from),ports.get(to),false);
   }
  }
  const origin=ports.get(visiblePath(selected));
  if(origin){
   for(const target of [...new Set(targets.map(visiblePath))].slice(0,15)){
    if(target!==visiblePath(selected)&&ports.has(target))arrows(origin,ports.get(target),true);
   }
  }

  buildings.replaceChildren();
  for(const {entry,point:[x,y]} of labels){
   const button=element('button',entry.name);
   button.type='button';
   button.className='city-building';
   button.dataset.path=entry.path;
   button.dataset.kind=entry.folder?'carpeta':'archivo';
   button.style.left=x+'px';
   button.style.top=y+'px';
   button.title=entry.path+' · '+(entry.folder?entry.files+' archivos':entry.functions+' funciones');
   button.setAttribute('aria-pressed',String(entry.path===selected));
   button.onclick=()=>activate(entry);
   buildings.append(button);
   if(entry.path===focusPath)button.focus({preventScroll:true});
  }
 }

 function resetCamera(){zoom=1;pan=[0,0];render();}
 function changeZoom(amount){zoom=Math.max(.65,Math.min(2.7,zoom*amount));render();}

 $('city-up').onclick=()=>{
  directory=directory.slice(0,-1).split('/').slice(0,-1).join('/');
  if(directory)directory+='/';
  page=0;
  resetCamera();
 };
 $('city-prev').onclick=()=>{page--;resetCamera();};
 $('city-next').onclick=()=>{page++;resetCamera();};
 $('city-in').onclick=()=>changeZoom(1.2);
 $('city-out').onclick=()=>changeZoom(1/1.2);
 $('city-reset').onclick=resetCamera;
 new ResizeObserver(()=>render()).observe(canvas);
 canvas.style.touchAction='none';
 canvas.addEventListener('pointerdown',event=>{
  if(event.button!==0)return;
  drag={x:event.clientX,y:event.clientY,pan:[...pan]};
  canvas.setPointerCapture(event.pointerId);
 });
 canvas.addEventListener('pointermove',event=>{
  if(!drag)return;
  const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
  if(!drag.moved&&Math.hypot(dx,dy)<5)return;
  drag.moved=true;
  pan=[drag.pan[0]+dx,drag.pan[1]+dy];
  render();
 });
 canvas.addEventListener('pointercancel',()=>{drag=null;});
 canvas.addEventListener('pointerup',event=>{
  if(!drag)return;
  const moved=drag.moved;
  drag=null;
  if(moved)return;
  const rect=canvas.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top;
  const hit=hitFaces.findLast(({face})=>{
   const path=new Path2D();
   face.forEach(([px,py],i)=>i?path.lineTo(px,py):path.moveTo(px,py));
   path.closePath();
   return ctx.isPointInPath(path,x*(window.devicePixelRatio||1),y*(window.devicePixelRatio||1));
  });
  if(hit)activate(hit.entry);
 });

 return {
  load(files,onChoose,connections=[]){
   chooseFile=onChoose;
   overview=connections;
   tree=new Map([['',new Map()]]);
   directory='';page=0;selected='';targets=[];
   for(const [path,file] of files){
    let parent='';
    const segments=path.split('/');
    for(const name of segments.slice(0,-1)){
     const child=parent+name+'/';
     const siblings=tree.get(parent);
     if(!siblings.has(child)){
      siblings.set(child,{name,path:child,folder:true,files:0});
      tree.set(child,new Map());
     }
     siblings.get(child).files++;
     parent=child;
    }
    tree.get(parent).set(path,{name:segments.at(-1),path,folder:false,functions:file.blocks.length});
   }
   resetCamera();
  },
  select(path,related){
   selected=path;
   targets=[...new Set(related)].filter(target=>target!==selected);
   const current=buildings.querySelector(':focus')?.dataset.path;
   render(current);
  }
 };
})();
