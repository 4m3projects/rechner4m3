"use strict";
const normalizeTopic=s=>s.toLocaleLowerCase("de").normalize("NFD").replace(/\p{Diacritic}/gu,"").replace(/ß/g,"ss");
const VIDEO_ID=/^[\w-]{11}$/;
const VIDEO_PAGE=24;
function topicMatches(row,channels,{search="",area="",sub="",channel="",selectedIds=null}={}){
 const [i,,title,a,b,,summary]=row;
 if((selectedIds!==null&&!selectedIds.has(channels[i].id))||(channel!==""&&i!==Number(channel))||(area&&a!==area)||(sub&&b!==sub))return false;
 const text=normalizeTopic([title,a,b,summary??"",channels[i].name].join(" "));
 return normalizeTopic(search.trim()).split(/\s+/).every(word=>text.includes(word));
}
function topicPath(area="",sub=""){
 const p=new URLSearchParams();
 if(area){p.set("thema",area);if(sub)p.set("unterthema",sub);}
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
if(typeof module!=="undefined")module.exports={topicMatches,normalizeTopic,VIDEO_ID,topicPath,readTopicRoute,channelPreference};
if(typeof document!=="undefined"&&document.querySelector("#topics-root")){
 const $=s=>document.querySelector(s),el=(tag,text,cls)=>Object.assign(document.createElement(tag),text?{textContent:text}:{},cls?{className:cls}:{});
 const search=$("#topic-search"),counter=$("#topic-count"),cards=$("#topic-videos"),more=$("#topic-more"),consent=$("#yt-thumbs");
 const consentKey="p4m3.ytVorschaubilder",channelKey="rechner4m3.themen.kanaele.v1",params=new URLSearchParams(location.search);
 const directory=$("#topic-directory"),topicLinks=$("#topic-links"),results=$("#topic-results"),channelOptions=$("#topic-channel-options");
 const shareStatus=$("#topic-share-status"),shareFallback=$("#topic-share-fallback"),shareUrl=$("#topic-share-url"),emptyActions=$("#topic-empty-actions");
 let allow=false,channels=[],rows=[],visible=VIDEO_PAGE,selected=null,route={area:"",sub:"",missing:false};
 function allowFromStorage(){try{return localStorage.getItem(consentKey)==="ja";}catch{return allow;}}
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
  const parts=[link("Themen",topicPath(),false),el("span","›")];
  if(route.sub)parts.push(link(route.area,topicPath(route.area),false),el("span","›"));
  const current=el("span",title);current.setAttribute("aria-current","page");
  for(const element of parts)if(element.tagName==="SPAN")element.setAttribute("aria-hidden","true");
  crumb.replaceWith(...parts,current);
  const share=$("#topic-share");share.hidden=false;
  share.addEventListener("click",async()=>{
   const address=new URL(topicPath(route.area,route.sub),location.href).href;
   shareStatus.hidden=false;shareFallback.hidden=true;
   try{await navigator.clipboard.writeText(address);shareStatus.textContent="Themenlink kopiert.";}
   catch{shareStatus.textContent="Kopiere den Link aus dem markierten Feld.";shareUrl.value=address;shareFallback.hidden=false;shareUrl.focus();shareUrl.select();}
  });
 }
 function renderDirectory(){
  if(route.sub)return;
  const scoped=route.area?rows.filter(v=>v[3]===route.area):rows;
  const filtered=scoped.filter(v=>topicMatches(v,channels,{selectedIds:selected}));
  const col=route.area?4:3;
  const values=sortUnique(scoped.map(v=>v[col]));
  const names=route.area?values:sortedAreas(values);
  const fragment=document.createDocumentFragment();
  for(const name of names){
   const target=route.area?topicPath(route.area,name):topicPath(name);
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
  directory.hidden=!names.length;
 }
 function show(reset=false){
  if(reset)visible=VIDEO_PAGE;
  if(!channels.length)return;
  const searching=!!search.value.trim();
  directory.hidden=!!route.sub||(!route.area&&searching);
  results.hidden=!(route.area||searching);
  if(results.hidden){cards.replaceChildren();more.hidden=true;return;}
  const found=rows.filter(row=>topicMatches(row,channels,{search:search.value,area:route.area,sub:route.sub,selectedIds:selected}));
  counter.textContent=found.length ? "Zeige "+Math.min(visible,found.length)+" von "+found.length+(found.length===1?" Video":" Videos") : "Keine Videos für diese Auswahl gefunden.";
  emptyActions.replaceChildren();emptyActions.hidden=found.length>0;
  if(!found.length){
   if(selected!==null){
    const all=el("button","Mit allen Kanälen suchen");all.type="button";all.addEventListener("click",()=>{setChannels(null);search.focus();});emptyActions.append(all);
   }
   if(route.area&&searching){
    const url=new URL(topicPath(),location.href);url.searchParams.set("q",search.value);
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
   const tag=el("p",null,"topic-tag");tag.append(link(a,topicPath(a),false),document.createTextNode(" › "),link(b,topicPath(a,b),false));
   body.append(el("p",ch.name,"topic-by"),h,tag);
   if(summary)body.append(el("p",summary,"topic-summary"));
   body.append(el("p",basis==="archiv"?"Aus der öffentlichen Uploadliste":basis==="übersicht"?"Aus der Übersicht des Kanals":basis==="playlist"?"Aus der Playlist des Kanals":"Aus YouTube-Angaben eingeordnet","topic-basis"));
   c.append(body);fragment.append(c);
  }
  cards.replaceChildren(fragment);more.hidden=found.length<=visible;
 }
 function updateConsent(){consent.setAttribute("aria-pressed",String(allow));consent.textContent="YouTube-Vorschaubilder: "+(allow?"an":"aus");show();}
 allow=allowFromStorage();updateConsent();
 consent.addEventListener("click",()=>{allow=!allow;try{localStorage.setItem(consentKey,allow?"ja":"nein");}catch{}updateConsent();});
 window.addEventListener("storage",e=>{
  if(e.key===consentKey||e.key===null){allow=allowFromStorage();updateConsent();}
  if(channels.length&&(e.key===channelKey||e.key===null)){selected=loadSelection();updateChannelControls();renderDirectory();show(true);}
 });
 search.addEventListener("input",()=>show(true));
 $("#topic-all-channels").addEventListener("click",()=>setChannels(null));
 more.addEventListener("click",()=>{visible+=VIDEO_PAGE;show();});
 const read=async u=>{const r=await fetch(u);if(!r.ok)throw Error(r.status);return r.json();};
 Promise.all([read("./data/kanaele.json"),read("./data/themen.json")]).then(([list,catalog])=>{
  channels=list;rows=catalog.videos.filter(r=>channels[r[0]]&&VIDEO_ID.test(r[1]));
  selected=loadSelection();
  const old=params.get("kanal");
  if(old!==null&&/^\d+$/.test(old)&&channels[Number(old)])selected=new Set([channels[Number(old)].id]);
  setupRoute();setupChannelControls();search.value=(params.get("q")||"").slice(0,200);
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
