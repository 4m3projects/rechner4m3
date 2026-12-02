"use strict";
const parser = typeof module === "undefined" ? compile : require("./rechner.js").compile;
function parseFunction(text, fallback="f", degrees=false){
 const left=text.match(/^\s*(?:([a-z][a-z0-9_]*)\s*\(\s*x\s*\)|(y))\s*=\s*/i);
 const expr=left ? text.slice(left[0].length) : text;
 if(/\bans\b/i.test(expr))throw Error("Verwende x anstelle von Ans.");
 if(/^\s*[·×*]/u.test(expr))throw Error("Eine Multiplikation braucht links einen Wert. Für x wähle die Taste „x“, nicht „·“.");
 const formula=parser(expr.replace(/·/g,"*"),{variable:true});
 return {name:left?.[1]||left?.[2]||fallback,expr,fn:x=>{
  try{return formula({x,degrees});}catch{return NaN;}
 }};
}
function findRoots(fn,min,max,{samples=720,limit=30}={}){
 const step=(max-min)/samples,points=[];
 if(!Number.isFinite(step)||step<=0)return {points,constantZero:false};
 const values=Array.from({length:samples+1},(_,i)=>fn(min+i*step));
 if(values.every(v=>Number.isFinite(v)&&v===0))return {points,constantZero:true};
 const add=x=>{if(points.length<limit&&!points.some(p=>Math.abs(p-x)<step*1e-3))points.push(x);};
 for(let i=0;i<=samples&&points.length<limit;i++){
  const x=min+i*step,v=values[i];
  if(v===0 && (i===0||values[i-1]!==0) && (i===samples||values[i+1]!==0))add(x);
  if(i===samples)continue;
  const w=values[i+1],finite=Number.isFinite(v),nextFinite=Number.isFinite(w);
  if(finite!==nextFinite){
   // Locate the nearest representable in-domain point without treating a limit at a hole as a zero.
   const xNext=min+(i+1)*step;
   let defined=finite?x:xNext,undefinedX=finite?xNext:x;
   for(let j=0;j<64;j++){
    const c=defined+(undefinedX-defined)/2;
    if(c===defined||c===undefinedX)break;
    if(Number.isFinite(fn(c)))defined=c;else undefinedX=c;
   }
   if(fn(defined)===0)add(defined);
   continue;
  }
  if(!finite)continue;
  const scale=Math.min(Math.abs(v),Math.abs(w));
  if(v!==0&&w!==0&&(v<0)!==(w<0)){
   let a=x,b=x+step,fa=v,valid=true;
   for(let j=0;j<42;j++){const c=(a+b)/2,fc=fn(c);if(!Number.isFinite(fc)){valid=false;break;}if(fc===0){a=b=c;break;}if((fc<0)===(fa<0)){a=c;fa=fc;}else b=c;}
   const mid=(a+b)/2,delta=Math.abs(fn(mid));
   if(valid&&Number.isFinite(delta)&&delta<scale*1e-3+1e-10)add(mid);
  }
  if(i>0&&i<samples&&v!==0&&Number.isFinite(values[i-1])&&Math.abs(v)<=Math.abs(w)&&Math.abs(v)<Math.abs(values[i-1])&&(v<0)===(w<0)&&(v<0)===(values[i-1]<0)){
   let a=x-step,b=x+step;
   // A tiny positive minimum is not evidence of contact. Require a zero at working precision.
   for(let j=0;j<96;j++){
    const c=a+(b-a)/3,d=b-(b-a)/3,fc=fn(c),fd=fn(d);
    if(fc===0||fd===0){a=b=fc===0?c:d;break;}
    if(c===a||d===b||c>=d)break;
    if(Math.abs(fc)<Math.abs(fd))b=d;else a=c;
   }
   const zero=[a,a+(b-a)/2,b].find(p=>fn(p)===0);
   if(zero!==undefined)add(zero);
  }
 }
 return {points:points.sort((a,b)=>a-b),constantZero:false};
}
const GRAPH_MAX_ROWS=8, FORMULA_MAX=160;
function graphState(data){
 return data&&Array.isArray(data.rows)&&data.rows.length>0&&data.rows.length<=GRAPH_MAX_ROWS&&data.rows.every(v=>typeof v==="string"&&v.length<=FORMULA_MAX)&&typeof data.degrees==="boolean"
  ? {rows:[...data.rows],degrees:data.degrees} : null;
}
function sharedGraph(hash){
 if(typeof hash!=="string"||hash.length>16000)return null;
 try{const data=new URLSearchParams(hash.replace(/^#/,"")).get("funktionen");return data===null?null:graphState(JSON.parse(data));}catch{return null;}
}
function graphLink(url,rows,degrees){
 const u=new URL(url);
 u.search="";
 u.hash=new URLSearchParams({funktionen:JSON.stringify({rows,degrees})}).toString();
 return u.href;
}
function keyEdit(value,start,end,key,arg){
 const result=(text,caret)=>({value:text,start:caret,end:caret});
 if(key==="left"||key==="right"){const p=start===end?Math.max(0,Math.min(value.length,start+(key==="left"?-1:1))):key==="left"?start:end;return result(value,p);}
 if(key==="clear")return result("",0);
 let insert=arg??"",offset=insert.length;
 if(key==="back"){
  if(start===end){
   if(!start)return result(value,0);
   start--;
  }
 }else if(key==="wrap"){
  const selection=value.slice(start,end);
  insert=arg+"("+selection+")";
  offset=selection?insert.length:arg.length+1;
 }
 const next=value.slice(0,start)+insert+value.slice(end);
 return next.length<=FORMULA_MAX?result(next,start+offset):{value,start,end};
}
// Keep the old world point under the new screen position, even while pinching and moving.
function zoomViewAt(view,w,h,factor,from,to=from){
 const zoom=Math.max(.02,Math.min(300,view.zoom*factor));
 const scale=Math.max(1,Math.min(w,h))*view.zoom/20,newScale=scale*zoom/view.zoom;
 const cx=w/2,cy=h/2;
 return {zoom,x:view.x+(from.x-cx)/scale-(to.x-cx)/newScale,
  y:view.y-(from.y-cy)/scale+(to.y-cy)/newScale};
}
if(typeof module!=="undefined")module.exports={parseFunction,findRoots,graphState,sharedGraph,graphLink,keyEdit,zoomViewAt};
if(typeof document!=="undefined"&&document.querySelector("#graph-canvas")){
 const $=s=>document.querySelector(s),el=(tag,cls)=>Object.assign(document.createElement(tag),cls?{className:cls}:{});
 const canvas=$("#graph-canvas"),ctx=canvas.getContext("2d"),panel=$("#function-panel"),list=$("#function-list"),points=$("#point-list"),add=$("#add-function"),angles=$("#angle-mode");
 const colors=["#83eccf","#ffc37d","#aebeff","#ff9bb5","#e5e389","#9cdbff","#ddbaff","#ffb5a9"],names=["f","g","h","p","q","r","s","t"],key="rechner4m3.graph.v1";
 let rows,degrees,shared,activeInput=null,textKeyboard=false;
 const sharedNote=$("#shared-graph-note");
 const touchMode=window.matchMedia("(pointer: coarse)");
 function readGraph(){
  shared=sharedGraph(location.hash);
  let state=shared;
  if(!state)try{state=graphState(JSON.parse(localStorage.getItem(key)));}catch{}
  ({rows,degrees}=state??{rows:["x^2","2x + 3"],degrees:false});
  sharedNote.hidden=!shared;
 }
 readGraph();
 const touchPoints=new Map();
 let view={x:0,y:0,zoom:1},fns=[],marks=[],selected=null,drag=null,job,timer;
 const graphFormat=new Intl.NumberFormat("de-DE",{maximumSignificantDigits:6,useGrouping:false});
 const num=x=>Math.abs(x)<1e-7?"0":graphFormat.format(x);
 const save=()=>{
  if(!shared)try{localStorage.setItem(key,JSON.stringify({rows,degrees}));}catch{}
 };
 const pad=el("div","graph-keypad"),padHead=el("div","graph-pad-head"),padTitle=el("span"),native=el("button"),closePad=el("button");
 pad.id="graph-keypad";pad.setAttribute("role","group");pad.setAttribute("aria-label","Mathematische Tastatur");
 padTitle.textContent="Mathe-Tastatur";native.type=closePad.type="button";closePad.textContent="Schließen";
 padHead.append(padTitle,native,closePad);pad.append(padHead);
 const basic=[
  ["x","insert","x","Variable x"],["x²","insert","²","Quadrieren"],["xʸ","wrap","^","Potenz"],["C","clear","","Funktion leeren"],["⌫","back","","Zeichen löschen"],
  ["7"],["8"],["9"],["÷","insert","÷","Geteilt"],["←","left","","Cursor nach links"],
  ["4"],["5"],["6"],["·","insert","·","Mal"],["→","right","","Cursor nach rechts"],
  ["1"],["2"],["3"],["−","insert","−","Minus"],["(","insert","(","Klammer auf"],
  ["0","insert","0",null,true],[",","insert",",","Dezimalkomma"],["+","insert","+","Plus"],[")","insert",")","Klammer zu"]
 ];
 const scientific=[
  ["sin","wrap","sin","Sinus"],["cos","wrap","cos","Kosinus"],["tan","wrap","tan","Tangens"],["√","wrap","sqrt","Quadratwurzel"],["|x|","wrap","abs","Betrag"],
  ["ln","wrap","ln","Natürlicher Logarithmus"],["log","wrap","log","Zehnerlogarithmus"],["exp","wrap","exp","Exponentialfunktion"],["π","insert","π","Pi"],["e","insert","e","Eulersche Zahl"]
 ];
 function keyGroup(keys){
  const grid=el("div","graph-pad-keys");
  keys.forEach(([label,action="insert",arg=label,description,wide])=>{
   const b=el("button");b.type="button";b.textContent=label;b.dataset.mathKey=action;if(wide)b.classList.add("graph-pad-wide");if(description){b.setAttribute("aria-label",description);b.title=description;}
   b.addEventListener("click",()=>{
    if(!activeInput)return;
    const input=activeInput,{value,start,end}=keyEdit(input.value,input.selectionStart,input.selectionEnd,action,arg);
    const changed=value!==input.value;
    if(changed)input.value=value;
    input.setSelectionRange(start,end);
    if(changed)input.dispatchEvent(new Event("input",{bubbles:true}));
   });
   grid.append(b);
  });
  return grid;
 }
 pad.append(keyGroup(basic));
 const extra=el("details","graph-pad-extra"),extraTitle=el("summary");
 pad.append(keyGroup(scientific.slice(0,5)));
 extraTitle.textContent="Weitere Funktionen und Konstanten";extra.append(extraTitle,keyGroup(scientific.slice(5)));pad.append(extra);
 // Pointer taps keep the caret in the field; Tab still reaches the keypad buttons.
 pad.addEventListener("pointerdown",e=>{if(e.target.closest("[data-math-key]")&&document.activeElement===activeInput)e.preventDefault();});
 function setInputMode(){
  native.hidden=!touchMode.matches;
  native.textContent=textKeyboard?"Mathe statt Handy-Tastatur":"Handy-Tastatur";
  native.setAttribute("aria-pressed",String(textKeyboard));
  list.querySelectorAll("input").forEach(i=>i.inputMode=touchMode.matches&&!textKeyboard?"none":"text");
 }
 function openPad(input){
  if(activeInput!==input){activeInput=input;input.closest(".function-row").append(pad);}
  setInputMode();
 }
 function hidePad(keepFocus=false){
  if(keepFocus&&activeInput&&pad.contains(document.activeElement))activeInput.focus({preventScroll:true});
  activeInput=null;pad.remove();
 }
 native.addEventListener("click",()=>{
  if(!activeInput)return;
  textKeyboard=!textKeyboard;setInputMode();
  const input=activeInput;input.blur();input.focus({preventScroll:true});
 });
 closePad.addEventListener("click",()=>hidePad(true));
 if(typeof touchMode.addEventListener==="function")touchMode.addEventListener("change",setInputMode);
 list.addEventListener("keydown",e=>{if(e.key==="Escape"&&activeInput){e.preventDefault();hidePad(true);}});
 window.addEventListener("rechner4m3:share",e=>{
  if(!fns.length||rows.filter(v=>v.trim()).length!==fns.length){
   e.detail.error="Gib mindestens eine gültige Funktion ein und korrigiere fehlerhafte Felder.";return;
  }
  e.detail.url=graphLink(location.href,rows,degrees);
  e.detail.title="Funktionen · Rechner4M3";
 });
 $("#own-functions").addEventListener("click",e=>{
  e.preventDefault();const url=new URL(location.href);url.hash="";history.replaceState(null,"",url);readGraph();renderRows();$("#share-page").focus();
 });
 window.addEventListener("hashchange",()=>{readGraph();renderRows();});
 function compileRows(){
  fns=[];selected=null;
  [...list.children].forEach((row,i)=>{
   const error=row.querySelector(".row-error"),input=row.querySelector("input"),label=row.querySelector("label");
   label.textContent=names[i]+"(x)";error.textContent="";input.removeAttribute("aria-invalid");
   if(!rows[i].trim())return;
   try{const f=parseFunction(rows[i],names[i],degrees);f.color=colors[i];label.textContent=f.name==="y"?"y · "+names[i]+"(x)":f.name+"(x)";f.name=f.name==="y"?names[i]:f.name;fns.push(f);}
   catch(e){error.textContent=e.message;input.setAttribute("aria-invalid","true");}
  });
  angles.textContent=degrees?"DEG":"RAD";angles.setAttribute("aria-label",degrees?"Winkeleinheit: Grad":"Winkeleinheit: Bogenmaß");
  refresh();
 }
 function renderRows(focus=-1){
  hidePad();list.replaceChildren();
  rows.forEach((value,i)=>{
   const row=el("div","function-row"),input=el("input"),label=el("label"),remove=el("button","row-remove"),error=el("p","row-error");
   input.id="formula-"+i;label.htmlFor=input.id;error.id="formula-error-"+i;input.setAttribute("aria-describedby","function-help "+error.id);
   input.maxLength=FORMULA_MAX;input.inputMode=touchMode.matches&&!textKeyboard?"none":"text";input.value=value;input.placeholder="z. B. x^2";input.autocomplete="off";input.spellcheck=false;input.style.setProperty("--curve",colors[i]);
   remove.type="button";remove.textContent="×";remove.setAttribute("aria-label","Funktion "+(i+1)+" entfernen");remove.disabled=rows.length===1;
   input.addEventListener("focus",()=>openPad(input));input.addEventListener("click",()=>openPad(input));
   input.addEventListener("input",()=>{rows[i]=input.value;save();compileRows();});
   remove.addEventListener("click",()=>{rows.splice(i,1);save();renderRows(Math.min(i,rows.length-1));});
   row.append(label,input,remove,error);list.append(row);
  });
  add.disabled=rows.length>=GRAPH_MAX_ROWS;
  compileRows();
  if(focus>=0)list.children[focus]?.querySelector("input").focus();
 }
 function geometry(){
  const w=canvas.clientWidth,h=canvas.clientHeight,scale=Math.max(1,Math.min(w,h))*view.zoom/20;
  return {w,h,scale,minX:view.x-w/2/scale,maxX:view.x+w/2/scale,minY:view.y-h/2/scale,maxY:view.y+h/2/scale,sx:x=>w/2+(x-view.x)*scale,sy:y=>h/2-(y-view.y)*scale};
 }
 function draw(){
  const {w,h,scale,minX,maxX,minY,maxY,sx,sy}=geometry();
  if(w<1||h<1||!ctx)return;
  const dpr=Math.min(devicePixelRatio||1,2),bw=Math.round(w*dpr),bh=Math.round(h*dpr);
  if(canvas.width!==bw||canvas.height!==bh){canvas.width=bw;canvas.height=bh;}
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  const desired=65/scale,power=10**Math.floor(Math.log10(desired)),step=power*[1,2,5,10].find(n=>n*power>=desired);
  const line=(x,y,a,b,color,width=1)=>{ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke();};
  const axisX=Math.min(w-32,Math.max(4,sx(0))),axisY=Math.min(h-20,Math.max(4,sy(0)));
  ctx.font="11px system-ui";ctx.fillStyle="#a9bed1";
  for(let i=Math.ceil(minX/step);i*step<=maxX;i++){const x=i*step,j=sx(x);line(j,0,j,h,"#26394c");if(i)ctx.fillText(num(x),j+3,axisY+13);}
  for(let i=Math.ceil(minY/step);i*step<=maxY;i++){const y=i*step,j=sy(y);line(0,j,w,j,"#26394c");if(i)ctx.fillText(num(y),axisX+3,j-4);}
  if(minX<=0&&maxX>=0)line(sx(0),0,sx(0),h,"#8299af",1.3);
  if(minY<=0&&maxY>=0)line(0,sy(0),w,sy(0),"#8299af",1.3);
  ctx.fillStyle="#f0f7ff";ctx.fillText("x",w-16,axisY-6<10?axisY+13:axisY-6);ctx.fillText("y",axisX+6,13);
  for(const f of fns){
   ctx.beginPath();ctx.strokeStyle=f.color;ctx.lineWidth=2;let prev;
   const samples=Math.min(1600,Math.max(320,Math.ceil(w)));
   for(let i=0;i<=samples;i++){
    const x=minX+(maxX-minX)*i/samples,y=sy(f.fn(x));if(!Number.isFinite(y)){prev=undefined;continue;}
    const pixel=sx(x),clipped=Math.max(-h,Math.min(2*h,y));
    if(prev&&!(Math.abs(y-prev.y)>h*.7&&Math.abs(sy(f.fn((x+prev.x)/2))-(y+prev.y)/2)>h*.25))ctx.lineTo(pixel,clipped);else ctx.moveTo(pixel,clipped);
    prev={x,y};
   }
   ctx.stroke();
  }
  for(const m of marks){
   if(m.x<minX||m.x>maxX||m.y<minY||m.y>maxY)continue;
   ctx.beginPath();ctx.arc(sx(m.x),sy(m.y),m===selected?6:3.5,0,2*Math.PI);ctx.fillStyle=m===selected?"#fff":m.color;ctx.fill();ctx.strokeStyle="#0a1420";ctx.lineWidth=1.5;ctx.stroke();
  }
  $("#range-label").textContent="x: "+num(minX)+" bis "+num(maxX)+" · y: "+num(minY)+" bis "+num(maxY);
 }
 function computePoints(){
  const {minX,maxX,minY,maxY}=geometry();marks=[];points.replaceChildren();let capped=false;
  const point=(x,y,label,color,visibleOnly=false)=>{
   if(!Number.isFinite(y)||(visibleOnly&&(y<minY||y>maxY)))return;
   if(marks.length>=60){capped=true;return;}
   marks.push({x,y,label,color});
  };
  const msg=text=>{const p=el("p","graph-help");p.textContent=text;points.append(p);};
  for(let i=0;i<fns.length;i++){
   const f=fns[i],r=findRoots(f.fn,minX,maxX,{limit:61});
   if(minY<=0&&maxY>=0){
    if(r.constantZero)msg(f.name+": liegt im untersuchten Ausschnitt auf der x-Achse.");
    else r.points.forEach(x=>point(x,0,f.name+" · Nullstelle",f.color));
   }
   const y=f.fn(0);
   if(minX<=0&&maxX>=0&&Math.abs(y)>1e-10)point(0,y,f.name+" · y-Achse",f.color,true);
   for(let j=0;j<i;j++){
    const g=fns[j],d=findRoots(x=>f.fn(x)-g.fn(x),minX,maxX,{limit:61});
    if(d.constantZero)msg(g.name+" und "+f.name+": im untersuchten Ausschnitt numerisch deckungsgleich.");
    else d.points.forEach(x=>point(x,f.fn(x),g.name+" ∩ "+f.name,f.color,true));
   }
  }
  if(!marks.length&&!points.children.length)msg("Keine Punkte im Ausschnitt gefunden.");
  if(!marks.includes(selected))selected=null;
  for(const m of marks){
   const b=el("button","point"),text=el("span"),value=el("span");b.type="button";b.setAttribute("aria-pressed","false");
   text.textContent=m.label;value.textContent="("+num(m.x)+" | "+num(m.y)+")";b.append(text,value);points.append(b);
   b.addEventListener("click",()=>{selected=m;points.querySelectorAll("button").forEach(k=>k.setAttribute("aria-pressed",String(k===b)));draw();});
  }
  if(capped)msg("Auf 60 Punkte begrenzt. Zoome für weitere Details hinein.");
  draw();
 }
 function refresh(){cancelAnimationFrame(job);job=requestAnimationFrame(draw);clearTimeout(timer);timer=setTimeout(computePoints,120);}
 function zoom(factor,px=canvas.clientWidth/2,py=canvas.clientHeight/2){
  view=zoomViewAt(view,canvas.clientWidth,canvas.clientHeight,factor,{x:px,y:py});refresh();
 }
 function reset(){view={x:0,y:0,zoom:1};refresh();}
 $("#zoom-in").addEventListener("click",()=>zoom(1.35));$("#zoom-out").addEventListener("click",()=>zoom(1/1.35));$("#reset-view").addEventListener("click",reset);
 $("#toggle-functions").addEventListener("click",e=>{panel.hidden=!panel.hidden;if(panel.hidden)hidePad();e.currentTarget.setAttribute("aria-expanded",String(!panel.hidden));refresh();});
 angles.addEventListener("click",()=>{degrees=!degrees;save();compileRows();});
 add.addEventListener("click",()=>{if(rows.length<GRAPH_MAX_ROWS){rows.push("");save();renderRows(rows.length-1);}});
 function screenPoint(client){
  const r=canvas.getBoundingClientRect();
  return {x:client.x-r.left,y:client.y-r.top};
 }
 canvas.addEventListener("wheel",e=>{
  if((!e.ctrlKey&&!e.metaKey)||!e.deltaY||!e.cancelable)return;
  e.preventDefault();
  const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1);
  const point=screenPoint({x:e.clientX,y:e.clientY});
  zoom(Math.exp(-Math.max(-180,Math.min(delta,180))*.0025),point.x,point.y);
 },{passive:false});
 const distance=(a,b)=>Math.max(4,Math.hypot(a.x-b.x,a.y-b.y));
 const midpoint=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
 function pan(from,to){
  const scale=geometry().scale;view.x-=(to.x-from.x)/scale;view.y+=(to.y-from.y)/scale;refresh();
 }
 canvas.addEventListener("pointerdown",e=>{
  if(e.pointerType==="touch"){
   touchPoints.set(e.pointerId,{x:e.clientX,y:e.clientY});
  }else if(e.isPrimary&&e.button===0&&!touchPoints.size){
   drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  }else return;
  canvas.setPointerCapture(e.pointerId);
 });
 canvas.addEventListener("pointermove",e=>{
  const next={x:e.clientX,y:e.clientY};
  if(touchPoints.has(e.pointerId)){
   const before=[...touchPoints.values()];
   touchPoints.set(e.pointerId,next);
   if(before.length===1){pan(before[0],next);return;}
   const after=[...touchPoints.values()];
   if(before[0]===after[0]&&before[1]===after[1])return;
   view=zoomViewAt(view,canvas.clientWidth,canvas.clientHeight,distance(after[0],after[1])/distance(before[0],before[1]),
    screenPoint(midpoint(before[0],before[1])),screenPoint(midpoint(after[0],after[1])));
   refresh();
  }else if(!touchPoints.size&&drag?.id===e.pointerId){
   pan(drag,next);drag={id:e.pointerId,...next};
  }
 });
 for(const type of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(type,e=>{
  touchPoints.delete(e.pointerId);if(drag?.id===e.pointerId)drag=null;
 });
 canvas.addEventListener("keydown",e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  const n=45/geometry().scale;
  switch(e.key){case "ArrowLeft":view.x-=n;break;case "ArrowRight":view.x+=n;break;case "ArrowDown":view.y-=n;break;case "ArrowUp":view.y+=n;break;case "+":case "=":zoom(1.35);break;case "-":zoom(1/1.35);break;case "Home":reset();break;default:return;}e.preventDefault();refresh();
 });
 new ResizeObserver(refresh).observe(canvas);
 renderRows();
}
