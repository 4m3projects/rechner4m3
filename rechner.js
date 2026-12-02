"use strict";
const numberFormat=new Intl.NumberFormat("de-DE",{maximumSignificantDigits:14,useGrouping:false});
function evaluate(input,{degrees=true,ans=0}={}){
 if(typeof input!=="string"||input.length>160)throw Error("Die Rechnung ist zu lang.");
 const text=input.toLowerCase().replace(/×/g,"*").replace(/÷/g,"/").replace(/−/g,"-").replace(/π/g," pi ").replace(/√/g," sqrt").replace(/,/g,".");
 const tokens=[];let p=0,m;
 const pattern=/\s+|(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|[a-z]+|[()+*/%^−-]/y;
 while(p<text.length){pattern.lastIndex=p;m=pattern.exec(text);if(!m)throw Error("Unbekanntes Zeichen an Stelle "+(p+1)+".");p=pattern.lastIndex;if(m[0].trim())tokens.push(m[0]);}
 let i=0;const peek=()=>tokens[i];const take=x=>peek()===x?(i++,true):false;
 const check=x=>{if(!Number.isFinite(x))throw Error("Kein reelles, endliches Ergebnis.");return x;};
 const fns={sqrt:Math.sqrt,ln:Math.log,log:Math.log10,abs:Math.abs,exp:Math.exp,sin:x=>Math.sin(degrees?x*Math.PI/180:x),cos:x=>Math.cos(degrees?x*Math.PI/180:x),tan:x=>{const a=degrees?x*Math.PI/180:x;if(Math.abs(Math.cos(a))<1e-14)throw Error("Tangens ist für diesen Winkel nicht definiert.");return Math.tan(a);}};
 const constants={pi:Math.PI,e:Math.E,ans};
 function atom(){
   if(take("(")){const a=sum();if(!take(")"))throw Error("Eine schließende Klammer fehlt.");return a;}
   const q=tokens[i++];if(q===undefined)throw Error("Die Rechnung ist noch nicht vollständig.");
   if(/^(?:\d|\.)/.test(q))return check(Number(q));
   if(Object.hasOwn(constants,q))return check(constants[q]);
   if(Object.hasOwn(fns,q)){if(!take("("))throw Error("Nach "+q+" fehlt eine öffnende Klammer.");const a=sum();if(!take(")"))throw Error("Eine schließende Klammer fehlt.");return check(fns[q](a));}
   throw Error("Hier fehlt eine Zahl oder Funktion.");
 }
 function postfix(){let a=atom();while(take("%"))a/=100;return a;}
 function power(){const a=postfix();return take("^")?check(a**signed()):a;}
 function signed(){if(take("+"))return signed();if(take("-"))return -signed();return power();}
 function product(){let a=signed();for(;;){if(take("*"))a=check(a*signed());else if(take("/")){const b=signed();if(b===0)throw Error("Division durch null ist nicht definiert.");a=check(a/b);}else if(peek()==="("||Object.hasOwn(constants,peek())||Object.hasOwn(fns,peek()))a=check(a*signed());else return a;}}
 function sum(){let a=product();for(;;){if(take("+"))a=check(a+product());else if(take("-"))a=check(a-product());else return a;}}
 if(tokens.length===0)throw Error("Gib zuerst eine Rechnung ein.");
 const value=sum();if(i!==tokens.length)throw Error("Die Rechnung ist nicht vollständig oder enthält ein überzähliges Zeichen.");return value;
}
function format(value){
 if(Object.is(value,-0)||value===0)return "0";
 if(Math.abs(value)>=1e14||Math.abs(value)<1e-10)return Number(value.toPrecision(14)).toExponential().replace(".",",");
 return numberFormat.format(value);
}
if(typeof module!=="undefined")module.exports={evaluate,format};
if(typeof document!=="undefined"){
 const input=document.querySelector("#expression"),out=document.querySelector("#result"),form=document.querySelector("#calc");
 const standard=document.querySelector("#standard"),science=document.querySelector("#scientific");
 let degrees=true,ans=0,finished=false;
 const keys=[
 ["C","clear","Alles löschen","op"],["⌫","delete","Letztes Zeichen löschen","op"],["%","%","Prozent: geteilt durch 100","op"],["÷","÷","Geteilt","op"],
 ["7","7"],["8","8"],["9","9"],["×","×","Mal","op"],
 ["4","4"],["5","5"],["6","6"],["−","−","Minus","op"],
 ["1","1"],["2","2"],["3","3"],["+","+","Plus","op"],
 ["0","0"],[",",",","Komma"],["=","result","Ergebnis","equals wide"]
 ];
 const sci=[["DEG","angle","Winkeleinheit: Grad","op"],["(","("],[")",")"],["xʸ","^","Potenz"],["√","sqrt(","Quadratwurzel"],["π","π","Pi"],["sin","sin(","Sinus"],["cos","cos(","Kosinus"],["tan","tan(","Tangens"],["log","log(","Zehnerlogarithmus"],["ln","ln(","Natürlicher Logarithmus"],["e","e","Eulersche Zahl"],["x²","^2","Quadrat"],["|x|","abs(","Betrag"],["Ans","ans","Letztes Ergebnis"]];
 function show(v,error=false){out.textContent=v;out.classList.toggle("error",error);}
 function compute(){try{ans=evaluate(input.value,{degrees,ans});show(format(ans));finished=true;}catch(e){show(e.message,true);finished=false;}}
 function act(v,button){
  if(v==="result"){compute();return;}
  if(v==="angle"){degrees=!degrees;button.textContent=degrees?"DEG":"RAD";button.setAttribute("aria-label",degrees?"Winkeleinheit: Grad":"Winkeleinheit: Bogenmaß");return;}
  if(v==="clear"){input.value="";finished=false;show("0");return;}
  let a=input.selectionStart??input.value.length,b=input.selectionEnd??a;
  if(finished&&v!=="delete"){input.value=/^[+−×÷*/^%]/.test(v)?"ans":"";a=b=input.value.length;}
  finished=false;
  if(v==="delete"){if(a===b&&a>0)a--;input.setRangeText("",a,b,"end");}
  else if(input.value.length-(b-a)+v.length<=160)input.setRangeText(v,a,b,"end");
 }
 for(const [parent,defs] of [[standard,keys],[science,sci]])for(const [label,value,aria,cls] of defs){
   const b=document.createElement("button");b.type="button";b.textContent=label;b.dataset.key=value;if(aria)b.setAttribute("aria-label",aria);if(cls)b.className=cls;parent.append(b);
 }
 for(const p of [standard,science]){
   p.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"&&document.activeElement===input&&e.target.closest("button"))e.preventDefault();});
   p.addEventListener("click",e=>{const b=e.target.closest("[data-key]");if(b)act(b.dataset.key,b);});
 }
 document.querySelectorAll("[data-mode]").forEach(b=>b.addEventListener("click",()=>{
   const value=b.dataset.mode;science.hidden=value!=="sci";
   document.querySelectorAll("[data-mode]").forEach(k=>k.setAttribute("aria-pressed",String(k===b)));
 }));
 form.addEventListener("submit",e=>{e.preventDefault();compute();});
 input.addEventListener("input",()=>{finished=false;});
 document.addEventListener("keydown",e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
  if(e.key==="Escape"){e.preventDefault();act("clear");return;}
  if(e.key==="Enter"&&document.activeElement?.tagName!=="BUTTON"){e.preventDefault();compute();return;}
  if(e.key==="="){e.preventDefault();compute();return;}
  if(document.activeElement===input&&!finished)return;
  if(/^[0-9.,()+*/^%−-]$/.test(e.key)){e.preventDefault();act(e.key);}
  else if(e.key==="Backspace"&&document.activeElement!==input){e.preventDefault();act("delete");}
 });
}