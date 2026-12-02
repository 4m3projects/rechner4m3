"use strict";
const converterNumber=new Intl.NumberFormat("de-DE",{maximumSignificantDigits:12});
const u=(id,name,scale,shift=0)=>({id,name,scale,shift,label:id});
const unitGroups={
 length:{name:"Länge",units:[u("mm","Millimeter",.001),u("cm","Zentimeter",.01),u("m","Meter",1),u("km","Kilometer",1000),u("in","Zoll",.0254),u("ft","Fuß",.3048),u("mi","Meile",1609.344)],pair:["m","cm"]},
 area:{name:"Fläche",units:[u("mm²","Quadratmillimeter",1e-6),u("cm²","Quadratzentimeter",1e-4),u("m²","Quadratmeter",1),u("ha","Hektar",10000),u("km²","Quadratkilometer",1e6),u("ft²","Quadratfuß",.09290304)],pair:["m²","cm²"]},
 volume:{name:"Volumen",units:[u("ml","Milliliter",.001),u("cl","Zentiliter",.01),u("dl","Deziliter",.1),u("l","Liter",1),u("m³","Kubikmeter",1000),u("gal (US)","US-Gallone",3.785411784)],pair:["l","ml"]},
 mass:{name:"Masse",units:[u("mg","Milligramm",1e-6),u("g","Gramm",.001),u("kg","Kilogramm",1),u("t","Tonne",1000),u("oz","Unze",.028349523125),u("lb","Pfund (englisch)",.45359237)],pair:["kg","g"]},
 time:{name:"Zeit",units:[u("ms","Millisekunde",.001),u("s","Sekunde",1),u("min","Minute",60),u("h","Stunde",3600),u("d","Tag",86400),u("Wo.","Woche",604800)],pair:["h","min"]},
 speed:{name:"Geschwindigkeit",units:[u("m/s","Meter pro Sekunde",1),u("km/h","Kilometer pro Stunde",1/3.6),u("mph","Meilen pro Stunde",.44704),u("kn","Knoten",1852/3600)],pair:["km/h","m/s"]},
 temp:{name:"Temperatur",units:[u("°C","Grad Celsius",1,273.15),u("°F","Grad Fahrenheit",5/9,273.15-32*5/9),u("K","Kelvin",1)],pair:["°C","°F"]},
 energy:{name:"Energie",units:[u("J","Joule",1),u("kJ","Kilojoule",1000),u("Wh","Wattstunde",3600),u("kWh","Kilowattstunde",3600000),u("kcal","Kilokalorie",4184)],pair:["kWh","kJ"]},
 power:{name:"Leistung",units:[u("W","Watt",1),u("kW","Kilowatt",1000),u("MW","Megawatt",1000000),u("PS","Pferdestärke (metrisch)",735.49875)],pair:["kW","W"]},
 pressure:{name:"Druck",units:[u("Pa","Pascal",1),u("hPa","Hektopascal",100),u("kPa","Kilopascal",1000),u("mbar","Millibar",100),u("bar","Bar",1e5),u("atm","Standardatmosphäre",101325)],pair:["bar","hPa"]},
 angle:{name:"Winkel",units:[u("°","Grad",Math.PI/180),u("rad","Bogenmaß",1),u("gon","Gon",Math.PI/200)],pair:["°","rad"]}
};
function finite(value){if(!Number.isFinite(value))throw Error("Kein endliches Ergebnis.");return value;}
function readAmount(input){
 const text=String(input).trim().replace(/−/g,"-");
 if(!text)return null;
 if(!/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:e[+-]?\d+)?$/i.test(text))throw Error("Bitte eine Zahl ohne Tausendertrennzeichen eingeben.");
 return finite(Number(text.replace(",",".")));
}
function unitConvert(category,value,from,to){
 const units=Object.hasOwn(unitGroups,category)?unitGroups[category].units:[];
 const a=units.find(x=>x.id===from),b=units.find(x=>x.id===to);if(!a||!b)throw Error("Diese Einheiten passen nicht zusammen.");
 let base=value*a.scale+a.shift;
 if(category==="temp"){if(base < -1e-10)throw Error("Unter dem absoluten Nullpunkt gibt es keine Temperatur.");base=Math.max(0,base);}
 return finite((base-b.shift)/b.scale);
}
function exchange(value,from,to,rates){
 if(!Object.hasOwn(rates,from)||!Object.hasOwn(rates,to)||!(rates[from]>0&&rates[to]>0))throw Error("Für diese Währung ist kein Kurs verfügbar.");
 return finite(value/rates[from]*rates[to]);
}
function divided(a,b,zeroMessage){if(b===0)throw Error(zeroMessage||"Durch null kann nicht geteilt werden.");return a/b;}
const f=(label,unit,example,min=0)=>({label,unit,example,min});
const form=(name,group,context,fields,solutions)=>({name,group,context,fields,solutions});
const formulas={
 ohm:form("Ohmsches Gesetz","elektrik","Für einen ohmschen Widerstand. Spannung und Stromstärke werden als Beträge eingegeben.",
  {U:f("Spannung","V",12),R:f("Widerstand","Ω",6),I:f("Stromstärke","A",2)},
  {I:["I = U ÷ R",({U,R})=>divided(U,R,"Der Widerstand muss größer als 0 Ω sein.")],U:["U = R × I",({R,I})=>R*I],R:["R = U ÷ I",({U,I})=>divided(U,I,"Bei 0 A lässt sich der Widerstand so nicht bestimmen.")]}),
 power:form("Elektrische Leistung","elektrik","Für Gleichstrom; bei Wechselstrom kann der Leistungsfaktor relevant sein.",
  {P:f("Leistung","W",24),U:f("Spannung","V",12),I:f("Stromstärke","A",2)},
  {P:["P = U × I",({U,I})=>U*I],U:["U = P ÷ I",({P,I})=>divided(P,I)],I:["I = P ÷ U",({P,U})=>divided(P,U)]}),
 speed:form("Weg, Zeit, Geschwindigkeit","mechanik","Für gleichförmige Bewegung oder als Durchschnittsgeschwindigkeit.",
  {v:f("Geschwindigkeit","m/s",20),s:f("Strecke","m",100),t:f("Zeit","s",5)},
  {v:["v = s ÷ t",({s,t})=>divided(s,t)],s:["s = v × t",({v,t})=>v*t],t:["t = s ÷ v",({s,v})=>divided(s,v)]}),
 force:form("Kraft, Masse, Beschleunigung","mechanik","Newtons zweites Gesetz: Beträge der resultierenden Kraft und Beschleunigung.",
  {F:f("Kraft","N",10),m:f("Masse","kg",2),a:f("Beschleunigung","m/s²",5)},
  {F:["F = m × a",({m,a})=>m*a],m:["m = F ÷ a",({F,a})=>divided(F,a)],a:["a = F ÷ m",({F,m})=>divided(F,m)]}),
 work:form("Mechanische Arbeit","mechanik","Die konstante Kraft wirkt in Bewegungsrichtung. Keine Berechnung für Winkel zwischen Kraft und Weg.",
  {W:f("Arbeit","J",30),F:f("Kraft","N",10),s:f("Weg","m",3)},
  {W:["W = F × s",({F,s})=>F*s],F:["F = W ÷ s",({W,s})=>divided(W,s)],s:["s = W ÷ F",({W,F})=>divided(W,F)]}),
 density:form("Dichte, Masse und Volumen","mechanik","Alle Eingaben in SI-Einheiten; 1 l entspricht 0,001 m³.",
  {rho:f("Dichte","kg/m³",1000),m:f("Masse","kg",5),V:f("Volumen","m³",.005)},
  {rho:["ρ = m ÷ V",({m,V})=>divided(m,V)],m:["m = ρ × V",({rho,V})=>rho*V],V:["V = m ÷ ρ",({m,rho})=>divided(m,rho)]}),
 pressure:form("Druck, Kraft und Fläche","mechanik","Die Kraft wirkt senkrecht auf die Fläche.",
  {p:f("Druck","Pa",200),F:f("Kraft","N",100),A:f("Fläche","m²",.5)},
  {p:["p = F ÷ A",({F,A})=>divided(F,A)],F:["F = p × A",({p,A})=>p*A],A:["A = F ÷ p",({F,p})=>divided(F,p)]}),
 percent:form("Prozentrechnung","wirtschaft","Grundwert, Prozentwert oder Prozentsatz berechnen. Grund- und Prozentwert haben dieselbe Einheit.",
  {W:f("Prozentwert","",20,-Infinity),G:f("Grundwert","",100,-Infinity),p:f("Prozentsatz","%",20,-Infinity)},
  {W:["W = G × p ÷ 100",({G,p})=>G*p/100],G:["G = 100 × W ÷ p",({W,p})=>divided(100*W,p)],p:["p = 100 × W ÷ G",({W,G})=>divided(100*W,G)]}),
 markup:form("Netto und Brutto mit Aufschlag","wirtschaft","Der Prozentsatz ist frei wählbar, zum Beispiel für Mehrwertsteuer oder Aufschläge. Keine Steuersatz-Empfehlung.",
  {B:f("Bruttobetrag","€",120),N:f("Nettobetrag","€",100),p:f("Aufschlag","%",20)},
  {B:["Brutto = Netto × (1 + p ÷ 100)",({N,p})=>N*(1+p/100)],N:["Netto = Brutto ÷ (1 + p ÷ 100)",({B,p})=>B/(1+p/100)],p:["p = (Brutto ÷ Netto − 1) × 100",({B,N})=>(divided(B,N)-1)*100]}),
 discount:form("Rabatt","wirtschaft","Ein einmaliger prozentualer Preisnachlass, ohne weitere Gebühren.",
  {N:f("Preis nach Rabatt","€",80),A:f("Ursprungspreis","€",100),p:{...f("Rabatt","%",20),max:100}},
  {N:["Endpreis = Ursprungspreis × (1 − p ÷ 100)",({A,p})=>A*(1-p/100)],A:["Ursprungspreis = Endpreis ÷ (1 − p ÷ 100)",({N,p})=>divided(N,1-p/100)],p:["p = (1 − Endpreis ÷ Ursprungspreis) × 100",({N,A})=>(1-divided(N,A))*100]}),
 interest:form("Einfache Zinsen","wirtschaft","Gleichbleibender Jahreszins ohne Zinseszins, Kosten oder Steuern. Dezimaljahre sind möglich.",
  {Z:f("Zinsen","€",150,-Infinity),K:f("Startkapital","€",1000),p:f("Jahreszins","%",3,-100),n:f("Laufzeit","Jahre",5)},
  {Z:["Z = K × p ÷ 100 × n",({K,p,n})=>K*p/100*n],K:["K = 100 × Z ÷ (p × n)",({Z,p,n})=>divided(100*Z,p*n)],p:["p = 100 × Z ÷ (K × n)",({Z,K,n})=>divided(100*Z,K*n)],n:["n = 100 × Z ÷ (K × p)",({Z,K,p})=>divided(100*Z,K*p)]}),
 compound:form("Zinseszins","wirtschaft","Konstanter Jahreszins, jährliche Verzinsung, volle Jahre, keine zusätzlichen Einzahlungen, Kosten oder Steuern.",
  {E:f("Endkapital","€",1159.2740743),K:f("Startkapital","€",1000),p:{...f("Jahreszins","%",3,-100),strictMin:true},n:{...f("Laufzeit","Jahre",5),integer:true}},
  {E:["Endkapital = Startkapital × (1 + p ÷ 100)ⁿ",({K,p,n})=>K*(1+p/100)**n],K:["Startkapital = Endkapital ÷ (1 + p ÷ 100)ⁿ",({E,p,n})=>divided(E,(1+p/100)**n)],p:["p = ((Endkapital ÷ Startkapital)^(1 ÷ n) − 1) × 100",({E,K,n})=>(divided(E,K)**divided(1,n)-1)*100]})
};
function validateField(value,field){
 if(value<field.min||(field.strictMin&&value===field.min)||(field.max!==undefined&&value>field.max))throw Error(field.label+": Wert außerhalb des zulässigen Bereichs.");
 if(field.integer&&!Number.isInteger(value))throw Error(field.label+": bitte eine ganze Zahl eingeben.");
}
function solve(id,target,inputs){
 if(!Object.hasOwn(formulas,id)||!Object.hasOwn(formulas[id].solutions,target))throw Error("Unbekannte Formel.");
 const fo=formulas[id],values={};
 for(const [name,field] of Object.entries(fo.fields)){
  if(name===target)continue;
  const value=inputs[name];if(typeof value!=="number"||!Number.isFinite(value))throw Error("Bitte alle Eingabefelder ausfüllen.");
  validateField(value,field);values[name]=value;
 }
 const result=finite(fo.solutions[target][1](values));validateField(result,fo.fields[target]);return result;
}
function displayNum(x){return converterNumber.format(Object.is(x,-0)?0:x);}
if(typeof module!=="undefined")module.exports={unitGroups,formulas,unitConvert,readAmount,solve,exchange};
if(typeof document!=="undefined"&&document.querySelector("#converter")){
 const $=s=>document.querySelector(s),params=new URLSearchParams(location.search);
 const views={einheiten:["units-view","Einheiten"],waehrungen:["currency-view","Währungen"],formeln:["formula-view","Formeln"]};
 const here=Object.hasOwn(views,params.get("bereich"))?params.get("bereich"):"einheiten";
 for(const [id,label] of Object.values(views))$("#"+id).hidden=label!==views[here][1];
 document.querySelectorAll("[data-convert-view]").forEach(a=>{if(a.dataset.convertView===here)a.setAttribute("aria-current","page");});
 $("#converter-crumb").textContent="Umrechner: "+views[here][1];
 const options=(select,items,val)=>{select.replaceChildren(...items.map(([id,text])=>new Option(text,id)));if(items.some(([k])=>k===val))select.value=val;};
 const output=(element,fn)=>{
  try{const t=fn();element.textContent=t??"";element.dataset.error="false";}
  catch(e){element.textContent=e.message;element.dataset.error="true";}
 };
 if(here==="einheiten"){
  const cat=$("#unit-category"),from=$("#unit-from"),to=$("#unit-to"),value=$("#unit-value"),res=$("#unit-result");
  options(cat,Object.entries(unitGroups).map(([id,g])=>[id,g.name]),"length");
  function calc(){output(res,()=>{const v=readAmount(value.value);return v===null?null:displayNum(unitConvert(cat.value,v,from.value,to.value))+" "+to.value;});}
  function configure(){const g=unitGroups[cat.value],o=g.units.map(x=>[x.id,x.id+" · "+x.name]);options(from,o,g.pair[0]);options(to,o,g.pair[1]);calc();}
  cat.addEventListener("change",configure);from.addEventListener("change",calc);to.addEventListener("change",calc);value.addEventListener("input",calc);
  $("#unit-swap").addEventListener("click",()=>{const old=from.value;from.value=to.value;to.value=old;calc();});
  configure();
 }
 if(here==="waehrungen"){
  const note=$("#currency-note"),from=$("#currency-from"),to=$("#currency-to"),value=$("#currency-value"),res=$("#currency-result"),swap=$("#currency-swap");
  fetch("./data/kurse.json").then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{
   if(!/^\d{4}-\d{2}-\d{2}$/.test(data.date)||data.rates?.EUR!==1||!Object.values(data.rates).every(v=>Number.isFinite(v)&&v>0))throw Error();
   const date=new Date(data.date+"T00:00:00Z");
   const age=(Date.now()-date)/86400000;
   note.textContent="EZB-Kursstand: "+new Intl.DateTimeFormat("de-DE",{dateStyle:"medium",timeZone:"UTC"}).format(date)+(age>7?" · Dieser Stand ist älter als sieben Tage.":"");
   const local=typeof Intl.DisplayNames==="function"?new Intl.DisplayNames(["de"],{type:"currency"}):null;
   const o=Object.keys(data.rates).sort((a,b)=>a==="EUR"?-1:b==="EUR"?1:a.localeCompare(b)).map(id=>[id,id+(local?" · "+local.of(id):"")]);
   options(from,o,"EUR");options(to,o,"USD");from.disabled=to.disabled=swap.disabled=false;
   function calc(){output(res,()=>{const v=readAmount(value.value);return v===null?null:new Intl.NumberFormat("de-DE",{style:"currency",currency:to.value}).format(exchange(v,from.value,to.value,data.rates));});}
   from.addEventListener("change",calc);to.addEventListener("change",calc);value.addEventListener("input",calc);
   swap.addEventListener("click",()=>{const old=from.value;from.value=to.value;to.value=old;calc();});calc();
  }).catch(()=>{note.textContent="Gerade sind keine verifizierten Kurse verfügbar.";});
 }
 if(here==="formeln"){
  const group=$("#formula-group"),type=$("#formula-type"),target=$("#formula-target"),fields=$("#formula-fields"),
   result=$("#formula-result"),context=$("#formula-context"),eq=$("#formula-equation"),session=new Map();
  options(group,[["elektrik","Physik · Elektrik"],["mechanik","Physik · Mechanik"],["wirtschaft","Wirtschaft"]],"elektrik");
  const fieldLabel=(fo,id)=>fo.fields[id].label+(fo.fields[id].unit?" ("+fo.fields[id].unit+")":"");
  function renderFields(){
   const id=type.value,fo=formulas[id],unknown=target.value;fields.replaceChildren();
   eq.textContent=fo.solutions[unknown][0];context.textContent=fo.context;
   const values=session.get(id)??new Map();session.set(id,values);const controls=[];
   function calc(){output(result,()=>{
    const args=Object.fromEntries(controls.map(([n,input])=>[n,readAmount(input.value)]));
    if(Object.values(args).some(x=>x===null))return null;
    const value=solve(id,unknown,args),unit=fo.fields[unknown].unit;
    return fo.fields[unknown].label+": "+displayNum(value)+(unit?" "+unit:"");
   });}
   for(const [key,field] of Object.entries(fo.fields)){
    if(key===unknown)continue;
    const label=document.createElement("label"),input=document.createElement("input");label.textContent=fieldLabel(fo,key);
    input.type="text";input.inputMode="decimal";input.autocomplete="off";input.value=values.get(key)??String(field.example).replace(".",",");
    input.addEventListener("input",()=>{values.set(key,input.value);calc();});
    label.append(input);fields.append(label);controls.push([key,input]);
   }
   calc();
  }
  function chooseFormula(){const fo=formulas[type.value];options(target,Object.keys(fo.solutions).map(k=>[k,fieldLabel(fo,k)]));renderFields();}
  function chooseGroup(){options(type,Object.entries(formulas).filter(([,fo])=>fo.group===group.value).map(([id,fo])=>[id,fo.name]));chooseFormula();}
  group.addEventListener("change",chooseGroup);type.addEventListener("change",chooseFormula);target.addEventListener("change",renderFields);chooseGroup();
 }
 window.addEventListener("rechner4m3:share",e=>{
  const url=new URL(e.detail.url);url.searchParams.set("bereich",here);e.detail.url=url.href;e.detail.title=views[here][1]+" · Rechner4M3";
 });
}
