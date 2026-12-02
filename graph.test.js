"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {parseFunction,findRoots}=require("./graph.js");
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+" ≠ "+b);
test("Funktionen in drei Schreibweisen, Variablen und implizite Multiplikation",()=>{
 assert.equal(parseFunction("x²").fn(3),9);
 assert.equal(parseFunction("y = 2x + 1").fn(3),7);
 const g=parseFunction("g(x) = sin(x)");assert.equal(g.name,"g");close(g.fn(Math.PI/2),1);
 close(parseFunction("sin(x)","f",true).fn(90),1);
 assert.equal(parseFunction("1,5(x+2)").fn(4),9);
 assert.throws(()=>parseFunction("z+3"));
 assert.throws(()=>parseFunction("ans+x"));
 assert.throws(()=>parseFunction("x="));
 assert.ok(Number.isNaN(parseFunction("sqrt(x)").fn(-1)));
});
test("Schnittpunkte und Nullstellen",()=>{
 const f=parseFunction("x²").fn,g=parseFunction("2x+3").fn;
 const roots=findRoots(x=>f(x)-g(x),-10,10).points;assert.equal(roots.length,2);
 close(roots[0],-1);close(roots[1],3);
 const points=findRoots(x=>(x-.12345)**2,-2,2).points;
 assert.equal(points.length,1);close(points[0],.12345);
 assert.equal(findRoots(x=>(x-.125)**2+1e-12,-2,2).points.length,0);
});
test("Polstellen, ungültige Bereiche und deckungsgleiche Kurven",()=>{
 assert.deepEqual(findRoots(x=>1/(x-.125),-3,3).points,[]);
 assert.deepEqual(findRoots(x=>Math.abs(x)/x,-3,3).points,[]);
 assert.deepEqual(findRoots(x=>Math.sqrt(x+1),-3,3).points,[-1]);
 assert.equal(findRoots(()=>0,-2,2).constantZero,true);
});
test("Nullstellen an Definitionsgrenzen abseits des Abtastrasters",()=>{
 const f=parseFunction("sqrt(x - 0,12345)").fn,g=parseFunction("g(x)=0").fn;
 for(const [a,b] of [[-10,10],[-5.37,7.44],[.12,.13]]){
  assert.deepEqual(findRoots(f,a,b).points,[.12345]);
  assert.deepEqual(findRoots(x=>f(x)-g(x),a,b).points,[.12345]);
  assert.deepEqual(findRoots(x=>Math.sqrt(.12345-x),a,b).points,[.12345]);
 }
 assert.deepEqual(findRoots(parseFunction("sqrt(x - 0,12345) + 1e-15").fn,-10,10).points,[]);
 assert.deepEqual(findRoots(parseFunction("(x-0,12345)^2+1e-15").fn,-10,10).points,[]);
 assert.deepEqual(findRoots(parseFunction("1/sqrt(x-0,12345)").fn,-10,10).points,[]);
 assert.deepEqual(findRoots(parseFunction("(x-0,12345)/(sqrt(x-0,12345))").fn,-10,10).points,[]);
});
