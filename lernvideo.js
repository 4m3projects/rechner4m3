"use strict";
const LEARNING_ID=/^[\w-]{11}$/;
const TOOL_RULES=[
 [/\bp\s*[-–−]?\s*q\s*formel|\bp\s*[-–−]?\s*q\s*-\s*formel/i,"p-q-Formel ausprobieren","./umrechner.html?bereich=mathe&formel=pq"],
 [/kreisfläche|kreis.*flächeninhalt/i,"Kreisfläche berechnen","./umrechner.html?bereich=mathe&formel=circleArea"],
 [/kreis.*umfang/i,"Kreisumfang berechnen","./umrechner.html?bereich=mathe&formel=circleCirc"],
 [/satz des pythagoras/i,"Satz des Pythagoras anwenden","./umrechner.html?bereich=mathe&formel=pythagoras"],
 [/dreieck.*flächeninhalt/i,"Dreiecksfläche berechnen","./umrechner.html?bereich=mathe&formel=triangle"],
 [/rechteck.*flächeninhalt/i,"Rechteckfläche berechnen","./umrechner.html?bereich=mathe&formel=rectangle"],
 [/nullstellen|parabel|sinusfunktion|lineare funktion/i,"Funktion zeichnen und untersuchen","./graph.html"],
 [/binär|hexadezimal|dualzahl/i,"Zahlensysteme umrechnen","./umrechner.html?bereich=informatik&werkzeug=zahlensysteme"],
 [/aussagenlogik|wahrheitstabelle/i,"Aussagenlogik ausprobieren","./umrechner.html?bereich=informatik&werkzeug=logik"],
 [/prozentrechnung|prozentwert|grundwert/i,"Prozentrechnung ausprobieren","./umrechner.html?bereich=wirtschaft&formel=percent"]
];
function learningTools(title){return TOOL_RULES.filter(([re])=>re.test(title)).map(([,label,url])=>({label,url}));}
function relatedLearning(row,rows,limit=6){
 if(!row[3]||row[3]==="Einordnung offen"||!row[4]||row[4]==="Thema noch nicht eindeutig")return [];
 const words=title=>new Set(title.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu,"").replace(/p\s*[-–−]?\s*q/g,"pq").match(/[a-z0-9]{2,}/g)?.filter(x=>!["mit","was","ist","die","der","das","und","im","von","einfach","berechnen","erklaert","mathe","lehrerschmidt","lernen","gleichung"].includes(x))??[]);
 const mine=words(row[2]),toolSet=new Set(learningTools(row[2]).map(t=>t.url).filter(u=>u!=="./graph.html"));
 const seen=new Set([row[1]]);
 return rows.flatMap(candidate=>{
  if(!LEARNING_ID.test(candidate[1])||seen.has(candidate[1])||row[3]!==candidate[3])return [];
  const topic=candidate[4]===row[4],tool=learningTools(candidate[2]).some(t=>toolSet.has(t.url));
  if(!topic&&!tool)return [];
  seen.add(candidate[1]);
  const overlap=[...words(candidate[2])].filter(w=>mine.has(w)).length;
  return [{candidate,score:Number(topic)*4+Number(tool)*6+overlap*2+Number(row[0]===candidate[0])}];
 }).sort((a,b)=>b.score-a.score).slice(0,limit).map(x=>x.candidate);
}
function learningChapters(note){
 if(!note||!Array.isArray(note.chapters)||!Number.isInteger(note.duration)||note.duration<=0)return [];
 let end=-1;
 return note.chapters.filter(item=>{
  if(!Array.isArray(item))return false;
  const [seconds,title]=item;
  if(!Number.isInteger(seconds)||seconds<=end||seconds>=note.duration||typeof title!=="string"||!title.trim())return false;
  end=seconds;return true;
 });
}
function learningPlayer(id,seconds=0){
 if(!LEARNING_ID.test(id))return "";
 const u=new URL("https://www.youtube-nocookie.com/embed/"+id);
 if(Number.isInteger(seconds)&&seconds>0)u.searchParams.set("start",String(seconds));
 u.searchParams.set("playsinline","1");
 return u.href;
}
function learningThumbnail(id,enabled){
 return enabled&&LEARNING_ID.test(id)?"https://i.ytimg.com/vi/"+id+"/mqdefault.jpg":"";
}
function learningPath(id,seconds=0){
 if(!LEARNING_ID.test(id))return "./themen.html";
 const p=new URLSearchParams({v:id});
 if(Number.isInteger(seconds)&&seconds>0)p.set("t",String(seconds));
 return "./lernvideo.html?"+p;
}
if(typeof module!=="undefined")module.exports={learningTools,learningChapters,learningPlayer,learningThumbnail,learningPath,relatedLearning};
if(typeof document!=="undefined"&&document.querySelector("#learning-root")){
 const $=s=>document.querySelector(s),el=(tag,value)=>Object.assign(document.createElement(tag),value?{textContent:value}:{});
 const params=new URLSearchParams((window.rechnerOffline?.url??location).search),id=params.get("v")??"",status=$("#video-status");
 const read=url=>(window.rechnerOffline?.readData??fetch)(url).then(r=>{if(!r.ok)throw Error();return r.json();});
 function link(text,href){const a=el("a",text);a.href=href;return a;}
 const catalogPath=(p={})=>"./themen.html?"+new URLSearchParams(p);
 const clock=s=>Math.floor(s/60)+":"+String(s%60).padStart(2,"0");
 let ready=false,current=0,title="Lernvideo",consent=false;
 window.addEventListener("rechner4m3:share",e=>{
  if(!ready){e.detail.error="Dieses Lernvideo ist noch nicht verfügbar.";return;}
  e.detail.url=new URL(learningPath(id,current),(window.rechnerOffline?.url??location).href).href;e.detail.title=title+" · Rechner4M3";
 });
 function init(row,ch,date,note,rows,channels){
  title=row[2];document.title=title+" · Rechner4M3";$("#video-title").textContent=title;
  const meta=$("#video-meta"),handle=ch.handle.toLowerCase(),crumb=$("#video-crumb");
  const channelLink=link(ch.name,catalogPath({kanal:handle})),arrow=el("span","›");
  arrow.setAttribute("aria-hidden","true");crumb.before(channelLink.cloneNode(true),arrow);
  meta.append(channelLink);
  if(/^\d{4}-\d{2}-\d{2}$/.test(date??"")&&!Number.isNaN(Date.parse(date))){
   const time=el("time",new Intl.DateTimeFormat("de-DE",{dateStyle:"medium",timeZone:"UTC"}).format(new Date(date+"T00:00:00Z")));
   time.dateTime=date;meta.append(document.createTextNode(" · "),time);
  }
  meta.append(document.createTextNode(" · "),link(row[3],catalogPath({kanal:handle,thema:row[3]})),document.createTextNode(" › "),link(row[4],catalogPath({kanal:handle,thema:row[3],unterthema:row[4]})));
  $("#video-summary").textContent=note?.summary||row[6]||"Das Video ist im Katalog dem Thema „"+row[4]+"“ zugeordnet. Ein eigener Erklärungstext ist noch nicht hinterlegt.";
  const source=$("#video-source");source.textContent=note?.source??(row[6]?"Kurzbeschreibung aus dem Lernvideokatalog.":"");source.hidden=!source.textContent;
  const chapters=learningChapters(note),chapterList=$("#video-chapters");
  const select=Number(params.get("t"));if(chapters.some(([s])=>s===select))current=select;
  const toggle=$("#yt-thumbs"),frame=$("#video-frame"),enable=$("#video-enable"),external=$("#video-external");
  consent=toggle.getAttribute("aria-pressed")==="true";
  function showPlayer(){
   const u=new URL("https://www.youtube.com/watch");u.searchParams.set("v",id);
   if(current)u.searchParams.set("t",String(current)+"s");
   external.href=u.href;enable.hidden=consent||!!window.rechnerOffline;
   $("#video-privacy").textContent=window.rechnerOffline?"Das Video ist nur auf YouTube mit Internetverbindung verfügbar. Beschreibung und Kapitel sind hier offline abrufbar.":consent?"Starte das Video mit der Play-Taste im Player. Falls YouTube das Einbetten nicht erlaubt, nutze den YouTube-Link.":"Der Player wird von YouTube bereitgestellt und erst mit deiner Freigabe geladen. Die Freigabe gilt auch für Vorschaubilder.";
   frame.replaceChildren();
   if(consent){
    const player=el("iframe");player.title="YouTube-Player: "+title;player.referrerPolicy="strict-origin-when-cross-origin";
    player.allow="encrypted-media; picture-in-picture; fullscreen";player.allowFullscreen=true;
    player.src=learningPlayer(id,current);frame.append(player);
   }
   chapterList.querySelectorAll("button").forEach(b=>b.setAttribute("aria-current",String(Number(b.dataset.seconds)===current)));
  }
  window.addEventListener("rechner4m3:thumbnails",e=>{consent=e.detail.enabled;showPlayer();showRelated();});
  enable.addEventListener("click",()=>toggle.click());
  if(chapters.length){
   const ol=el("ol");ol.className="learning-chapters";
   for(const [seconds,label,detail] of chapters){
    const li=el("li"),button=el("button");button.type="button";button.dataset.seconds=String(seconds);
    button.append(el("strong",clock(seconds)),document.createTextNode(" "+label));
    if(typeof detail==="string"&&detail)li.append(el("p",detail));
    button.addEventListener("click",()=>{
     current=seconds;if(window.rechnerOffline)window.rechnerOffline.replaceRoute(learningPath(id,current));else history.replaceState(null,"",learningPath(id,current));showPlayer();
     if(consent)frame.scrollIntoView({block:"start"});else (window.rechnerOffline?external:enable).focus();
    });
    li.prepend(button);ol.append(li);
   }
   chapterList.append(ol);
  }else chapterList.append(el("p","Für dieses Video sind noch keine Kapitel mit belegten Zeitmarken hinterlegt."));
  const tools=learningTools(title),list=$("#video-tool-links");
  for(const t of tools){const li=el("li");li.append(link(t.label,t.url));list.append(li);}
  $("#video-tools").hidden=!tools.length;
  const related=relatedLearning(row,rows.filter(r=>channels[r[0]])),relatedList=$("#video-related-list");
  function showRelated(){
   const fragment=document.createDocumentFragment();
   for(const other of related){
    const a=link("",learningPath(other[1]));a.className="topic-directory-card";
    const src=learningThumbnail(other[1],consent);
    if(src){
     const img=el("img");img.alt="";img.width=320;img.height=180;
     img.loading="lazy";img.decoding="async";img.referrerPolicy="no-referrer";
     img.addEventListener("error",()=>img.remove(),{once:true});
     img.src=src;a.append(img);
    }
    a.append(el("strong",other[2]),el("small",channels[other[0]].name+" · "+other[4]));fragment.append(a);
   }
   relatedList.replaceChildren(fragment);
  }
  showRelated();
  $("#video-related").hidden=related.length===0;
  status.hidden=true;$("#video-content").hidden=false;ready=true;showPlayer();
 }
 if(!LEARNING_ID.test(id)){status.textContent="Dieses Lernvideo gehört nicht zum Katalog.";}
 else Promise.all([
  read("./data/themen.json"),read("./data/kanaele.json"),
  read("./data/upload-dates.json").catch(()=>({})),read("./data/lernnotizen.json").catch(()=>({}))
 ]).then(([catalog,channels,dates,notes])=>{
  const row=catalog.videos.find(r=>r[1]===id),ch=row&&channels[row[0]];
  if(!ch){status.textContent="Dieses Lernvideo gehört nicht zum Katalog.";return;}
  init(row,ch,dates[id],notes[id],catalog.videos,channels);
 }).catch(()=>{status.textContent="Das Lernvideo konnte nicht geladen werden. Lade die Seite bitte neu.";});
}
