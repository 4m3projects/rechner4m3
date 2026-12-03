"use strict";
const calcLocale=globalThis.RechnerLocale;
const calcT=(de,en)=>calcLocale?.english?en:de;

calcLocale?.translateStatic();
calcLocale?.setup();
const numberFormat=new Intl.NumberFormat(calcLocale?.locale??"de-DE",{maximumSignificantDigits:14,useGrouping:false});
function compile(input,{variable=false}={}){
 if(typeof input!=="string"||input.length>160)throw Error(calcT("Die Rechnung ist zu lang.", "The calculation is too long."));
 const text=input.toLowerCase().replace(/×/g,"*").replace(/÷/g,"/").replace(/−/g,"-").replace(/π/g," pi ").replace(/√/g," sqrt").replace(/,/g,".").replace(/²/g,"^2").replace(/³/g,"^3");
 const tokens=[];let p=0,m;
 const pattern=/\s+|(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|[a-z]+|[()+*/%^−-]/y;
 while(p<text.length){pattern.lastIndex=p;m=pattern.exec(text);if(!m)throw Error(calcT("Unbekanntes Zeichen an Stelle ", "Unknown character at position ")+(p+1)+".");p=pattern.lastIndex;if(m[0].trim())tokens.push(m[0]);}
 let i=0;const peek=()=>tokens[i];const take=x=>peek()===x?(i++,true):false;
 const check=x=>{if(!Number.isFinite(x))throw Error(calcT("Kein reelles, endliches Ergebnis.", "There is no finite real result."));return x;};
 let degrees,ans,x;
 const fns={sqrt:Math.sqrt,ln:Math.log,log:Math.log10,abs:Math.abs,exp:Math.exp,sin:x=>Math.sin(degrees?x*Math.PI/180:x),cos:x=>Math.cos(degrees?x*Math.PI/180:x),tan:x=>{const a=degrees?x*Math.PI/180:x;if(Math.abs(Math.cos(a))<1e-14)throw Error(calcT("Tangens ist für diesen Winkel nicht definiert.", "Tangent is undefined for this angle."));return Math.tan(a);}};
 const constants={pi:()=>Math.PI,e:()=>Math.E,ans:()=>ans};
 if(variable)constants.x=()=>x;
 const binary=(a,b,op)=>()=>check(op(a(),b()));
 function atom(){
   if(take("(")){const a=sum();if(!take(")"))throw Error(calcT("Eine schließende Klammer fehlt.", "A closing parenthesis is missing."));return a;}
   const q=tokens[i++];if(q===undefined)throw Error(calcT("Die Rechnung ist noch nicht vollständig.", "The calculation is incomplete."));
   if(/^(?:\d|\.)/.test(q))return ()=>check(Number(q));
   if(Object.hasOwn(constants,q))return ()=>check(constants[q]());
   if(Object.hasOwn(fns,q)){if(!take("("))throw Error(calcT("Nach ", "After ")+q+calcT(" fehlt eine öffnende Klammer.", ", an opening parenthesis is required."));const a=sum();if(!take(")"))throw Error(calcT("Eine schließende Klammer fehlt.", "A closing parenthesis is missing."));return ()=>check(fns[q](a()));}
   throw Error(calcT("Hier fehlt eine Zahl oder Funktion.", "A number or function is missing here."));
 }
 function postfix(){let a=atom();while(take("%")){const prev=a;a=()=>prev()/100;}return a;}
 function power(){const a=postfix();return take("^")?binary(a,signed(),(v,w)=>v**w):a;}
 function signed(){if(take("+"))return signed();if(take("-")){const a=signed();return ()=>-a();}return power();}
 function product(){let a=signed();for(;;){if(take("*"))a=binary(a,signed(),(v,w)=>v*w);else if(take("/"))a=binary(a,signed(),(v,w)=>{if(w===0)throw Error(calcT("Division durch null ist nicht definiert.", "Division by zero is undefined."));return v/w;});else if(peek()==="("||Object.hasOwn(constants,peek())||Object.hasOwn(fns,peek()))a=binary(a,signed(),(v,w)=>v*w);else return a;}}
 function sum(){let a=product();for(;;){if(take("+"))a=binary(a,product(),(v,w)=>v+w);else if(take("-"))a=binary(a,product(),(v,w)=>v-w);else return a;}}
 if(tokens.length===0)throw Error(calcT("Gib zuerst eine Rechnung ein.", "Enter a calculation first."));
 const value=sum();if(i!==tokens.length)throw Error(calcT("Die Rechnung ist nicht vollständig oder enthält ein überzähliges Zeichen.", "The calculation is incomplete or contains an extra character."));
 return (options={})=>{({degrees=true,ans=0,x=0}=options);return value();};
}
function evaluate(input,options){return compile(input)(options);}
function format(value){
 if(Object.is(value,-0)||value===0)return "0";
 if(Math.abs(value)>=1e14||Math.abs(value)<1e-10)return Number(value.toPrecision(14)).toExponential().replace(".",calcLocale?.english?".":",");
 return numberFormat.format(value);
}
// Keep the regular click for taps and keyboard activation; repeat only while a pointer is held.
function repeatBackspace(button,deleteOnce,getTarget=()=>button){
 let pointer=null,timer=null,suppressClick=false;
 function stop(e){
  if(e?.pointerId!==undefined&&e.pointerId!==pointer?.id)return;
  clearTimeout(timer);timer=null;pointer=null;
 }
 function tick(){
  if(!pointer||button.isConnected===false||getTarget()!==pointer.target){stop();return;}
  suppressClick=true;
  if(deleteOnce())timer=setTimeout(tick,85);
 }
 button.addEventListener("pointerdown",e=>{
  if(!e.isPrimary||e.button!==0||pointer)return;
  const target=getTarget();if(!target)return;
  suppressClick=false;pointer={id:e.pointerId,x:e.clientX,y:e.clientY,target};
  try{button.setPointerCapture?.(e.pointerId);}catch{}
  timer=setTimeout(tick,360);
 });
 button.addEventListener("pointermove",e=>{
  if(e.pointerId===pointer?.id&&Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>18){suppressClick=true;stop(e);}
 });
 for(const type of ["pointerup","pointercancel","lostpointercapture"])button.addEventListener(type,stop);
 window.addEventListener?.("blur",()=>stop());
 button.addEventListener("contextmenu",e=>e.preventDefault());
 button.addEventListener("click",e=>{
  if(suppressClick&&(e.detail>0||e.pointerType)){e.preventDefault();e.stopImmediatePropagation();}
 },true);
}
if(typeof module!=="undefined")module.exports={compile,evaluate,format};
if(typeof document!=="undefined"&&typeof ResizeObserver==="function"){
 const top=document.querySelector(".rechner-sticky");
 if(top){
  const keepScrollClear=()=>document.documentElement.style.setProperty("--rechner-sticky-height",Math.ceil(top.getBoundingClientRect().height)+"px");
  keepScrollClear();
  new ResizeObserver(keepScrollClear).observe(top);
 }
}
if(typeof document!=="undefined"&&document.querySelector("#calc")){
 const input=document.querySelector("#expression"),out=document.querySelector("#result"),form=document.querySelector("#calc");
 const standard=document.querySelector("#standard"),science=document.querySelector("#scientific");
 let degrees=true,ans=0,editAns=0,finished=false,carry=null;
 const confirmedStatus=document.querySelector("#calc-confirm-status");
 const operator=/^[+−×÷*/^%-]/;
 function setFinished(value){
  finished=value;form.dataset.confirmed=String(value);
  if(confirmedStatus)confirmedStatus.textContent=value?calcT("Ergebnis übernommen.", "Result accepted."):"";
 }
 function calculationFor(expression){
  if(carry&&expression.startsWith(carry)){
   const tail=expression.slice(carry.length);
   if(!tail||operator.test(tail.trimStart()))return "ans"+tail;
  }
  carry=null;return expression;
 }
 const list=document.querySelector("#history-list"),empty=document.querySelector("#history-empty");
 const HISTORY_KEY="rechner4m3.history.v1",HISTORY_MAX=50;
 const clearHistory=document.querySelector("#clear-history"),historyDialog=document.querySelector("#history-dialog");
 function readHistory(fallback=[]){
  try{
   const saved=JSON.parse((window.rechnerOffline?.storage??window.localStorage).getItem(HISTORY_KEY)||"[]");
   if(Array.isArray(saved))return saved.filter(x=>x&&typeof x.expression==="string"&&x.expression.trim()&&x.expression.length<=160&&Number.isFinite(x.value)&&typeof x.degrees==="boolean"&&Number.isFinite(x.editAns)).slice(0,HISTORY_MAX);
  }catch{ /* The calculator works without storage. */ }
  return fallback;
 }
 let history=readHistory();
 const keys=[
 ["C","clear",calcT("Alles löschen", "Clear all"),"op"],["⌫","delete",calcT("Letztes Zeichen löschen", "Delete last character"),"op"],["%","%",calcT("Prozent: geteilt durch 100", "Percent: divided by 100"),"op"],["÷","÷",calcT("Geteilt", "Divide"),"op"],
 ["7","7"],["8","8"],["9","9"],["×","×",calcT("Mal", "Multiply"),"op"],
 ["4","4"],["5","5"],["6","6"],["−","−","Minus","op"],
 ["1","1"],["2","2"],["3","3"],["+","+","Plus","op"],
 ["0","0"],[calcLocale?.english?".":",",calcLocale?.english?".":",",calcT("Komma", "Decimal point")],["=","result",calcT("Ergebnis", "Result"),"equals wide"]
 ];
 const sci=[["DEG","angle",calcT("Winkeleinheit: Grad", "Angle unit: degrees"),"op"],["(","("],[")",")"],["xʸ","^",calcT("Potenz", "Power")],["√","sqrt(",calcT("Quadratwurzel", "Square root")],["π","π","Pi"],["sin","sin(",calcT("Sinus", "Sine")],["cos","cos(",calcT("Kosinus", "Cosine")],["tan","tan(",calcT("Tangens", "Tangent")],["log","log(",calcT("Zehnerlogarithmus", "Base-10 logarithm")],["ln","ln(",calcT("Natürlicher Logarithmus", "Natural logarithm")],["e","e",calcT("Eulersche Zahl", "Euler’s number")],["x²","^2",calcT("Quadrat", "Square")],["|x|","abs(",calcT("Betrag", "Absolute value")],["Ans","ans",calcT("Letztes Ergebnis", "Previous result")]];
 function show(v,error=false){
  if(out.textContent!==v)out.textContent=v;
  out.classList.toggle("error",error);
 }
 function updateAngle(){
  const b=science.querySelector('[data-key="angle"]');
  if(b){b.textContent=degrees?"DEG":"RAD";b.setAttribute("aria-label",degrees?calcT("Winkeleinheit: Grad", "Angle unit: degrees"):calcT("Winkeleinheit: Bogenmaß", "Angle unit: radians"));}
 }
 function preview(){
  if(!input.value.trim()){carry=null;show("0");return;}
  try{show(format(evaluate(calculationFor(input.value.trim()),{degrees,ans:editAns})));}
  catch{show("…");}
 }
 function renderHistory(){
  list.replaceChildren();empty.hidden=history.length>0;if(clearHistory)clearHistory.disabled=!history.length;
  for(const entry of history){
   const li=document.createElement("li"),button=document.createElement("button"),expression=document.createElement("span"),value=document.createElement("span");
   button.type="button";button.className="history-entry";
   expression.textContent=entry.expression;value.className="history-value";value.textContent="= "+format(entry.value);
   button.append(expression,value);li.append(button);list.append(li);
   button.addEventListener("click",()=>{
    input.value=entry.expression;degrees=entry.degrees;editAns=entry.editAns;
    const prefix=editAns<0?"("+format(editAns)+")":format(editAns);
    carry=entry.carry?.replace(",",".")===prefix.replace(",",".")?entry.carry:null;setFinished(false);
    updateAngle();preview();input.focus();input.setSelectionRange(input.value.length,input.value.length);
   });
  }
 }
 clearHistory?.addEventListener("click",()=>{
  if(!history.length)return;
  historyDialog.returnValue="";historyDialog.showModal();
 });
 historyDialog?.addEventListener("close",()=>{
  if(historyDialog.returnValue!=="delete")return;
  history=[];
  let message=calcT("Verlauf gelöscht.", "History cleared.");
  try{(window.rechnerOffline?.storage??window.localStorage).removeItem(HISTORY_KEY);}catch{message=calcT("Verlauf nur für diese Sitzung geleert.", "History cleared for this session only.");}
  empty.textContent=message;renderHistory();
  document.querySelector("#history-title").focus();
 });
 window.addEventListener?.("storage",e=>{
  if(e.key!==HISTORY_KEY&&e.key!==null)return;
  history=readHistory(history);empty.textContent=calcT("Noch keine Rechnungen gespeichert.", "No calculations saved yet.");renderHistory();
 });
 function compute(){
  if(finished)return;
  try{
   const expression=input.value.trim(), value=evaluate(calculationFor(expression),{degrees,ans:editAns});
   history.unshift({expression,value,degrees,editAns,...(carry?{carry}:{})});history=history.slice(0,HISTORY_MAX);
   try{(window.rechnerOffline?.storage??window.localStorage).setItem(HISTORY_KEY,JSON.stringify(history));}catch{ /* Session history is still available. */ }
   ans=value;carry=null;editAns=value;
   const formatted=format(value);input.value=formatted;input.setSelectionRange(formatted.length,formatted.length);
   show(formatted);setFinished(true);renderHistory();
  }catch(e){show(e.message,true);}
 }
 function act(v,button){
  if(v==="result"){compute();return;}
  if(v==="angle"){degrees=!degrees;updateAngle();if(!finished)preview();return;}
  if(v==="clear"){input.value="";editAns=ans;carry=null;setFinished(false);preview();return;}
  let a=input.selectionStart??input.value.length,b=input.selectionEnd??a;
  if(finished&&v!=="delete"){
   editAns=ans;
   carry=operator.test(v)?(ans<0?"("+format(ans)+")":format(ans)):null;
   input.value=carry??"";a=b=input.value.length;
  }
  setFinished(false);
  if(v==="delete"){if(a===b&&a>0)a--;input.setRangeText("",a,b,"end");}
  else if(input.value.length-(b-a)+v.length<=160)input.setRangeText(v,a,b,"end");
  preview();
 }
 for(const [parent,defs] of [[standard,keys],[science,sci]])for(const [label,value,aria,cls] of defs){
   const b=document.createElement("button");b.type="button";b.textContent=label;b.dataset.key=value;if(aria)b.setAttribute("aria-label",aria);if(cls)b.className=cls;parent.append(b);
   if(value==="delete")repeatBackspace(b,()=>{const before=input.value;act("delete");return input.value!==before;});
 }
 for(const p of [standard,science]){
   p.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"&&document.activeElement===input&&e.target.closest("button"))e.preventDefault();});
   p.addEventListener("click",e=>{const b=e.target.closest("[data-key]");if(b)act(b.dataset.key,b);});
 }
 window.addEventListener?.("rechner4m3:share",e=>{
  const u=new URL(e.detail.url);u.hash=science.hidden?"rechner":"wissenschaft";e.detail.url=u.href;
 });
 const modeLinks=document.querySelectorAll("[data-calculator-mode]");
 const MODE_KEY="rechner4m3.mode.v1";
 function setMode(){
  const hash=(window.rechnerOffline?.url??window.location)?.hash??"";
  let mode="std";
  try{mode=(window.rechnerOffline?.storage??window.localStorage).getItem(MODE_KEY)==="sci"?"sci":"std";}catch{}
  if(hash==="#wissenschaft"||hash==="#rechner"){
   mode=hash==="#wissenschaft"?"sci":"std";
   try{(window.rechnerOffline?.storage??window.localStorage).setItem(MODE_KEY,mode);}catch{}
  }
  science.hidden=mode!=="sci";
  modeLinks.forEach(link=>{
   if(link.dataset.calculatorMode===mode)link.setAttribute("aria-current","true");
   else link.removeAttribute("aria-current");
  });
 }
 setMode();
 if(typeof window.addEventListener==="function")window.addEventListener("hashchange",setMode);
 form.addEventListener("submit",e=>{e.preventDefault();compute();});
 input.addEventListener("input",()=>{setFinished(false);preview();});
 renderHistory();
 document.addEventListener("keydown",e=>{
  if(historyDialog?.open||document.querySelector("dialog[open]")||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
  if(e.key==="Escape"){e.preventDefault();act("clear");return;}
  if(e.key==="Enter"&&document.activeElement?.tagName!=="BUTTON"){e.preventDefault();compute();return;}
  if(e.key==="="){e.preventDefault();compute();return;}
  if(document.activeElement===input&&!finished)return;
  if(/^[0-9.,()+*/^%−-]$/.test(e.key)){e.preventDefault();act(e.key);}
  else if(e.key==="Backspace"&&document.activeElement!==input){e.preventDefault();act("delete");}
 });
}if(typeof document!=="undefined"&&document.querySelector("#share-page")){
 const share=document.querySelector("#share-page"),yt=document.querySelector("#yt-thumbs"),state=document.querySelector("#yt-thumbs-state");
 const utilityBar=document.querySelector(".utility-bar");
 if(utilityBar&&typeof ResizeObserver==="function"){
  const setHeight=()=>{if(!utilityBar.hidden)document.documentElement.style.setProperty("--utility-height",utilityBar.offsetHeight+"px");};
  setHeight();new ResizeObserver(setHeight).observe(utilityBar);
 }
 const enterFullscreen=document.querySelector("#fullscreen-enter"),exitFullscreen=document.querySelector("#fullscreen-exit");
 if(enterFullscreen&&exitFullscreen&&utilityBar){
  const root=document.documentElement;
  let mode="off";
  function displayFullscreen(next){
   if(next===mode)return;
   const previous=mode;
   mode=next;
   exitFullscreen.title=mode==="focus"?calcT("Werkzeugleiste einblenden. Die Browserleisten bleiben sichtbar.", "Show the toolbar. Browser controls remain visible."):calcT("Vollbild beenden", "Exit full screen");
   root.classList.toggle("page-fullscreen",mode!=="off");
   utilityBar.hidden=mode!=="off";
   exitFullscreen.hidden=mode==="off";
   if(previous==="off"&&mode!=="off")exitFullscreen.focus({preventScroll:true});
   if(mode==="off"&&(document.activeElement===exitFullscreen||document.activeElement===document.body)){
    enterFullscreen.focus({preventScroll:true});
   }
  }
  async function leaveFullscreen(){
   if(mode==="native"&&document.fullscreenElement===root){
    try{await document.exitFullscreen();}catch{return;}
   }
   displayFullscreen("off");
  }
  document.addEventListener("fullscreenchange",()=>{
   if(document.fullscreenElement===root)displayFullscreen("native");
   else if(mode==="native")displayFullscreen("off");
  });
  enterFullscreen.addEventListener("click",async()=>{
   if(mode!=="off")return;
   if(document.fullscreenEnabled&&typeof root.requestFullscreen==="function"){
    try{
     await root.requestFullscreen();
     if(document.fullscreenElement===root){displayFullscreen("native");return;}
    }catch{ /* The browser declined; offer the same layout without native fullscreen. */ }
   }
   displayFullscreen("focus");
  });
  exitFullscreen.addEventListener("click",leaveFullscreen);
  document.addEventListener("keydown",event=>{
   if(event.key!=="Escape"||mode==="off"||document.querySelector("dialog[open]"))return;
   event.preventDefault();
   event.stopImmediatePropagation();
   void leaveFullscreen();
  },true);
 }
 const offline=window.rechnerOffline;
 const download=document.querySelector("#offline-save"),offlineDialog=document.querySelector("#offline-dialog");
 if(offline){
  yt.disabled=true;yt.title="YouTube ist in der Offline-Datei nicht verfügbar";
  if(download)download.hidden=true;
 }else if(download&&offlineDialog){
  download.addEventListener("click",()=>offlineDialog.showModal());
  offlineDialog.querySelector("#offline-confirm").addEventListener("click",()=>offlineDialog.close());
 }
 const CONSOLE_THUMB_KEY="p4m3.ytVorschaubilder";
 let thumbs=false;
 function setThumbs(value){
  thumbs=value;yt.setAttribute("aria-pressed",String(value));state.textContent=value?calcT("an", "on"):calcT("aus", "off");
  window.dispatchEvent(new CustomEvent("rechner4m3:thumbnails",{detail:{enabled:value}}));
 }
 function readThumbs(){if(offline){setThumbs(false);return;}try{setThumbs((window.rechnerOffline?.storage??localStorage).getItem(CONSOLE_THUMB_KEY)==="ja");}catch{setThumbs(thumbs);}}
 readThumbs();
 yt.addEventListener("click",()=>{const next=!thumbs;try{(window.rechnerOffline?.storage??localStorage).setItem(CONSOLE_THUMB_KEY,next?"ja":"nein");}catch{}setThumbs(next);});
 window.addEventListener("storage",e=>{if(e.key===CONSOLE_THUMB_KEY||e.key===null)readThumbs();});
 const make=(tag,label)=>{const e=document.createElement(tag);if(label)e.textContent=label;return e;};
 const dialog=make("dialog"),title=make("h2",calcT("Link teilen", "Share link")),msg=make("p"),controls=make("div"),copy=make("button",calcT("Link kopieren", "Copy link")),wa=make("a","WhatsApp"),close=make("button",calcT("Schließen", "Close")),field=make("input");
 dialog.className="share-dialog";title.id="share-dialog-title";dialog.setAttribute("aria-labelledby",title.id);
 msg.setAttribute("role","status");controls.className="share-dialog-actions";copy.type=close.type="button";
 wa.target="_blank";wa.rel="noopener noreferrer";field.type="url";field.readOnly=true;field.hidden=true;field.setAttribute("aria-label",calcT("Link zum manuellen Kopieren", "Link to copy manually"));
 controls.append(copy,wa,close);dialog.append(title,msg,field,controls);document.body.append(dialog);
 let address="";
 function openFallback(error=""){
  msg.textContent=error||(offline?calcT("Du teilst den Link zur Online-Ansicht.", "You are sharing a link to the online version."):calcT("Wähle, wie du den Link teilen möchtest.", "Choose how to share the link."));field.hidden=true;
  copy.hidden=wa.hidden=!!error;
  if(!error)wa.href="https://wa.me/?text="+encodeURIComponent(address);
  if(!dialog.open){if(typeof dialog.showModal==="function")dialog.showModal();else dialog.setAttribute("open","");}
 }
 close.addEventListener("click",()=>{if(typeof dialog.close==="function")dialog.close();else dialog.removeAttribute("open");share.focus();});
 copy.addEventListener("click",async()=>{
  try{await navigator.clipboard.writeText(address);msg.textContent=calcT("Link kopiert.", "Link copied.");}
  catch{msg.textContent=calcT("Kopiere den Link aus dem markierten Feld.", "Copy the link from the selected field.");field.value=address;field.hidden=false;field.focus();field.select();}
 });
 share.addEventListener("click",async()=>{
  const base=new URL((window.rechnerOffline?.url??location).href);base.search="";if(base.hash!=="#wissenschaft")base.hash="";
  const detail={url:base.href,title:document.title,error:""};
  window.dispatchEvent(new CustomEvent("rechner4m3:share",{detail}));
  if(detail.error){openFallback(detail.error);return;}
  detail.url=calcLocale?.withLanguage(detail.url)??detail.url;
  address=detail.url;
  if(typeof navigator.share==="function"){
   try{await navigator.share({title:detail.title,url:detail.url});return;}
   catch(e){if(e.name==="AbortError")return;}
  }
  openFallback();
 });
}

if(typeof document!=="undefined"&&document.querySelector("#help-open")){
 const helpButton=document.querySelector("#help-open"),initialTopic=helpButton.dataset.helpTopic;
 const offline=window.rechnerOffline;
 const helpPath="./docs/help/";
 const currentURL=()=>new URL((offline?.url??location).href);
 let helpDialog,helpScroll,heading,picker,body,status,topics,request,opening=0;
 const element=(tag,text)=>{const node=document.createElement(tag);if(text)node.textContent=text;return node;};
 function loadHelp(){
  if(!request)request=(offline?.readData??fetch)(helpPath+(calcLocale?.english?"topics.en.json":"topics.json")).then(response=>{
   if(!response.ok)throw Error("Hilfetexte fehlen");
   return response.json();
  }).then(entries=>{
   if(!entries||!Object.hasOwn(entries,initialTopic))throw Error("Hilfethema fehlt");
   return entries;
  }).catch(error=>{request=undefined;throw error;});
  return request;
 }
 function showTopic(){
  const topic=topics?.[picker.value];
  if(!topic)return;
  const list=element("ol");
  topic.steps.forEach(step=>list.append(element("li",step)));
  body.replaceChildren(element("h3",topic.title),element("p",topic.intro));
  for(const image of topic.images??[]){
   if(!/^[a-z0-9][a-z0-9-]*\.webp$/.test(image.file))continue;
   const source=offline?image.src:helpPath+"images/"+image.file;
   if(!source)continue;
   const figure=element("figure");figure.className="help-example";
   const picture=element("img");picture.alt=image.alt;picture.width=image.width;picture.height=image.height;
   picture.loading="lazy";picture.decoding="async";picture.src=source;
   figure.append(picture,element("figcaption",image.caption));body.append(figure);
  }
  body.append(list);
  helpScroll.scrollTop=0;
 }
 function createHelpDialog(){
  helpDialog=element("dialog");helpDialog.id="context-help";helpDialog.className="share-dialog help-dialog";
  heading=element("h2",calcT("Hilfe zu Rechner4M3", "Rechner4M3 help"));heading.id="help-title";heading.tabIndex=-1;
  helpDialog.setAttribute("aria-labelledby",heading.id);
  status=element("p");status.setAttribute("role","status");
  const field=element("label");field.className="help-picker";
  picker=element("select");picker.disabled=true;field.append(element("span",calcT("Hilfethema", "Help topic")),picker);
  picker.addEventListener("change",showTopic);
  body=element("section");body.className="help-content";body.setAttribute("aria-live","polite");
  const header=element("div"),close=element("button","×");
  header.className="help-dialog-header";close.className="help-dialog-close";close.type="button";
  close.setAttribute("aria-label",calcT("Schließen", "Close"));close.addEventListener("click",()=>helpDialog.close());
  header.append(heading,close);
  helpScroll=element("div");helpScroll.className="help-dialog-scroll";helpScroll.append(status,field,body);
  helpDialog.append(header,helpScroll);
  document.body.append(helpDialog);
  helpDialog.addEventListener("close",()=>{
   const address=currentURL();
   if(address.searchParams.get("hilfe")==="1"){
    address.searchParams.delete("hilfe");
    if(offline)offline.replaceRoute(address);
    else history.replaceState(history.state,"",address);
   }
   helpButton.focus({preventScroll:true});
  });
 }
 async function openHelp(){
  if(!helpDialog)createHelpDialog();
  if(helpDialog.open)return;
  const attempt=++opening;
  helpDialog.showModal();heading.focus({preventScroll:true});
  if(topics){picker.value=initialTopic;showTopic();return;}
  status.textContent=calcT("Hilfe wird geladen …", "Loading help…");
  try{
   const entries=await loadHelp();
   if(!helpDialog.open||opening!==attempt)return;
   topics=entries;
   picker.replaceChildren(...Object.entries(topics).map(([key,topic])=>{
    const option=element("option",topic.title);option.value=key;return option;
   }));
   status.textContent="";picker.disabled=false;picker.value=initialTopic;showTopic();
  }catch{
   if(helpDialog.open&&opening===attempt)status.textContent=calcT("Die Hilfe konnte nicht geladen werden. Schließe sie und versuch es noch einmal.", "Help could not be loaded. Close the dialog and try again.");
  }
 }
 helpButton.addEventListener("click",openHelp);
 if(currentURL().searchParams.get("hilfe")==="1")void openHelp();
}
