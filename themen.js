"use strict";
const normalizeTopic=s=>s.toLocaleLowerCase("de").normalize("NFD").replace(/\p{Diacritic}/gu,"").replace(/ß/g,"ss");
const VIDEO_ID=/^[\w-]{11}$/;
const VIDEO_PAGE=24;
const gradeNames={grundschule:"Grundschule",unterstufe:"Klasse 5–6",mittelstufe:"Klasse 7–10",oberstufe:"Oberstufe",studium:"Studium",offen:"Noch nicht eingeordnet"};
const gradeGroups={grundschule:[1,4],unterstufe:[5,6],mittelstufe:[7,10],oberstufe:[11,13]};
const gradeTopics={
 "Bruchrechnung":[5,7],"Prozent, Dreisatz und Zinsen":[7,9],
 "Terme":[7,9],"Gleichungssysteme":[8,10],"Quadratische Gleichungen":[9,10],
 "Lineare Funktionen":[7,10],"Quadratische Funktionen":[9,10],"Exponential- und Logarithmusfunktionen":[9,12],
 "Satz des Pythagoras":[8,10],"Trigonometrie":[9,11],"Körper":[5,10],
 "Ableitungen":[11,13],"Integrale":[12,13],"Grenzwerte und Stetigkeit":[11,13]
};
function normalizeGrade(value){return typeof value==="string"&&(/^(?:[1-9]|1[0-3])$/.test(value)||Object.hasOwn(gradeNames,value))?value:"";}
function audienceFor(row){
 const [,,,area,sub]=row,title=row[2].normalize("NFC");
 const explicit=title.match(/(?:\bklasse|\bjahrgangsstufe)\s*(1[0-3]|[1-9])\b(?:\s*(?:[–/–-]|bis|und|&)\s*(1[0-3]|[1-9])\b)?|\b(1[0-3]|[1-9])\.\s*(?:klasse|jahrgangsstufe)\b/i);
 if(explicit){
  const first=Number(explicit[1]||explicit[3]),last=Number(explicit[2]||first);
  return {range:[Math.min(first,last),Math.max(first,last)],basis:"Videotitel"};
 }
 if(/\b(?:Uni|Studium|Hochschule|Universität)\b/i.test(title))return {study:true,basis:"Videotitel"};
 if(/Doppelintegral|double integral|Differentialgleichung/i.test(title))return {study:true,basis:"Richtwert"};
 if(/Grundschule/i.test(title))return {range:[1,4],basis:"Videotitel"};
 if(/Oberstufe|Abitur|Mathe-Abi/i.test(title))return {range:[11,13],basis:"Videotitel"};
 let range;
 if(/\b(?:schriftliches?|schriftlich)\b/i.test(title)&&/addier|subtrah|multipl|divid|division|addition|subtraktion/i.test(title)){
  range=/komma|dezimal/i.test(title)?[5,6]:[3,4];
 }else if(/Zahlenmauer|Zahlenhäuser|Verliebte Zahlen|Zehnerübergang/i.test(title))range=[1,3];
 else if(/einmaleins|verdoppeln|halbieren/i.test(title))range=[2,4];
 else if(/\b(?:kombinatorik|permutation|laplace|baumdiagramm)\b/i.test(title))range=[7,10];
 else if(/arithmetisches mittel|median|säulendiagramm|strichliste/i.test(title)&&area==="Stochastik")range=[5,7];
 else if(/kreisberechnung|kreisumfang|kreisfläche|umfang und fläche von kreisen/i.test(title)&&area==="Geometrie")range=[7,10];
 else if(/winkelarten|winkelsatz|winkel messen|winkel zeichnen/i.test(title)&&area==="Geometrie")range=[5,8];
 else if(/Nullstellen|Schnittpunkt/i.test(title)&&area==="Funktionen"&&!/schar/i.test(title))range=[8,10];
 else range=Object.hasOwn(gradeTopics,sub)?gradeTopics[sub]:null;
 if(area==="Einordnung offen"||area==="Kanalvorstellung")range=null;
 return range?{range,basis:"Richtwert"}:null;
}
function matchesGrade(audience,grade){
 if(!grade)return true;
 if(grade==="offen")return audience===null;
 if(grade==="studium")return !!audience?.study;
 if(!audience?.range)return false;
 const n=Number(grade),target=Object.hasOwn(gradeGroups,grade)?gradeGroups[grade]:[n,n];
 return target[0]<=audience.range[1]&&target[1]>=audience.range[0];
}
function audienceLabel(audience){
 if(!audience)return "Klasse: noch nicht eingeordnet";
 const source=audience.basis==="Richtwert"?"ca. ":"";
 if(audience.study)return source+"Studium"+(source?"":" · laut Titel");
 const [first,last]=audience.range;
 return source+"Klasse "+first+(last===first?"":"–"+last)+(source?"":" · laut Titel");
}
function gradeLabel(grade){return gradeNames[grade]||("Klasse "+grade);}
function topicMatches(row,channels,{search="",area="",sub="",channel="",selectedIds=null,grade=""}={}){
 const [i,,title,a,b,,summary]=row;
 if(!matchesGrade(grade?audienceFor(row):null,grade))return false;
 if((selectedIds!==null&&!selectedIds.has(channels[i].id))||(channel!==""&&i!==Number(channel))||(area&&a!==area)||(sub&&b!==sub))return false;
 const text=normalizeTopic([title,a,b,summary??"",channels[i].name].join(" "));
 return normalizeTopic(search.trim()).split(/\s+/).every(word=>text.includes(word));
}
function topicPath(area="",sub="",grade=""){
 const p=new URLSearchParams();
 if(area){p.set("thema",area);if(sub)p.set("unterthema",sub);}
 if(grade)p.set("klasse",grade);
 return "./themen.html"+(p.size?"?"+p:"");
}
function readTopicRoute(params,rows){
 const area=params.get("thema")||"",sub=params.get("unterthema")||"";
 if(!area)return {area:"",sub:"",missing:!!sub};
 if(!rows.some(r=>r[3]===area))return {area:"",sub:"",missing:true};
 if(sub&&!rows.some(r=>r[3]===area&&r[4]===sub))return {area,sub:"",missing:true};
 return {area,sub,missing:false};
}
function channelPreference(raw,channels){
 try{
  const ids=JSON.parse(raw);
  if(!Array.isArray(ids)||ids.some(id=>typeof id!=="string"))return null;
  const known=new Set(channels.map(c=>c.id)),valid=ids.filter(id=>known.has(id));
  // An explicitly empty selection stays empty; stale IDs alone must not hide the whole catalog.
  return ids.length&&!valid.length?null:new Set(valid);
 }catch{return null;}
}
if(typeof module!=="undefined")module.exports={topicMatches,normalizeTopic,VIDEO_ID,topicPath,readTopicRoute,channelPreference,audienceFor,matchesGrade,normalizeGrade,audienceLabel};
if(typeof document!=="undefined"&&document.querySelector("#topics-root")){
 const $=s=>document.querySelector(s),el=(tag,text,cls)=>Object.assign(document.createElement(tag),text?{textContent:text}:{},cls?{className:cls}:{});
 const search=$("#topic-search"),counter=$("#topic-count"),cards=$("#topic-videos"),more=$("#topic-more");
 const grade=normalizeGrade(new URLSearchParams(location.search).get("klasse"));
 const channelKey="rechner4m3.themen.kanaele.v1",params=new URLSearchParams(location.search);
 const directory=$("#topic-directory"),topicLinks=$("#topic-links"),results=$("#topic-results"),channelOptions=$("#topic-channel-options");
 const emptyActions=$("#topic-empty-actions");
 let allow=false,channels=[],rows=[],visible=VIDEO_PAGE,selected=null,route={area:"",sub:"",missing:false};
 try{allow=localStorage.getItem("p4m3.ytVorschaubilder")==="ja";}catch{}
 function loadSelection(){try{return channelPreference(localStorage.getItem(channelKey),channels);}catch{return selected;}}
 function link(text,url,external=true){
  const a=el("a",text);a.href=url;
  if(external){a.target="_blank";a.rel="noopener noreferrer";}
  return a;
 }
 const sortUnique=list=>[...new Set(list)].sort((a,b)=>a.localeCompare(b,"de"));
 const priority=["Grundlagen","Algebra","Funktionen","Geometrie","Analysis","Stochastik"];
 function sortedAreas(values){return [...priority.filter(a=>values.includes(a)),...values.filter(a=>!priority.includes(a)&&a!=="Einordnung offen"),...values.filter(a=>a==="Einordnung offen")];}
 function updateChannelControls(){
  const n=selected?.size??channels.length;
  $("#topic-channel-summary").textContent=selected===null?"Kanäle · alle "+channels.length:"Kanäle · "+n+" von "+channels.length+" ausgewählt";
  channelOptions.querySelectorAll("input").forEach(i=>i.checked=selected===null||selected.has(i.value));
 }
 function setChannels(ids){
  selected=ids?.size===channels.length?null:ids;
  try{if(selected===null)localStorage.removeItem(channelKey);else localStorage.setItem(channelKey,JSON.stringify([...selected]));}catch{}
  updateChannelControls();renderDirectory();show(true);
 }
 function setupChannelControls(){
  for(const ch of channels){
   const label=el("label",null,"topic-channel-choice"),input=el("input");
   input.type="checkbox";input.value=ch.id;
   input.addEventListener("change",()=>{
    const next=new Set(selected??channels.map(c=>c.id));
    if(input.checked)next.add(ch.id);else next.delete(ch.id);
    setChannels(next);
   });
   label.append(input,el("span",ch.name));channelOptions.append(label);
  }
  updateChannelControls();
 }
 function setupGrades(){
  const box=$("#topic-grade-links"),choice=$("#topic-grade-choice"),sets=[
   ["Alle Klassen",[""]],["Grundschule",["grundschule","1","2","3","4"]],
   ["Sekundarstufe I",["unterstufe","5","6","mittelstufe","7","8","9","10"]],
   ["Oberstufe & Studium",["oberstufe","11","12","13","studium"]],["Ohne Zuordnung",["offen"]]
  ];
  for(const [title,grades] of sets){
   const group=el("div",null,"topic-grade-group"),caption=el("strong",title),line=el("div");
   for(const g of grades){
    const same=link(g?gradeLabel(g):"Alle Klassen",topicPath(route.area,route.sub,g),false);
    if(g===grade)same.setAttribute("aria-current","true");
    same.dataset.grade=g;line.append(same);
   }
   if(grades.length>1)group.append(caption);
   group.append(line);box.append(group);
  }
  if(grade){
   choice.hidden=false;choice.append(document.createTextNode("Ausgewählt: "+gradeLabel(grade)+" · "),
    link("Alle Klassen anzeigen",topicPath(route.area,route.sub),false));
   $("#topic-grade-settings").open=false;
  }
 }
 function updateGradeLinks(){
  $("#topic-grade-links").querySelectorAll("a").forEach(a=>{
   const url=new URL(topicPath(route.area,route.sub,a.dataset.grade),location.href);
   if(search.value.trim())url.searchParams.set("q",search.value.trim().slice(0,200));
   a.href=url.href;
  });
 }
 function setupRoute(){
  route=readTopicRoute(params,rows);
  const title=route.sub||route.area,desc=$("#topics-description");
  if(route.missing)desc.textContent="Dieser Themenlink ist nicht mehr verfügbar. Wähle unten eines der vorhandenen Themen.";
  if(!title)return;
  $("#topics-title").textContent=title;
  document.title=title+" · Mathe-Themen · Rechner4M3";
  if(!route.missing)desc.textContent=route.sub?"Lernvideos zu „"+route.sub+"“ im Thema „"+route.area+"“.":"Wähle ein Unterthema oder durchsuche alle Videos zu „"+route.area+"“.";
  $("#topic-search-label").textContent="In „"+title+"“ suchen";
  const crumb=$("#topics-crumb-current");
  const parts=[link("Themen",topicPath("","",grade),false),el("span","›")];
  if(route.sub)parts.push(link(route.area,topicPath(route.area,"",grade),false),el("span","›"));
  const current=el("span",title);current.setAttribute("aria-current","page");
  for(const element of parts)if(element.tagName==="SPAN")element.setAttribute("aria-hidden","true");
  crumb.replaceWith(...parts,current);
 }
 window.addEventListener("rechner4m3:share",e=>{
  if(!channels.length){e.detail.error="Die Themenliste wird noch geladen.";return;}
  e.detail.url=new URL(topicPath(route.area,route.sub,grade),location.href).href;
 });
 function renderDirectory(){
  if(route.sub)return;
  const scoped=route.area?rows.filter(v=>v[3]===route.area):rows;
  const filtered=scoped.filter(v=>topicMatches(v,channels,{selectedIds:selected,grade}));
  const col=route.area?4:3;
  const values=sortUnique((grade?filtered:scoped).map(v=>v[col]));
  const names=route.area?values:sortedAreas(values);
  const fragment=document.createDocumentFragment();
  for(const name of names){
   const target=route.area?topicPath(route.area,name,grade):topicPath(name,"",grade);
   const count=filtered.filter(v=>v[col]===name).length;
   const a=link("",target,false);a.className="topic-directory-card";
   a.append(el("strong",name),el("span",count===1?"1 Video":count+" Videos"));
   if(!route.area){
    const labels=sortUnique(scoped.filter(v=>v[3]===name).map(v=>v[4]));
    if(name!=="Einordnung offen")a.append(el("small",labels.slice(0,3).join(" · ")));
   }
   fragment.append(a);
  }
  topicLinks.replaceChildren(fragment);
  $("#topic-directory-title").textContent=route.area?"Unterthemen":"Themen entdecken";
  directory.dataset.hasTopics=String(!!names.length);
  directory.hidden=!names.length;
 }
 function show(reset=false){
  if(reset)visible=VIDEO_PAGE;
  if(!channels.length)return;
  const searching=!!search.value.trim();
  directory.hidden=!!route.sub||directory.dataset.hasTopics!=="true"||(!route.area&&searching);
  results.hidden=!(route.area||searching||grade);
  if(results.hidden){cards.replaceChildren();more.hidden=true;return;}
  const found=rows.filter(row=>topicMatches(row,channels,{search:search.value,area:route.area,sub:route.sub,selectedIds:selected,grade}));
  counter.textContent=found.length ? "Zeige "+Math.min(visible,found.length)+" von "+found.length+(found.length===1?" Video":" Videos") : "Keine Videos für diese Auswahl gefunden.";
  emptyActions.replaceChildren();emptyActions.hidden=found.length>0;
  if(!found.length){
   if(selected!==null){
    const all=el("button","Mit allen Kanälen suchen");all.type="button";all.addEventListener("click",()=>{setChannels(null);search.focus();});emptyActions.append(all);
   }
   if(grade)emptyActions.append(link("Alle Klassen anzeigen",topicPath(route.area,route.sub),false));
   if(route.area&&searching){
    const url=new URL(topicPath("","",grade),location.href);url.searchParams.set("q",search.value);
    emptyActions.append(link("In allen Themen suchen",url.href,false));
   }
  }
  const fragment=document.createDocumentFragment();
  for(const [i,id,title,a,b,basis,summary] of found.slice(0,visible)){
   const ch=channels[i],url="https://www.youtube.com/watch?v="+id,c=el("article",null,"topic-card");
   if(allow){
    const preview=link("",url),img=el("img");img.alt="";img.width=320;img.height=180;img.loading="lazy";img.decoding="async";img.referrerPolicy="no-referrer";
    preview.setAttribute("aria-label",title+" auf YouTube");img.src="https://i.ytimg.com/vi/"+id+"/mqdefault.jpg";preview.append(img);c.append(preview);
   }
   const body=el("div",null,"topic-card-body"),h=el("h3");h.append(link(title,url));
   const tag=el("p",null,"topic-tag");tag.append(link(a,topicPath(a,"",grade),false),document.createTextNode(" › "),link(b,topicPath(a,b,grade),false));
   body.append(el("p",ch.name,"topic-by"),h,tag,el("p",audienceLabel(audienceFor([i,id,title,a,b,basis,summary])),"topic-audience"));
   if(summary)body.append(el("p",summary,"topic-summary"));
   body.append(el("p",basis==="archiv"?"Aus der öffentlichen Uploadliste":basis==="übersicht"?"Aus der Übersicht des Kanals":basis==="playlist"?"Aus der Playlist des Kanals":"Aus YouTube-Angaben eingeordnet","topic-basis"));
   c.append(body);fragment.append(c);
  }
  cards.replaceChildren(fragment);more.hidden=found.length<=visible;
 }
 window.addEventListener("rechner4m3:thumbnails",e=>{allow=e.detail.enabled;show();});
 window.addEventListener("storage",e=>{
  if(channels.length&&(e.key===channelKey||e.key===null)){selected=loadSelection();updateChannelControls();renderDirectory();show(true);}
 });
 search.addEventListener("input",()=>{updateGradeLinks();show(true);});
 $("#topic-all-channels").addEventListener("click",()=>setChannels(null));
 more.addEventListener("click",()=>{visible+=VIDEO_PAGE;show();});
 const read=async u=>{const r=await fetch(u);if(!r.ok)throw Error(r.status);return r.json();};
 Promise.all([read("./data/kanaele.json"),read("./data/themen.json")]).then(([list,catalog])=>{
  channels=list;rows=catalog.videos.filter(r=>channels[r[0]]&&VIDEO_ID.test(r[1]));
  selected=loadSelection();
  const old=params.get("kanal");
  if(old!==null&&/^\d+$/.test(old)&&channels[Number(old)])selected=new Set([channels[Number(old)].id]);
  setupRoute();setupChannelControls();search.value=(params.get("q")||"").slice(0,200);setupGrades();updateGradeLinks();
  const channelBox=$("#topic-channels");
  for(let i=0;i<channels.length;i++){
   const ch=channels[i],li=el("li");
   li.append(link(ch.name,"https://www.youtube.com/@"+ch.handle),document.createTextNode(" · "+rows.filter(r=>r[0]===i).length+" Videos im Katalog · "));
   if(ch.coverage)li.append(document.createTextNode(ch.coverage+" · "));
   li.append(link(ch.sourceLabel,ch.source));channelBox.append(li);
  }
  const date=new Intl.DateTimeFormat("de-DE",{dateStyle:"medium",timeZone:"UTC"}).format(new Date(catalog.stand+"T00:00:00Z"));
  channelBox.after(el("p","Stand: "+date+". Vollständig nur, wo der Umfang ausdrücklich genannt ist. Kategorien beruhen je nach Video auf Titel, Beschreibung oder der Übersicht des Kanals.","graph-help"));
  renderDirectory();show(true);
 }).catch(()=>{counter.textContent="Die Videoliste konnte nicht geladen werden. Lade die Seite bitte neu.";});
}
