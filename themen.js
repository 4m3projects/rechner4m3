"use strict";
const normalizeTopic=s=>s.toLocaleLowerCase("de").normalize("NFD").replace(/\p{Diacritic}/gu,"").replace(/ß/g,"ss");
const VIDEO_ID=/^[\w-]{11}$/;
const VIDEO_PAGE=24;
function topicMatches(row,channels,{search="",area="",sub="",channel=""}={}){
 const [i,,title,a,b,,summary]=row;
 if((channel!==""&&i!==Number(channel))||(area&&a!==area)||(sub&&b!==sub))return false;
 const text=normalizeTopic([title,a,b,summary??"",channels[i].name].join(" "));
 return normalizeTopic(search.trim()).split(/\s+/).every(word=>text.includes(word));
}
if(typeof module!=="undefined")module.exports={topicMatches,normalizeTopic,VIDEO_ID};
if(typeof document!=="undefined"&&document.querySelector("#topics-root")){
 const $=s=>document.querySelector(s),el=(tag,text,cls)=>Object.assign(document.createElement(tag),text?{textContent:text}:{},cls?{className:cls}:{});
 const search=$("#topic-search"),area=$("#topic-area"),sub=$("#topic-sub"),channel=$("#topic-channel"),counter=$("#topic-count"),cards=$("#topic-videos"),more=$("#topic-more"),consent=$("#yt-thumbs");
 const consentKey="p4m3.ytVorschaubilder",params=new URLSearchParams(location.search);
 let allow=false,channels=[],rows=[],visible=VIDEO_PAGE;
 function allowFromStorage(){try{return localStorage.getItem(consentKey)==="ja";}catch{return allow;}}
 function link(text,url){
  const a=el("a",text);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a;
 }
 function fill(select,placeholder,items,keep=select.value){
  select.replaceChildren(new Option(placeholder,""),...items.map(([l,v])=>new Option(l,v)));
  if(items.some(([,v])=>v===keep))select.value=keep;
 }
 const sortUnique=list=>[...new Set(list)].sort((a,b)=>a.localeCompare(b,"de"));
 function setSub(keep=sub.value){
  fill(sub,"Alle Unterthemen",sortUnique(rows.filter(r=>!area.value||r[3]===area.value).map(r=>r[4])).map(s=>[s,s]),keep);
 }
 function show(reset=false){
  if(reset)visible=VIDEO_PAGE;
  if(!channels.length)return;
  const found=rows.filter(row=>topicMatches(row,channels,{search:search.value,area:area.value,sub:sub.value,channel:channel.value}));
  counter.textContent=found.length ? "Zeige "+Math.min(visible,found.length)+" von "+found.length+(found.length===1?" Video":" Videos") : "Keine Videos für diese Auswahl gefunden.";
  const fragment=document.createDocumentFragment();
  for(const [i,id,title,a,b,basis,summary] of found.slice(0,visible)){
   const ch=channels[i],url="https://www.youtube.com/watch?v="+id,c=el("article",null,"topic-card");
   if(allow){
    const preview=link("",url),img=el("img");img.alt="";img.width=320;img.height=180;img.loading="lazy";img.decoding="async";img.referrerPolicy="no-referrer";
    preview.setAttribute("aria-label",title+" auf YouTube");img.src="https://i.ytimg.com/vi/"+id+"/mqdefault.jpg";preview.append(img);c.append(preview);
   }
   const body=el("div",null,"topic-card-body"),h=el("h3");h.append(link(title,url));
   body.append(el("p",ch.name,"topic-by"),h,el("p",a+" › "+b,"topic-tag"));
   if(summary)body.append(el("p",summary,"topic-summary"));
   body.append(el("p",basis==="archiv"?"Aus der öffentlichen Uploadliste":basis==="übersicht"?"Aus der Übersicht des Kanals":basis==="playlist"?"Aus der Playlist des Kanals":"Aus YouTube-Angaben eingeordnet","topic-basis"));
   c.append(body);fragment.append(c);
  }
  cards.replaceChildren(fragment);more.hidden=found.length<=visible;
 }
 function updateConsent(){consent.setAttribute("aria-pressed",String(allow));consent.textContent="YouTube-Vorschaubilder: "+(allow?"an":"aus");show();}
 allow=allowFromStorage();updateConsent();
 consent.addEventListener("click",()=>{allow=!allow;try{localStorage.setItem(consentKey,allow?"ja":"nein");}catch{}updateConsent();});
 window.addEventListener("storage",e=>{if(e.key===consentKey||e.key===null){allow=allowFromStorage();updateConsent();}});
 search.addEventListener("input",()=>show(true));
 area.addEventListener("change",()=>{setSub("");show(true);});
 sub.addEventListener("change",()=>show(true));channel.addEventListener("change",()=>show(true));
 $("#topic-reset").addEventListener("click",()=>{search.value=area.value=channel.value="";setSub("");show(true);search.focus();});
 more.addEventListener("click",()=>{visible+=VIDEO_PAGE;show();});
 const read=async u=>{const r=await fetch(u);if(!r.ok)throw Error(r.status);return r.json();};
 Promise.all([read("./data/kanaele.json"),read("./data/themen.json")]).then(([list,catalog])=>{
  channels=list;rows=catalog.videos.filter(r=>channels[r[0]]&&VIDEO_ID.test(r[1]));
  fill(area,"Alle Themen",sortUnique(rows.map(r=>r[3])).map(a=>[a,a]),params.get("thema"));setSub(params.get("unterthema"));
  fill(channel,"Alle Kanäle",channels.map((ch,i)=>[ch.name,String(i)]),params.get("kanal"));search.value=params.get("q")||"";
  const channelBox=$("#topic-channels");
  for(let i=0;i<channels.length;i++){
   const ch=channels[i],li=el("li");
   li.append(link(ch.name,"https://www.youtube.com/@"+ch.handle),document.createTextNode(" · "+rows.filter(r=>r[0]===i).length+" Videos im Katalog · "));
   if(ch.coverage)li.append(document.createTextNode(ch.coverage+" · "));
   li.append(link(ch.sourceLabel,ch.source));channelBox.append(li);
  }
  const date=new Intl.DateTimeFormat("de-DE",{dateStyle:"medium",timeZone:"UTC"}).format(new Date(catalog.stand+"T00:00:00Z"));
  channelBox.after(el("p","Stand: "+date+". Vollständig nur, wo der Umfang ausdrücklich genannt ist. Kategorien beruhen je nach Video auf Titel, Beschreibung oder der Übersicht des Kanals.","graph-help"));
  show(true);
 }).catch(()=>{counter.textContent="Die Videoliste konnte nicht geladen werden. Lade die Seite bitte neu.";});
}
