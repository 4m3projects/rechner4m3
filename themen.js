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
function topicPath(area="",sub="",grade="",channel=""){
 const p=new URLSearchParams();
 if(area){p.set("thema",area);if(sub)p.set("unterthema",sub);}
 if(grade)p.set("klasse",grade);
 if(channel)p.set("kanal",channel);
 return "./themen.html"+(p.size?"?"+p:"");
}
function readTopicRoute(params,rows){
 const area=params.get("thema")||"",sub=params.get("unterthema")||"";
 if(!area)return {area:"",sub:"",missing:!!sub};
 if(!rows.some(r=>r[3]===area))return {area:"",sub:"",missing:true};
 if(sub&&!rows.some(r=>r[3]===area&&r[4]===sub))return {area,sub:"",missing:true};
 return {area,sub,missing:false};
}
function channelFor(value,channels){
 if(typeof value!=="string"||!value)return null;
 if(/^\d+$/.test(value))return channels[Number(value)]??null;
 return channels.find(c=>c.handle.toLowerCase()===value.toLowerCase())??null;
}
function newestFirst(items,dates){
 return items.map((item,order)=>({item,order,date:dates[item[1]]??""})).sort((a,b)=>b.date.localeCompare(a.date)||a.order-b.order).map(x=>x.item);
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
if(typeof module!=="undefined")module.exports={topicMatches,normalizeTopic,VIDEO_ID,topicPath,readTopicRoute,channelPreference,audienceFor,matchesGrade,normalizeGrade,audienceLabel,channelFor,newestFirst};
if(typeof document!=="undefined"&&document.querySelector("#topics-root")){
 const $=s=>document.querySelector(s),el=(tag,text,cls)=>Object.assign(document.createElement(tag),text?{textContent:text}:{},cls?{className:cls}:{});
 const search=$("#topic-search"),counter=$("#topic-count"),cards=$("#topic-videos"),more=$("#topic-more");
 const grade=normalizeGrade(new URLSearchParams((window.rechnerOffline?.url??location).search).get("klasse"));
 const channelKey="rechner4m3.themen.kanaele.v1",params=new URLSearchParams((window.rechnerOffline?.url??location).search);
 const directory=$("#topic-directory"),topicLinks=$("#topic-links"),results=$("#topic-results"),channelOptions=$("#topic-channel-options");
 const emptyActions=$("#topic-empty-actions");
 let allow=false,channels=[],rows=[],visible=VIDEO_PAGE,selected=null,route={area:"",sub:"",missing:false},activeChannel=null,dates={};
 const scopeIds=()=>activeChannel?new Set([activeChannel.id]):selected;
 const channelSlug=()=>activeChannel?.handle.toLowerCase()??"";
 const activePath=(area="",sub="",g=grade)=>topicPath(area,sub,g,channelSlug());
 try{allow=(window.rechnerOffline?.storage??localStorage).getItem("p4m3.ytVorschaubilder")==="ja";}catch{}
 function loadSelection(){try{return channelPreference((window.rechnerOffline?.storage??localStorage).getItem(channelKey),channels);}catch{return selected;}}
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
  $("#topic-all-channels").setAttribute("aria-disabled",String(n===channels.length));
  $("#topic-no-channels").setAttribute("aria-disabled",String(n===0));
  $("#topic-channel-summary").textContent=selected===null?"Alle "+channels.length+" ausgewählt":n+" von "+channels.length+" ausgewählt";
  channelOptions.querySelectorAll("input").forEach(i=>i.checked=selected===null||selected.has(i.value));
 }
 function setChannels(ids){
  selected=ids?.size===channels.length?null:ids;
  try{if(selected===null)(window.rechnerOffline?.storage??localStorage).removeItem(channelKey);else (window.rechnerOffline?.storage??localStorage).setItem(channelKey,JSON.stringify([...selected]));}catch{}
  updateChannelControls();renderDirectory();show(true);
 }
 function setupChannelControls(){
  channels.forEach((ch,i)=>{
   const card=el("div",null,"topic-channel-card");
   const a=link("",topicPath("","",grade,ch.handle.toLowerCase()),false);a.className="topic-directory-card";
   const count=rows.filter(v=>v[0]===i&&matchesGrade(grade?audienceFor(v):null,grade)).length;
   a.append(el("strong",ch.name),el("span",count===1?"1 Video":count+" Videos"));
   if(ch.coverage)a.append(el("small",ch.coverage));
   const label=el("label",null,"topic-channel-choice"),input=el("input");
   input.type="checkbox";input.value=ch.id;input.setAttribute("aria-label",ch.name+" im Filter");
   input.addEventListener("change",()=>{
    const next=new Set(selected??channels.map(c=>c.id));
    if(input.checked)next.add(ch.id);else next.delete(ch.id);
    setChannels(next);
   });
   label.append(input,el("span","Im Filter"));card.append(a,label);channelOptions.append(card);
  });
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
    const same=link(g?gradeLabel(g):"Alle Klassen",activePath(route.area,route.sub,g),false);
    if(g===grade)same.setAttribute("aria-current","true");
    same.dataset.grade=g;line.append(same);
   }
   if(grades.length>1)group.append(caption);
   group.append(line);box.append(group);
  }
  if(grade){
   choice.hidden=false;choice.append(document.createTextNode("Ausgewählt: "+gradeLabel(grade)+" · "),
    link("Alle Klassen anzeigen",activePath(route.area,route.sub,""),false));
   $("#topic-grade-settings").open=false;
  }
 }
 function updateGradeLinks(){
  $("#topic-grade-links").querySelectorAll("a").forEach(a=>{
   const url=new URL(activePath(route.area,route.sub,a.dataset.grade),(window.rechnerOffline?.url??location).href);
   if(search.value.trim())url.searchParams.set("q",search.value.trim().slice(0,200));
   a.href=url.href;
  });
 }
 function setupRoute(){
  route=readTopicRoute(params,rows);
  const title=route.sub||route.area||activeChannel?.name,desc=$("#topics-description");
  if(route.missing)desc.textContent="Dieser Themenlink ist nicht mehr verfügbar. Wähle unten eines der vorhandenen Themen.";
  if(!title)return;
  $("#topics-title").textContent=title;
  document.title=title+(activeChannel&&title!==activeChannel.name?" · "+activeChannel.name:"")+" · Rechner4M3";
  if(!route.missing){
   if(activeChannel)desc.textContent=route.area?"Lernvideos von "+activeChannel.name+" zu „"+title+"“.":"Entdecke die Themen dieses Kanals oder suche nach einem Video. Unter der Themenübersicht stehen die neuesten erfassten Videos.";
   else desc.textContent=route.sub?"Lernvideos zu „"+route.sub+"“ im Thema „"+route.area+"“.":"Wähle ein Unterthema oder durchsuche alle Videos zu „"+route.area+"“.";
  }
  $("#topic-search-label").textContent=activeChannel?"Bei "+activeChannel.name+" suchen":"In „"+title+"“ suchen";
  const crumb=$("#topics-crumb-current"),parts=[link("Themen",topicPath("","",grade),false),el("span","›")];
  if(activeChannel&&route.area)parts.push(link(activeChannel.name,activePath(),false),el("span","›"));
  if(route.sub)parts.push(link(route.area,activePath(route.area),false),el("span","›"));
  const current=el("span",title);current.setAttribute("aria-current","page");
  for(const element of parts)if(element.tagName==="SPAN")element.setAttribute("aria-hidden","true");
  crumb.replaceWith(...parts,current);
 }
 function setupChannelDirectory(){
  const box=$("#topic-channel-directory");
  box.hidden=!!activeChannel;
  if(activeChannel){
   const scope=$("#topic-channel-scope");scope.hidden=false;
   scope.append(el("strong","Nur "+activeChannel.name),link("Alle Kanäle",topicPath(route.area,route.sub,grade),false));
   scope.append(link("Zu den Videos","#topic-results",false));
  }
 }
 window.addEventListener("rechner4m3:share",e=>{
  if(!channels.length){e.detail.error="Die Themenliste wird noch geladen.";return;}
  e.detail.url=new URL(activePath(route.area,route.sub),(window.rechnerOffline?.url??location).href).href;
 });
 function renderDirectory(){
  if(route.sub)return;
  const scoped=rows.filter(v=>(!route.area||v[3]===route.area)&&(!activeChannel||channels[v[0]].id===activeChannel.id));
  const query=activeChannel?search.value.trim():"";
  const filtered=scoped.filter(v=>topicMatches(v,channels,{selectedIds:scopeIds(),grade,search:query}));
  const topicRows=activeChannel||grade?filtered:scoped;
  const col=route.area?4:3;
  const values=sortUnique(topicRows.map(v=>v[col]));
  const names=route.area?values:sortedAreas(values);
  const fragment=document.createDocumentFragment();
  for(const name of names){
   const path=route.area?activePath(route.area,name):activePath(name);
   const target=query?new URL(path,(window.rechnerOffline?.url??location).href):path;
   if(query)target.searchParams.set("q",query.slice(0,200));
   const count=filtered.filter(v=>v[col]===name).length;
   const a=link("",target,false);a.className="topic-directory-card";
   a.append(el("strong",name),el("span",count===1?"1 Video":count+" Videos"));
   if(!route.area){
    const labels=sortUnique(topicRows.filter(v=>v[3]===name).map(v=>v[4]));
    if(name!=="Einordnung offen")a.append(el("small",labels.slice(0,3).join(" · ")));
   }
   fragment.append(a);
  }
  topicLinks.replaceChildren(fragment);
  $("#topic-directory-title").textContent=route.area?"Unterthemen":activeChannel?"Themen bei "+activeChannel.name:"Themen entdecken";
  directory.dataset.hasTopics=String(!!names.length);
  directory.hidden=!names.length;
 }
 function show(reset=false){
  if(reset)visible=activeChannel&&!route.area&&!search.value.trim()&&!grade?12:VIDEO_PAGE;
  if(!channels.length)return;
  const searching=!!search.value.trim();
  directory.hidden=!!route.sub||directory.dataset.hasTopics!=="true"||(!activeChannel&&!route.area&&searching);
  results.hidden=!(activeChannel||route.area||searching||grade);
  if(results.hidden){cards.replaceChildren();more.hidden=true;return;}
  let found=rows.filter(row=>topicMatches(row,channels,{search:search.value,area:route.area,sub:route.sub,selectedIds:scopeIds(),grade}));
  if(activeChannel)found=newestFirst(found,dates);
  const title=$("#topic-result-title"),dateNote=$("#upload-date-note");
  title.textContent=activeChannel&&!searching&&!route.area&&!grade?"Neueste erfasste Videos":"Lernvideos";
  dateNote.hidden=!activeChannel||!found.some(v=>!dates[v[1]]);
  if(!dateNote.hidden)dateNote.textContent=found.some(v=>dates[v[1]])?"Videos mit bestätigtem Veröffentlichungsdatum stehen zuerst.":"Für diese Auswahl ist noch kein Veröffentlichungsdatum bestätigt.";
  counter.textContent=found.length ? "Zeige "+Math.min(visible,found.length)+" von "+found.length+(found.length===1?" Video":" Videos") : "Keine Videos für diese Auswahl gefunden.";
  emptyActions.replaceChildren();emptyActions.hidden=found.length>0;
  if(!found.length){
   if(!activeChannel&&selected!==null){
    const all=el("button","Mit allen Kanälen suchen");all.type="button";all.addEventListener("click",()=>{setChannels(null);search.focus();});emptyActions.append(all);
   }
   if(grade)emptyActions.append(link("Alle Klassen anzeigen",activePath(route.area,route.sub,""),false));
   if(route.area&&searching){
    const url=new URL(activePath(),(window.rechnerOffline?.url??location).href);url.searchParams.set("q",search.value);
    emptyActions.append(link("In allen Themen suchen",url.href,false));
   }
  }
  const fragment=document.createDocumentFragment();
  for(const [i,id,title,a,b,basis,summary] of found.slice(0,visible)){
   const ch=channels[i],url="./lernvideo.html?v="+id,c=el("article",null,"topic-card");
   if(allow){
    const preview=link("",url,false),img=el("img");img.alt="";img.width=320;img.height=180;img.loading="lazy";img.decoding="async";img.referrerPolicy="no-referrer";
    preview.setAttribute("aria-label",title+" zum Lernvideo");img.src="https://i.ytimg.com/vi/"+id+"/mqdefault.jpg";preview.append(img);c.append(preview);
   }
   const body=el("div",null,"topic-card-body"),h=el("h3");h.append(link(title,url,false));
   const tag=el("p",null,"topic-tag");tag.append(link(a,activePath(a),false),document.createTextNode(" › "),link(b,activePath(a,b),false));
   const by=el("p",null,"topic-by");
   by.append(link(ch.name,topicPath("","",grade,ch.handle.toLowerCase()),false));
   if(dates[id]){
    const time=el("time",new Intl.DateTimeFormat("de-DE",{dateStyle:"medium",timeZone:"UTC"}).format(new Date(dates[id]+"T00:00:00Z")));
    time.dateTime=dates[id];by.append(document.createTextNode(" · "),time);
   }else {
    by.append(document.createTextNode(" · "),el("span","Datum nicht bestätigt","topic-basis"));
   }
   body.append(by,h,tag,el("p",audienceLabel(audienceFor([i,id,title,a,b,basis,summary])),"topic-audience"));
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
 search.addEventListener("input",()=>{updateGradeLinks();if(activeChannel)renderDirectory();show(true);});
 $("#topic-all-channels").addEventListener("click",()=>{if(selected!==null&&selected.size!==channels.length)setChannels(null);});
 $("#topic-no-channels").addEventListener("click",()=>{if(channels.length&&(selected?.size??channels.length)>0)setChannels(new Set());});
 more.addEventListener("click",()=>{visible+=VIDEO_PAGE;show();});
 const read=async u=>{const r=await (window.rechnerOffline?.readData??fetch)(u);if(!r.ok)throw Error(r.status);return r.json();};
 Promise.all([read("./data/kanaele.json"),read("./data/themen.json"),read("./data/upload-dates.json").catch(()=>({}))]).then(([list,catalog,verified])=>{
  channels=list;rows=catalog.videos.filter(r=>channels[r[0]]&&VIDEO_ID.test(r[1]));
  selected=loadSelection();
  dates=Object.fromEntries(Object.entries(verified).filter(([id,date])=>VIDEO_ID.test(id)&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&!Number.isNaN(Date.parse(date))));
  activeChannel=channelFor(params.get("kanal"),channels);
  setupRoute();setupChannelControls();setupChannelDirectory();search.value=(params.get("q")||"").slice(0,200);setupGrades();updateGradeLinks();
  const date=new Intl.DateTimeFormat("de-DE",{dateStyle:"medium",timeZone:"UTC"}).format(new Date(catalog.stand+"T00:00:00Z"));
  $("#topic-channel-date").textContent="Stand: "+date+". Vollständig nur, wo der Umfang ausdrücklich genannt ist. Kategorien beruhen je nach Video auf Titel, Beschreibung oder der Übersicht des Kanals.";
  renderDirectory();show(true);
 }).catch(()=>{counter.textContent="Die Videoliste konnte nicht geladen werden. Lade die Seite bitte neu.";});
}
