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
 percent:form("Prozentrechnung","preise","Grundwert, Prozentwert oder Prozentsatz berechnen. Grund- und Prozentwert haben dieselbe Einheit.",
  {W:f("Prozentwert","",20,-Infinity),G:f("Grundwert","",100,-Infinity),p:f("Prozentsatz","%",20,-Infinity)},
  {W:["W = G × p ÷ 100",({G,p})=>G*p/100],G:["G = 100 × W ÷ p",({W,p})=>divided(100*W,p)],p:["p = 100 × W ÷ G",({W,G})=>divided(100*W,G)]}),
 markup:form("Netto und Brutto mit Aufschlag","preise","Der Prozentsatz ist frei wählbar, zum Beispiel für Mehrwertsteuer oder Aufschläge. Keine Steuersatz-Empfehlung.",
  {B:f("Bruttobetrag","€",120),N:f("Nettobetrag","€",100),p:f("Aufschlag","%",20)},
  {B:["Brutto = Netto × (1 + p ÷ 100)",({N,p})=>N*(1+p/100)],N:["Netto = Brutto ÷ (1 + p ÷ 100)",({B,p})=>B/(1+p/100)],p:["p = (Brutto ÷ Netto − 1) × 100",({B,N})=>(divided(B,N)-1)*100]}),
 discount:form("Rabatt","preise","Ein einmaliger prozentualer Preisnachlass, ohne weitere Gebühren.",
  {N:f("Preis nach Rabatt","€",80),A:f("Ursprungspreis","€",100),p:{...f("Rabatt","%",20),max:100}},
  {N:["Endpreis = Ursprungspreis × (1 − p ÷ 100)",({A,p})=>A*(1-p/100)],A:["Ursprungspreis = Endpreis ÷ (1 − p ÷ 100)",({N,p})=>divided(N,1-p/100)],p:["p = (1 − Endpreis ÷ Ursprungspreis) × 100",({N,A})=>(1-divided(N,A))*100]}),
 interest:form("Einfache Zinsen","zinsen","Gleichbleibender Jahreszins ohne Zinseszins, Kosten oder Steuern. Dezimaljahre sind möglich.",
  {Z:f("Zinsen","€",150,-Infinity),K:f("Startkapital","€",1000),p:f("Jahreszins","%",3,-100),n:f("Laufzeit","Jahre",5)},
  {Z:["Z = K × p ÷ 100 × n",({K,p,n})=>K*p/100*n],K:["K = 100 × Z ÷ (p × n)",({Z,p,n})=>divided(100*Z,p*n)],p:["p = 100 × Z ÷ (K × n)",({Z,K,n})=>divided(100*Z,K*n)],n:["n = 100 × Z ÷ (K × p)",({Z,K,p})=>divided(100*Z,K*p)]}),
 compound:form("Zinseszins","zinsen","Konstanter Jahreszins, jährliche Verzinsung, volle Jahre, keine zusätzlichen Einzahlungen, Kosten oder Steuern.",
  {E:f("Endkapital","€",1159.2740743),K:f("Startkapital","€",1000),p:{...f("Jahreszins","%",3,-100),strictMin:true},n:{...f("Laufzeit","Jahre",5),integer:true}},
  {E:["Endkapital = Startkapital × (1 + p ÷ 100)ⁿ",({K,p,n})=>K*(1+p/100)**n],K:["Startkapital = Endkapital ÷ (1 + p ÷ 100)ⁿ",({E,p,n})=>divided(E,(1+p/100)**n)],p:["p = ((Endkapital ÷ Startkapital)^(1 ÷ n) − 1) × 100",({E,K,n})=>(divided(E,K)**divided(1,n)-1)*100]})
};
const formulaSections={
 mathe:[["algebra","Algebra"],["figuren","Geometrie: Flächen"],["koerper","Geometrie: Körper"]],
 physik:[["elektrik","Elektrotechnik"],["mechanik","Mechanik"]],
 wirtschaft:[["preise","Prozent und Preise"],["zinsen","Zinsen und Kapital"]]
};
const converterViews={
 einheiten:["units-view","Einheiten"],waehrungen:["currency-view","Währungen"],
 mathe:["formula-view","Mathe"],physik:["formula-view","Physik"],wirtschaft:["formula-view","Wirtschaft"],
 informatik:["informatics-view","Informatik"]
};
function formulaGroup(id){
 if(id==="pq")return "algebra";
 if(id==="resistors")return "elektrik";
 return Object.hasOwn(formulas,id)?formulas[id].group:null;
}
function formulaRoute(area,id,group){
 const normalizedGroup=group==="wirtschaft"?"preise":group;
 if(area!=="formeln")return Object.hasOwn(converterViews,area)?area:"einheiten";
 return Object.keys(formulaSections).find(k=>formulaSections[k].some(([name])=>name===(formulaGroup(id)??normalizedGroup)))??"physik";
}
const size=(name,unit,example)=>({...f(name,unit,example),strictMin:true});
const side=(name,example)=>size(name,"cm",example), area=(example)=>size("Flächeninhalt","cm²",example), volume=(example)=>size("Volumen","cm³",example);
function leg(h,other){
 if(h<=other)throw Error("Die Hypotenuse muss länger als jede Kathete sein.");
 return Math.sqrt(h-other)*Math.sqrt(h)*Math.sqrt(1+other/h);
}
Object.assign(formulas,{
 circleArea:form("Kreisfläche","figuren","Radius und Fläche eines Kreises. Der Radius ist der halbe Durchmesser.",{A:area(78.54),r:side("Radius",5)},
  {A:["A = π × r²",({r})=>Math.PI*r*r],r:["r = √(A ÷ π)",({A})=>Math.sqrt(A/Math.PI)]}),
 circleCirc:form("Kreisumfang","figuren","Der Umfang ist die Länge des Kreisrandes.",{U:side("Umfang",31.42),r:side("Radius",5)},
  {U:["U = 2 × π × r",({r})=>2*Math.PI*r],r:["r = U ÷ (2 × π)",({U})=>U/(2*Math.PI)]}),
 circleDiameter:form("Kreis: Radius und Durchmesser","figuren","Der Durchmesser verläuft durch den Kreismittelpunkt und ist doppelt so lang wie der Radius.",{d:side("Durchmesser",10),r:side("Radius",5)},
  {d:["d = 2 × r",({r})=>2*r],r:["r = d ÷ 2",({d})=>d/2]}),
 rectangle:form("Rechteck: Fläche","figuren","Multipliziere Länge und Breite. Beide Seitenlängen brauchen dieselbe Einheit.",{A:area(24),a:side("Länge a",6),b:side("Breite b",4)},
  {A:["A = a × b",({a,b})=>a*b],a:["a = A ÷ b",({A,b})=>A/b],b:["b = A ÷ a",({A,a})=>A/a]}),
 triangle:form("Dreieck: Fläche","figuren","Die Höhe h muss senkrecht auf der gewählten Grundseite g oder ihrer Verlängerung stehen.",{A:area(12),g:side("Grundseite g",6),h:side("Höhe h",4)},
  {A:["A = g × h ÷ 2",({g,h})=>g/2*h],g:["g = 2 × A ÷ h",({A,h})=>A/h*2],h:["h = 2 × A ÷ g",({A,g})=>A/g*2]}),
 pythagoras:form("Satz des Pythagoras","figuren","Nur bei rechtwinkligen Dreiecken. Die Hypotenuse c liegt gegenüber dem rechten Winkel.",{c:side("Hypotenuse c",5),a:side("Kathete a",3),b:side("Kathete b",4)},
  {c:["c = √(a² + b²)",({a,b})=>Math.hypot(a,b)],a:["a = √(c² − b²)",({b,c})=>leg(c,b)],b:["b = √(c² − a²)",({a,c})=>leg(c,a)]}),
 cylinder:form("Zylinder: Volumen","koerper","Für einen Kreiszylinder. Die Kreisfläche der Grundfläche wird mit der senkrechten Höhe multipliziert.",{V:volume(157.08),r:side("Radius r",5),h:side("Höhe h",2)},
  {V:["V = π × r² × h",({r,h})=>Math.PI*r*r*h],r:["r = √(V ÷ (π × h))",({V,h})=>Math.sqrt(V/Math.PI/h)],h:["h = V ÷ (π × r²)",({V,r})=>V/Math.PI/r/r]}),
 sphere:form("Kugel: Volumen","koerper","Der Radius reicht vom Mittelpunkt bis zur Kugeloberfläche.",{V:volume(113.10),r:side("Radius r",3)},
  {V:["V = 4/3 × π × r³",({r})=>4/3*Math.PI*r*r*r],r:["r = ∛(3V ÷ (4π))",({V})=>Math.cbrt(V*(3/(4*Math.PI)))]})
});
function totalResistance(mode,values){
 if(!["series","parallel"].includes(mode)||!values.length||!values.every(v=>Number.isFinite(v)&&v>=0))throw Error("Bitte nichtnegative Widerstände in Ohm eingeben.");
 if(mode==="series")return finite(values.reduce((sum,v)=>sum+v,0));
 const min=Math.min(...values);if(min===0)return 0;
 return min/values.reduce((sum,v)=>sum+min/v,0);
}
function solvePQ(p,q){
 if(![p,q].every(n=>Number.isFinite(n)&&Math.abs(n)<=1e100&&(n===0||Math.abs(n)>=1e-100)))throw Error("Bitte Werte von 10⁻¹⁰⁰ bis 10¹⁰⁰ (als Betrag) oder 0 eingeben.");
 const h=p/2, d=h*h-q;
 if(d<0)return {d,roots:[]};
 if(d===0)return {d,roots:[-h]};
 const far=-h-(h>=0?1:-1)*Math.sqrt(d);
 return {d,roots:[far,q/far].sort((a,b)=>a-b)};
}
const bases=[[2,"Binär"],[8,"Oktal"],[10,"Dezimal"],[16,"Hexadezimal"]];
function readInteger(input,base){
 if(!bases.some(([n])=>n===base))throw Error("Unbekanntes Zahlensystem.");
 let raw=String(input).trim().replace(/^−/,"-");
 if(!raw)return null;
 const negative=raw[0]==="-";raw=raw.replace(/^[+-]/,"");
 if(raw.length>256)throw Error("Bitte höchstens 256 Ziffern eingeben.");
 const valid={2:/^[01]+$/,8:/^[0-7]+$/,10:/^\d+$/,16:/^[0-9a-f]+$/i};
 if(!valid[base].test(raw))throw Error("Ungültige Ziffer für Basis "+base+". Bitte ohne Präfix und Trennzeichen eingeben.");
 return (negative?-1n:1n)*BigInt(({2:"0b",8:"0o",10:"",16:"0x"})[base]+raw);
}
const operations={
 and:["UND (A ∧ B)",(a,b)=>a&&b],or:["ODER (A ∨ B)",(a,b)=>a||b],
 xor:["Exklusives ODER (A ⊕ B)",(a,b)=>a!==b],not:["NICHT (¬A)",a=>!a],
 implies:["Implikation (A → B)",(a,b)=>!a||b],equiv:["Äquivalenz (A ↔ B)",(a,b)=>a===b]
};
function logicTable(id){
 if(!Object.hasOwn(operations,id))throw Error("Unbekannte Verknüpfung.");
 const inputs=id==="not"?[[0],[1]]:[[0,0],[0,1],[1,0],[1,1]];
 return inputs.map(r=>[...r,Number(operations[id][1](...r.map(Boolean)))]);
}
const formulaVideoIds={
 pq:["Xse_M-OY9W0","EwITpDN5W1w","9NYRK-hA8sk"],
 circleArea:["CAjWHNvYCU0","viyy0vDLJvw","suzwj9mYEJg"],circleCirc:["CAjWHNvYCU0","AP4md4rF_fc"],
 rectangle:["F9OEh_AGzN8","-lwNf1BUstI"],triangle:["UZSU-leMOKc"],
 pythagoras:["i3BfeegFl_0","2SmXe2BkCgU","66LCWQlzM_g"],
 cylinder:["JmTtpD7Q8jo","f0WLlQwmLvE"],sphere:["3VET9xmk_HY","BBiCCVEJrYA"]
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
const converterScientific=new Intl.NumberFormat("de-DE",{notation:"scientific",maximumSignificantDigits:12});
function displayNum(x){const a=Math.abs(x);return (a&&(a<1e-8||a>=1e12)?converterScientific:converterNumber).format(Object.is(x,-0)?0:x);}
if(typeof module!=="undefined")module.exports={unitGroups,formulas,unitConvert,readAmount,solve,exchange,solvePQ,readInteger,logicTable,totalResistance,formulaVideoIds,formulaRoute};
if(typeof document!=="undefined"&&document.querySelector("#converter")){
 const $=s=>document.querySelector(s),params=new URLSearchParams((window.rechnerOffline?.url??location).search);
 const views=converterViews;
 const here=formulaRoute(params.get("bereich"),params.get("formel"),params.get("gruppe"));
 const subject=Object.hasOwn(formulaSections,here);
 for(const id of new Set(Object.values(views).map(([id])=>id)))$("#"+id).hidden=id!==views[here][0];
 if(subject)$("#formula-title").textContent=views[here][1];
 document.querySelectorAll("[data-convert-view]").forEach(a=>{if(a.dataset.convertView===here)a.setAttribute("aria-current","page");});
 const areaPath=params.get("bereich"),hasSubpage=areaPath==="formeln"||areaPath===here;
 $("#converter-crumb-home").hidden=$("#converter-crumb-divider").hidden=!hasSubpage;
 $("#converter-crumb").textContent=hasSubpage?views[here][1]:"Umrechner";
 function showSubCrumb(label){
  const area=$("#converter-crumb-section");
  area.textContent=views[here][1];area.href="./umrechner.html?bereich="+here;
  area.hidden=$("#converter-crumb-section-divider").hidden=false;
  $("#converter-crumb").textContent=label;
 }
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
  (window.rechnerOffline?.readData??fetch)("./data/kurse.json").then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{
   if(!/^\d{4}-\d{2}-\d{2}$/.test(data.date)||data.rates?.EUR!==1||!Object.values(data.rates).every(v=>Number.isFinite(v)&&v>0))throw Error();
   const date=new Date(data.date+"T00:00:00Z");
   const age=(Date.now()-date)/86400000;
   note.textContent=(window.rechnerOffline?"Offline · EZB-Kursstand: ":"EZB-Kursstand: ")+new Intl.DateTimeFormat("de-DE",{dateStyle:"medium",timeZone:"UTC"}).format(date)+(age>7?" · Dieser Stand ist älter als sieben Tage.":"");
   const local=typeof Intl.DisplayNames==="function"?new Intl.DisplayNames(["de"],{type:"currency"}):null;
   const o=Object.keys(data.rates).sort((a,b)=>a==="EUR"?-1:b==="EUR"?1:a.localeCompare(b)).map(id=>[id,id+(local?" · "+local.of(id):"")]);
   options(from,o,"EUR");options(to,o,"USD");from.disabled=to.disabled=swap.disabled=false;
   function calc(){output(res,()=>{const v=readAmount(value.value);return v===null?null:new Intl.NumberFormat("de-DE",{style:"currency",currency:to.value}).format(exchange(v,from.value,to.value,data.rates));});}
   from.addEventListener("change",calc);to.addEventListener("change",calc);value.addEventListener("input",calc);
   swap.addEventListener("click",()=>{const old=from.value;from.value=to.value;to.value=old;calc();});calc();
  }).catch(()=>{note.textContent="Gerade sind keine verifizierten Kurse verfügbar.";});
 }
 const node=(tag,value)=>Object.assign(document.createElement(tag),value===undefined?{}:{textContent:value});
 function setupCircuit(){
  const inputs=$("#circuit-inputs"),add=$("#circuit-add"),out=$("#circuit-result"),drawing=$("#circuit-drawing"),help=$("#circuit-help"),check=$("#circuit-check");
  let mode="series",parts=[{value:"100"},{value:"220"}];
  const toggles=[...document.querySelectorAll("[data-circuit]")];
  const xmlns="http://www.w3.org/2000/svg";
  function shape(tag,attrs,label){
   const el=document.createElementNS(xmlns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
   if(label)el.textContent=label;return el;
  }
  function draw(){
   const series=mode==="series",n=parts.length,w=series?n*77+48:300,h=series?92:n*47+43;
   const svg=shape("svg",{viewBox:"0 0 "+w+" "+h,role:"img","aria-label":series?n+" Widerstände hintereinander":n+" Widerstände in getrennten parallelen Zweigen"});
   const lines=shape("g",{stroke:"currentColor","stroke-width":2,fill:"none"});
   const labels=shape("g",{fill:"currentColor","font-family":"system-ui","font-size":15,"text-anchor":"middle"});
   const wire=(x1,y1,x2,y2)=>lines.append(shape("line",{x1,y1,x2,y2}));
   const box=(x,y,j)=>{lines.append(shape("rect",{x,y:y-9,width:50,height:18}));labels.append(shape("text",{x:x+25,y:y-14},"R"+(j+1)));};
   const port=(x,y)=>lines.append(shape("circle",{cx:x,cy:y,r:3}));
   if(series){
    const y=49;port(13,y);port(w-13,y);let start=16;
    parts.forEach((_,i)=>{const x=39+i*77;wire(start,y,x,y);box(x,y,i);start=x+50;});wire(start,y,w-16,y);
   }else{
    const top=25,bottom=53+(n-1)*47;port(13,top);port(w-13,top);wire(16,top,55,top);wire(245,top,w-16,top);
    wire(55,top,55,bottom);wire(245,top,245,bottom);
    parts.forEach((_,i)=>{const y=53+i*47;wire(55,y,125,y);box(125,y,i);wire(175,y,245,y);});
   }
   svg.append(lines,labels);drawing.replaceChildren(svg);
  }
  function calc(){
   check.textContent="";output(out,()=>{
    const vals=parts.map(p=>readAmount(p.value));if(vals.some(x=>x===null))return null;
    const value=totalResistance(mode,vals);
    check.textContent=mode==="series"?"Addiere "+vals.map(v=>displayNum(v)+" Ω").join(" + ")+".":value===0?
     "Ein Zweig mit 0 Ω überbrückt die anderen Zweige im idealisierten Modell.":"Bei mindestens zwei positiven Widerständen ist der Gesamtwiderstand kleiner als der kleinste Einzelwiderstand.";
    return "Gesamtwiderstand: "+displayNum(value)+" Ω";
   });
  }
  function sync(){
   const series=mode==="series";
   toggles.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.circuit===mode)));
   help.textContent=series?"Der Strom hat nur einen Weg. Die Widerstände addieren sich.":"Alle Zweige liegen zwischen denselben zwei Anschlüssen. Darum addiert man die Kehrwerte.";
   draw();calc();
  }
  function controls(focus){
   inputs.replaceChildren(...parts.map((p,i)=>{
    const row=node("div");row.className="convert-grid";
    const field=node("label","R"+(i+1)+" (Ω)"),input=node("input");
    input.type="text";input.inputMode="decimal";input.autocomplete="off";input.value=p.value;
    input.addEventListener("input",()=>{p.value=input.value;calc();});
    const remove=node("button","−");remove.type="button";remove.disabled=parts.length<=2;remove.setAttribute("aria-label","Widerstand R"+(i+1)+" entfernen");
    remove.addEventListener("click",()=>{parts.splice(i,1);controls(Math.min(i,parts.length-1));});
    field.append(input);row.append(field,remove);return row;
   }));
   add.disabled=parts.length>=6;sync();if(focus!==undefined)inputs.querySelectorAll("input")[focus]?.focus();
  }
  toggles.forEach(b=>b.addEventListener("click",()=>{mode=b.dataset.circuit;sync();}));
  add.addEventListener("click",()=>{if(parts.length<6){parts.push({value:"100"});controls(parts.length-1);}});
  return controls;
 }
 if(subject){
  const group=$("#formula-group"),type=$("#formula-type"),target=$("#formula-target"),fields=$("#formula-fields"),
   result=$("#formula-result"),context=$("#formula-context"),eq=$("#formula-equation"),session=new Map(),
   steps=$("#formula-steps"),videos=$("#formula-videos"),videoList=$("#formula-video-list"),illustration=$("#formula-illustration");
  const requested=params.get("formel"), requestedGroup=params.get("gruppe")==="wirtschaft"?"preise":params.get("gruppe"),
   groups=formulaSections[here];
  options(group,groups,formulaGroup(requested)??requestedGroup);
  if(here==="physik"){
   $("#formula-group-label").hidden=true;$("#physics-nav").hidden=false;
   for(const a of document.querySelectorAll("[data-physics-view]")){
    if(a.dataset.physicsView===group.value){a.setAttribute("aria-current","page");showSubCrumb(a.textContent);}
   }
  }
  const fieldLabel=(fo,id)=>fo.fields[id].label+(fo.fields[id].unit?" ("+fo.fields[id].unit+")":"");
  let thumbs=$("#yt-thumbs").getAttribute("aria-pressed")==="true",catalogPromise;
  const getData=path=>(window.rechnerOffline?.readData??fetch)("./data/"+path+".json").then(r=>{if(!r.ok)throw Error();return r.json();});
  function syncThumbnails(){
   videoList.querySelectorAll("article").forEach(card=>{
    if(!thumbs){card.querySelector(".formula-thumb")?.remove();return;}
    if(card.querySelector(".formula-thumb"))return;
    const a=card.querySelector("h3 a").cloneNode();
    const label=a.textContent;a.textContent="";a.className="formula-thumb";a.setAttribute("aria-label",label+" als Lernvideo öffnen");
    const img=node("img");img.alt="";img.width=480;img.height=360;img.loading="lazy";
    img.src="https://i.ytimg.com/vi/"+card.dataset.video+"/hqdefault.jpg";
    img.addEventListener("error",()=>a.remove(),{once:true});a.append(img);card.prepend(a);
   });
  }
  window.addEventListener("rechner4m3:thumbnails",e=>{thumbs=e.detail.enabled;syncThumbnails();});
  function renderVideos(id){
   videos.hidden=true;videoList.replaceChildren();
   if(!Object.hasOwn(formulaVideoIds,id))return;
   catalogPromise??=Promise.all([getData("themen"),getData("kanaele")]);
   catalogPromise.then(([catalog,channels])=>{
    if(type.value!==id)return;
    const index=new Map(catalog.videos.map(row=>[row[1],row]));
    const out=[];
    for(const video of formulaVideoIds[id]){
     const v=index.get(video), ch=v&&channels[v[0]];
     if(!ch)continue;
     const a=node("a",v[2]);a.href="./lernvideo.html?v="+video;
     const h=node("h3");h.append(a);const body=node("div");body.className="topic-card-body";
     const by=node("p",ch.name);by.className="topic-by";body.append(h,by);
     const card=node("article");card.className="topic-card";card.dataset.video=video;card.append(body);out.push(card);
    }
    videoList.replaceChildren(...out);videos.hidden=!out.length;syncThumbnails();
   }).catch(()=>{catalogPromise=undefined;});
  }
  function drawShape(id){
   const circle=["circleArea","circleCirc","circleDiameter"].includes(id);
   const shapes=circle?'<circle cx="130" cy="68" r="52" stroke="currentColor"/><path d="M78 68H182" stroke="currentColor" opacity=".45"/><path d="M130 68H182" stroke="currentColor"/><circle cx="130" cy="68" r="3" fill="currentColor"/><text x="150" y="58">r</text>':
    id==="pythagoras"?'<path d="M68 19V115H237Z M68 99H84V115" stroke="currentColor"/><text x="53" y="70">a</text><text x="146" y="132">b</text><text x="155" y="61">c</text>':
    id==="pq"?'<path d="M30 92H270M150 132V12" stroke="currentColor" opacity=".55"/><path d="M59 12Q150 228 241 12" stroke="currentColor"/><circle cx="103.7" cy="92" r="3" fill="currentColor"/><circle cx="196.3" cy="92" r="3" fill="currentColor"/><text x="98" y="108">x₁</text><text x="192" y="108">x₂</text><text x="273" y="96">x</text><text x="156" y="15">y</text>':"";
   illustration.hidden=!shapes;
   $("#formula-illustration-art").innerHTML=shapes?'<svg viewBox="0 0 300 140" aria-hidden="true" fill="none" stroke-width="2">'+shapes.replaceAll('<text ','<text fill="currentColor" font-family="system-ui" font-size="14" ')+'</svg>':"";
   $("#formula-illustration-caption").textContent=circle?"Vom Mittelpunkt bis zum Kreisrand liegt der Radius r. Der Durchmesser geht von Rand zu Rand durch die Mitte.":
    id==="pythagoras"?"Die beiden Katheten a und b bilden den rechten Winkel. Die gegenüberliegende Seite c ist die Hypotenuse.":
    "Beispiel mit zwei Lösungen: Die Parabel schneidet die x-Achse bei x₁ und x₂. An diesen Stellen ist der Funktionswert null.";
  }
  const circuit=setupCircuit();
  function renderFields(){
   const id=type.value,fo=formulas[id],unknown=target.value,pq=id==="pq",isCircuit=id==="resistors";fields.replaceChildren();
   result.hidden=steps.hidden=isCircuit;$("#circuit-tool").hidden=!isCircuit;
   steps.textContent="";renderVideos(id);drawShape(id);
   eq.textContent=pq?"x₁,₂ = −p/2 ± √((p/2)² − q)":isCircuit?"Reihe: Rges = Σ Rᵢ · Parallel: 1/Rges = Σ (1/Rᵢ)":fo.solutions[unknown][0];
   context.textContent=pq?"Die p-q-Formel löst x² + p·x + q = 0. Ist der Faktor vor x² nicht 1, teile zuerst die ganze Gleichung durch diesen Faktor.":isCircuit?"Schalte dieselben Widerstände in Reihe oder parallel und vergleiche die Ergebnisse.":fo.context;
   if(isCircuit){circuit();return;}
   const inputs=pq?{p:f("p · Koeffizient vor x","",-5,-Infinity),q:f("q · Konstanter Term","",6,-Infinity)}:fo.fields;
   const values=session.get(id)??new Map();session.set(id,values);const controls=[];
   function calc(){steps.textContent="";output(result,()=>{
    const args=Object.fromEntries(controls.map(([n,input])=>[n,readAmount(input.value)]));
    if(Object.values(args).some(x=>x===null))return null;
    if(pq){
     const {p,q}=args,{d,roots}=solvePQ(p,q);
     steps.textContent="1. p halbieren: p/2 = "+displayNum(p/2)+"\n2. Quadrieren und q abziehen: (p/2)² − q = "+displayNum(d)+"\n3. "+(d<0?"Ein negativer Wert unter der Wurzel ergibt keine reelle Lösung.":d===0?"Die Wurzel ist null. Beide Lösungswege ergeben dieselbe Zahl.":"Addiere und subtrahiere die Wurzel "+displayNum(Math.sqrt(d))+" zum bzw. vom Wert −p/2 = "+displayNum(-p/2)+".");
     return roots.length===0?"Keine reelle Lösung":roots.length===1?"Doppelte Lösung: x = "+displayNum(roots[0]):"x₁ = "+displayNum(roots[0])+" · x₂ = "+displayNum(roots[1]);
    }
    const value=solve(id,unknown,args),unit=fo.fields[unknown].unit;
    if(["figuren","koerper"].includes(fo.group))steps.textContent="Setze "+Object.entries(args).map(([k,v])=>k+" = "+displayNum(v)+" "+fo.fields[k].unit).join(" und ")+" in die Formel oben ein.";
    return fo.fields[unknown].label+": "+displayNum(value)+(unit?" "+unit:"");
   });}
   for(const [key,field] of Object.entries(inputs)){
    if(key===unknown)continue;
    const label=node("label",pq?field.label:fieldLabel(fo,key)),input=node("input");
    input.type="text";input.inputMode="decimal";input.autocomplete="off";input.value=values.get(key)??String(field.example).replace(".",",");
    input.addEventListener("input",()=>{values.set(key,input.value);calc();});
    label.append(input);fields.append(label);controls.push([key,input]);
   }
   calc();
  }
  function chooseFormula(wanted){
   const fo=formulas[type.value];$("#formula-target-label").hidden=!fo;
   if(fo)options(target,Object.keys(fo.solutions).map(k=>[k,fieldLabel(fo,k)]),wanted);
   else target.replaceChildren();
   renderFields();
  }
  function chooseGroup(wanted,wantedTarget){
   const items=Object.entries(formulas).filter(([,fo])=>fo.group===group.value).map(([id,fo])=>[id,fo.name]);
   if(group.value==="algebra")items.push(["pq","p-q-Formel"]);
   if(group.value==="elektrik")items.push(["resistors","Widerstände: Reihe und parallel"]);
   options(type,items,wanted);$("#fermat-note").hidden=group.value!=="algebra";chooseFormula(wantedTarget);
  }
  group.addEventListener("change",()=>chooseGroup());type.addEventListener("change",()=>chooseFormula());target.addEventListener("change",renderFields);chooseGroup(requested,params.get("gesucht"));
 }
 if(here==="informatik"){
  const it=params.get("werkzeug")==="logik"?"logik":"zahlensysteme";
  $("#bases-tool").hidden=it==="logik";$("#logic-tool").hidden=it!=="logik";
  document.querySelectorAll("[data-it-view]").forEach(a=>{if(a.dataset.itView===it){a.setAttribute("aria-current","page");showSubCrumb(a.textContent);}});
  if(it==="zahlensysteme"){
   const from=$("#base-from"),value=$("#base-value"),results=$("#base-results"),err=$("#base-error");
   options(from,bases.map(([id,n])=>[String(id),n+" (Basis "+id+")"]),"2");
   function calc(){
    let number;try{number=readInteger(value.value,Number(from.value));err.textContent="";}catch(e){err.textContent=e.message;number=null;}
    results.replaceChildren(...(number===null?[]:bases.map(([base,label])=>{
     const block=node("div");block.append(node("dt",label+" ("+base+")"),node("dd",number.toString(base).toUpperCase()));return block;
    })));
   }
   from.addEventListener("change",calc);value.addEventListener("input",calc);calc();
  }else{
   const op=$("#logic-op"),a=$("#logic-a"),b=$("#logic-b"),res=$("#logic-result"),table=$("#logic-table");
   options(op,Object.entries(operations).map(([id,[label]])=>[id,label]),"and");
   function calc(){
    const unary=op.value==="not";$("#logic-b-label").hidden=unary;
    const row=(items,tag)=>{const tr=node("tr");for(const item of items){const cell=node(tag,String(item));if(tag==="th")cell.scope="col";tr.append(cell);}return tr;};
    table.tHead.replaceChildren(row(unary?["A","Ergebnis"]:["A","B","Ergebnis"],"th"));
    table.tBodies[0].replaceChildren(...logicTable(op.value).map(values=>{
     const tr=row(values,"td");
     if(values[0]===Number(a.value)&&(unary||values[1]===Number(b.value))){
      tr.className="is-current";tr.setAttribute("aria-current","true");const n=values.at(-1);res.textContent="Ergebnis: "+n+" · "+(n?"wahr":"falsch");
     }
     return tr;
    }));
   }
   for(const s of [op,a,b])s.addEventListener("change",calc);calc();
  }
 }
 window.addEventListener("rechner4m3:share",e=>{
  const url=new URL(e.detail.url);url.searchParams.set("bereich",here);
  if(subject){if(here==="physik")url.searchParams.set("gruppe",$("#formula-group").value);else url.searchParams.delete("gruppe");url.searchParams.set("formel",$("#formula-type").value);const target=$("#formula-target").value;if(target)url.searchParams.set("gesucht",target);else url.searchParams.delete("gesucht");}
  if(here==="informatik")url.searchParams.set("werkzeug",$("#logic-tool").hidden?"zahlensysteme":"logik");
  e.detail.url=url.href;e.detail.title=views[here][1]+" · Rechner4M3";
 });
}
