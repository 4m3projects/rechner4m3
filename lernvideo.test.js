"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {learningTools,learningChapters,learningPlayer,learningPath}=require("./lernvideo.js");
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
 assert.equal(learningPlayer("EwITpDN5W1w",107,true),"https://www.youtube-nocookie.com/embed/EwITpDN5W1w?start=107&autoplay=1");
 assert.equal(learningPath("EwITpDN5W1w",107),"./lernvideo.html?v=EwITpDN5W1w&t=107");
});
