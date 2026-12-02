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
