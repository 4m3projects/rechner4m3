import {readFile, writeFile} from "node:fs/promises";
const key=process.env.YOUTUBE_DATA_API_KEY;
if(!key){console.log("Kein API-Schlüssel konfiguriert; Inventar nicht abgefragt.");process.exit(0);}
const whitelist=JSON.parse(await readFile(new URL("../data/kanaele.json",import.meta.url),"utf8"));
const current=JSON.parse(await readFile(new URL("../data/themen.json",import.meta.url),"utf8"));
const known=new Set(current.videos.map(x=>x[1]));
async function api(resource,query){
 const url=new URL("https://www.googleapis.com/youtube/v3/"+resource);
 url.search=new URLSearchParams(query);
 const r=await fetch(url,{headers:{"X-Goog-Api-Key":key},signal:AbortSignal.timeout(20000)});
 if(!r.ok)throw Error(resource+": YouTube-API HTTP "+r.status);
 return r.json();
}
const reports=[];
for(const ch of whitelist){
 const lookup=await api("channels",{part:"contentDetails",id:ch.id});
 const playlistId=lookup.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
 if(!playlistId)throw Error("Keine öffentliche Uploadliste: "+ch.name);
 const all=new Map(),seen=new Set();let pageToken="";
 do{
  if(seen.has(pageToken)||seen.size>=300)throw Error("Unvollständige Paginierung: "+ch.name);
  seen.add(pageToken);
  const page=await api("playlistItems",{part:"contentDetails,snippet,status",playlistId,maxResults:"50",...(pageToken?{pageToken}:{})});
  for(const entry of page.items??[]){
   const id=entry.contentDetails?.videoId,s=entry.snippet;
   const owner=s?.videoOwnerChannelId;
   if(entry.status?.privacyStatus!=="public"||owner!==ch.id||!s?.title||!/^[a-zA-Z0-9_-]{11}$/.test(id??""))continue;
   all.set(id,{id,title:s.title,published:entry.contentDetails?.videoPublishedAt??null});
  }
  pageToken=page.nextPageToken||"";
 }while(pageToken);
 reports.push({channel:ch.id,name:ch.name,source:"https://www.youtube.com/playlist?list="+playlistId,publicListed:all.size,notInCatalog:[...all.values()].filter(v=>!known.has(v.id)),catalogIdsNotReturned:current.videos.filter(v=>whitelist[v[0]]?.id===ch.id&&!all.has(v[1])).map(v=>v[1])});
}
await writeFile("youtube-inventar.json",JSON.stringify({createdAt:new Date().toISOString(),channels:reports},null,2)+"\n");
console.log("Kandidateninventar geschrieben; der öffentliche Katalog wurde nicht verändert.");
