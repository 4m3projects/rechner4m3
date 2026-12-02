"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {unitConvert,readAmount,solve,exchange}=require("./umrechner.js");
const data=require("./data/kurse.json");
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+" vs "+b);
test("Umrechnungen: SI, Winkel und zwei Temperaturskalen",()=>{
 assert.equal(unitConvert("length",2.5,"m","cm"),250);
 assert.equal(unitConvert("area",1,"m²","cm²"),10000);
 near(unitConvert("speed",72,"km/h","m/s"),20);
 near(unitConvert("temp",0,"°C","°F"),32);
 near(unitConvert("temp",32,"°F","K"),273.15);
 near(unitConvert("temp",-40,"°F","°C"),-40);
 assert.throws(()=>unitConvert("temp",-1,"K","°C"),/Nullpunkt/);
 near(unitConvert("angle",180,"°","rad"),Math.PI);
 assert.throws(()=>unitConvert("mass",1,"kg","km"));
});
test("Zahlen und Währungen werden überprüft",()=>{
 assert.equal(readAmount("12,5"),12.5);assert.equal(readAmount(" −4.2 "),-4.2);assert.equal(readAmount(""),null);
 assert.throws(()=>readAmount("1.234,56"));
 assert.equal(data.rates.EUR,1);near(exchange(100,"EUR","USD",data.rates),100*data.rates.USD);
 near(exchange(100*data.rates.USD,"USD","GBP",data.rates),100*data.rates.GBP);
 assert.throws(()=>exchange(1,"EUR","XXX",data.rates));
});
test("Ohmsches Gesetz in alle Richtungen und ungültige Nenner",()=>{
 assert.equal(solve("ohm","I",{U:12,R:6}),2);
 assert.equal(solve("ohm","U",{I:2,R:6}),12);
 assert.equal(solve("ohm","R",{U:12,I:2}),6);
 assert.throws(()=>solve("ohm","R",{U:12,I:0}),/0 A/);
 assert.throws(()=>solve("ohm","I",{U:12}),/ausfüllen/);
});
test("Mechanik, Prozent und Zinseszins",()=>{
 assert.equal(solve("speed","t",{s:100,v:20}),5);
 assert.equal(solve("density","rho",{m:5,V:.005}),1000);
 assert.equal(solve("pressure","F",{p:200,A:.5}),100);
 assert.equal(solve("markup","N",{B:120,p:20}),100);
 assert.equal(solve("discount","N",{A:100,p:20}),80);
 near(solve("compound","E",{K:1000,p:3,n:5}),1159.2740743);
 assert.throws(()=>solve("compound","E",{K:1000,p:3,n:3.5}),/ganze Zahl/);
});
test("EZB-Parser übernimmt einen vollständigen, datierten Stand",async()=>{
 const {parseEcb}=await import("./scripts/refresh-rates.mjs");
 const xml='<Envelope xmlns="eurofxref"><name>European Central Bank</name><Cube time="2026-12-01">'+Object.entries(data.rates).filter(([id])=>id!=="EUR").map(([id,v])=>`<Cube currency="${id}" rate="${v}"/>`).join("")+'</Cube></Envelope>';
 assert.deepEqual(parseEcb(xml).rates,data.rates);
 assert.throws(()=>parseEcb('<html>unavailable</html>'));
});

test("p-q-Formel: zwei, eine oder keine reelle Lösung; kleiner Wert bleibt stabil",()=>{
 const {solvePQ}=require("./umrechner");
 assert.deepEqual(solvePQ(-5,6),{d:.25,roots:[2,3]});
 assert.deepEqual(solvePQ(4,4).roots,[-2]);
 assert.deepEqual(solvePQ(0,1).roots,[]);
 assert.equal(solvePQ(1e20,1).roots[1],-1e-20);
});
test("Geometrie: Kreis, Dreieck, Zylinder und Pythagoras vorwärts und rückwärts",()=>{
 assert.ok(Math.abs(solve("circleArea","r",{A:Math.PI*25})-5)<1e-12);
 assert.ok(Math.abs(solve("circleCirc","U",{r:5})-10*Math.PI)<1e-12);
 assert.equal(solve("circleDiameter","d",{r:5}),10);
 assert.equal(solve("triangle","A",{g:6,h:4}),12);
 assert.ok(Math.abs(solve("cylinder","h",{r:5,V:50*Math.PI})-2)<1e-12);
 assert.equal(solve("pythagoras","c",{a:3,b:4}),5);
 assert.throws(()=>solve("pythagoras","a",{c:3,b:4}),/Hypotenuse/);
 assert.throws(()=>solve("circleArea","A",{r:0}),/Radius/);
});
test("Zahlensysteme: exakt für große ganze Zahlen und ohne ungültige Ziffern",()=>{
 const {readInteger}=require("./umrechner");
 assert.equal(readInteger("101010",2),42n);
 assert.equal(readInteger("−FF",16),-255n);
 assert.equal(readInteger("9007199254740993",10),9007199254740993n);
 assert.equal(readInteger("77",8),63n);
 assert.equal(readInteger("",16),null);
 assert.throws(()=>readInteger("102",2),/Ungültige Ziffer/);
});
test("Aussagenlogik: Wahrheitstabellen",()=>{
 const {logicTable}=require("./umrechner");
 assert.deepEqual(logicTable("not"),[[0,1],[1,0]]);
 assert.deepEqual(logicTable("xor").map(r=>r[2]),[0,1,1,0]);
 assert.deepEqual(logicTable("implies").map(r=>r[2]),[1,1,0,1]);
 assert.deepEqual(logicTable("equiv").map(r=>r[2]),[1,0,0,1]);
});
test("Widerstände: Reihe, parallel, Kurzschluss und ungültiger Wert",()=>{
 const {totalResistance}=require("./umrechner");
 assert.equal(totalResistance("series",[100,220]),320);
 assert.ok(Math.abs(totalResistance("parallel",[100,220])-68.75)<1e-12);
 assert.equal(totalResistance("parallel",[100,100,100]),100/3);
 assert.equal(totalResistance("parallel",[0,220]),0);
 assert.throws(()=>totalResistance("series",[-1,220]),/nichtnegative/);
});
test("Formel-Videoverweise verwenden gültige, eindeutige IDs",()=>{
 const {formulaVideoIds}=require("./umrechner");
 for(const ids of Object.values(formulaVideoIds)){
  assert.equal(new Set(ids).size,ids.length);
  assert.ok(ids.every(id=>/^[\w-]{11}$/.test(id)));
 }
});

test("Alte Formellinks öffnen das passende Fach, neue Fachlinks behalten ihre Auswahl",()=>{
 const {formulaRoute}=require("./umrechner");
 assert.equal(formulaRoute("formeln","pq"),"mathe");
 assert.equal(formulaRoute("formeln","circleArea"),"mathe");
 assert.equal(formulaRoute("formeln","resistors"),"physik");
 assert.equal(formulaRoute("formeln","compound"),"wirtschaft");
 assert.equal(formulaRoute("formeln",null,"wirtschaft"),"wirtschaft");
 assert.equal(formulaRoute("formeln",null,"koerper"),"mathe");
 assert.equal(formulaRoute("formeln"),"physik");
 assert.equal(formulaRoute("wirtschaft","pq"),"wirtschaft");
 assert.equal(formulaRoute("informatik"),"informatik");
 assert.equal(formulaRoute("unbekannt"),"einheiten");
});
