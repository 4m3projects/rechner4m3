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
