"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {topicMatches,VIDEO_ID}=require("./themen.js");
const channels=require("./data/kanaele.json"),{videos,stand}=require("./data/themen.json");
test("Themenkatalog hat nur eindeutige gültige IDs aus der Whitelist",()=>{
 assert.match(stand,/^\d{4}-\d{2}-\d{2}$/);
 assert.equal(new Set(videos.map(v=>v[1])).size,videos.length);
 assert.equal(new Set(channels.map(ch=>ch.id)).size,channels.length);
 channels.forEach((c,i)=>{
  assert.match(c.id,/^UC[A-Za-z0-9_-]{22}$/);
  assert.match(c.handle,/^[A-Za-z0-9_.-]+$/);
  assert.match(c.source,/^https:\/\//);
  assert.ok(videos.some(v=>v[0]===i));
 });
 for(const row of videos){
  const [ch,id,title,area,sub,basis,summary]=row;
  assert.ok(channels[ch]);assert.match(id,VIDEO_ID);
  assert.ok(title&&area&&sub);
  assert.ok(["kanal","video","übersicht","playlist","archiv"].includes(basis));
  if(summary)assert.ok(summary.length<=240);
 }
});
test("Suche kombiniert Wörter und Kanal- sowie Themenfilter",()=>{
 const subset=videos.filter(row=>topicMatches(row,channels,{search:"sinus ableitung",channel:"0",area:"Analysis"}));
 assert.ok(subset.some(v=>v[1]==="tSovvlCxUNs"));
 assert.ok(subset.every(v=>v[0]===0&&v[3]==="Analysis"));
 assert.ok(videos.some(row=>topicMatches(row,channels,{search:"bruche erweitern",channel:"1"})));
 assert.ok(!topicMatches(videos[0],channels,{search:"dieser-suchbegriff-existiert-nicht"}));
});
test("musstewissen Mathe: Archivstand deckt die 35 identifizierten Uploads ab",()=>{
 const i=channels.findIndex(c=>c.id==="UCaxX8488TqU6bZdcKpxPVvQ");
 const archive=videos.filter(r=>r[0]===i&&r[5]==="archiv");
 assert.equal(archive.length,35);
 assert.equal(archive.filter(r=>r[3]==="Kanalvorstellung").length,1);
 assert.ok(archive.some(r=>r[1]==="ba-uUUaDxSo"));
});
test("Teilen: Thema und Unterthema tief verlinkbar ohne Einstellungen",()=>{
 const {topicPath,readTopicRoute}=require("./themen.js");
 const u=new URL(topicPath("Funktionen","Lineare Funktionen"),"https://example.test/themen.html?kanal=0&q=privat");
 assert.deepEqual(readTopicRoute(u.searchParams,videos),{area:"Funktionen",sub:"Lineare Funktionen",missing:false});
 assert.ok(!u.searchParams.has("kanal"));assert.ok(!u.searchParams.has("q"));
 assert.deepEqual(readTopicRoute(new URLSearchParams("thema=Funktionen&unterthema=Falsch"),videos),{area:"Funktionen",sub:"",missing:true});
});
test("Kanalauswahl nutzt stabile IDs, unterstützt mehrere und fällt bei veralteten IDs zurück",()=>{
 const {channelPreference}=require("./themen.js"), IDs=[channels[0].id,channels[4].id];
 const selected=channelPreference(JSON.stringify(IDs),[...channels].reverse());
 assert.deepEqual([...selected],IDs);
 assert.ok(videos.filter(v=>topicMatches(v,channels,{selectedIds:selected})).every(v=>[0,4].includes(v[0])));
 assert.deepEqual([...channelPreference("[]",channels)],[]);
 assert.equal(channelPreference('["veraltet"]',channels),null);
 assert.equal(channelPreference(null,channels),null);
});
test("Klassenfilter: ausdrückliche Stufe gewinnt, Richtwert und fehlende Zuordnung bleiben erkennbar",()=>{
 const {audienceFor,matchesGrade,normalizeGrade,audienceLabel}=require("./themen.js");
 const exact=audienceFor(videos.find(v=>v[1]==="RXAUHcB0b6A"));
 assert.deepEqual(exact,{range:[1,1],basis:"Videotitel"});
 assert.ok(matchesGrade(exact,"grundschule"));assert.ok(!matchesGrade(exact,"2"));
 assert.match(audienceLabel(exact),/laut Titel/);
 const est=audienceFor(videos.find(v=>v[1]==="tSovvlCxUNs"));
 assert.deepEqual(est,{range:[11,13],basis:"Richtwert"});
 assert.ok(matchesGrade(est,"11"));assert.ok(!matchesGrade(est,"mittelstufe"));
 assert.match(audienceLabel(est),/^ca\./);
 assert.ok(matchesGrade(null,"offen"));assert.ok(!matchesGrade(null,"5"));
 assert.equal(normalizeGrade("14"),"");
 const u=new URL(require("./themen.js").topicPath("Grundlagen","Grundrechenarten","1"),"https://example.test");
 assert.equal(u.searchParams.get("klasse"),"1");
});
test("Klassen-, Kanal- und Textfilter greifen zusammen",()=>{
 const id=channels.find(c=>c.name==="SpaßLernFabrik").id;
 const results=videos.filter(row=>topicMatches(row,channels,{search:"zahlenmauer",grade:"1",selectedIds:new Set([id])}));
 assert.deepEqual(results.map(r=>r[1]),["RXAUHcB0b6A"]);
});
test("Kanalseiten sind stabil und sortieren nur nach verifizierten Upload-Daten",()=>{
 const {topicPath,channelFor,newestFirst}=require("./themen.js");
 const dates=require("./data/upload-dates.json");
 const list=videos.filter(v=>v[0]===1);
 assert.equal(channelFor("Lehrerschmidt",channels).id,channels[1].id);
 assert.equal(channelFor("1",channels).id,channels[1].id);
 assert.equal(channelFor("unbekannt",channels),null);
 assert.ok(topicPath("Funktionen","Lineare Funktionen","9","lehrerschmidt").includes("kanal=lehrerschmidt"));
 for(let i=0;i<channels.length;i++)assert.ok(videos.some(v=>v[0]===i&&dates[v[1]]));
 const sorted=newestFirst(list,dates);
 assert.ok(dates[sorted[0][1]]);
 assert.ok(sorted.every((v,i)=>!i||(dates[sorted[i-1][1]]??"")>=(dates[v[1]]??"")));
 assert.equal(sorted.length,list.length);
});
