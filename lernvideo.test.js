"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {learningTools,learningChapters,learningPlayer,learningThumbnail,learningPath,relatedLearning}=require("./lernvideo.js");
const notes=require("./data/lernnotizen.json");
const {videos}=require("./data/themen.json");
test("Werkzeuge werden fachlich passend und zentral verlinkt",()=>{
 assert.ok(learningTools("PQ-Formel - Nullstellen").some(t=>t.url.endsWith("formel=pq")));
 assert.ok(learningTools("Was ist die p-q-Formel?").some(t=>t.url.endsWith("formel=pq")));
 assert.equal(learningTools("Kreis - Flächeninhalt und Umfang berechnen").length,2);
 assert.deepEqual(learningTools("Das Ziegenproblem"),[]);
});
test("Kapitel haben prüfbare Startzeiten und Katalog-IDs",()=>{
 for(const [id,n] of Object.entries(notes)){
  assert.ok(videos.some(r=>r[1]===id));
  assert.equal(learningChapters(n).length,n.chapters?.length??0);
 }
 assert.deepEqual(learningChapters({duration:5,chapters:[[0,"A"],[0,"B"],[5,"C"],[3,"D"]]}),[[0,"A"],[3,"D"]]);
});
test("Interne Links und Player verwenden nur gültige Video-IDs",()=>{
 assert.equal(learningPlayer("https://falsch.test"),"");
 assert.equal(learningPlayer("EwITpDN5W1w",107),"https://www.youtube-nocookie.com/embed/EwITpDN5W1w?start=107&playsinline=1");
 assert.equal(learningPath("EwITpDN5W1w",107),"./lernvideo.html?v=EwITpDN5W1w&t=107");
});

test("Player startet weder automatisch noch stumm und bleibt mobil eingebettet",()=>{
 const u=new URL(learningPlayer("EwITpDN5W1w"));
 assert.equal(u.searchParams.has("autoplay"),false);
 assert.equal(u.searchParams.has("mute"),false);
 assert.equal(u.searchParams.get("playsinline"),"1");
});
test("Vorschaubild nutzt die Video-ID und benötigt YouTube-Freigabe",()=>{
 assert.equal(learningThumbnail("Xse_M-OY9W0",false),"");
 assert.equal(learningThumbnail("https://falsch.test",true),"");
 assert.equal(learningThumbnail("Xse_M-OY9W0",true),"https://i.ytimg.com/vi/Xse_M-OY9W0/mqdefault.jpg");
});

test("Ähnliche Videos stammen aus passenden Katalogthemen und schließen das aktuelle Video aus",()=>{
 const main=videos.find(r=>r[1]==="EwITpDN5W1w"),list=relatedLearning(main,videos);
 assert.ok(list.some(r=>r[1]==="Xse_M-OY9W0"));
 assert.ok(list.every(r=>r[1]!==main[1]&&r[3]==="Algebra"));
 assert.equal(list.length,new Set(list.map(r=>r[1])).size);
 assert.deepEqual(relatedLearning([0,"EwITpDN5W1w","x","Einordnung offen","Thema noch nicht eindeutig"],videos),[]);
});
