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
test("Mathetastatur fügt x, Potenz und Funktionen an der Einfügemarke ein",()=>{
 const {keyEdit}=require("./graph.js");
 let a=keyEdit("",0,0,"wrap","sin");
 assert.deepEqual(a,{value:"sin()",start:4,end:4});
 a=keyEdit(a.value,a.start,a.end,"insert","x");
 assert.deepEqual(a,{value:"sin(x)",start:5,end:5});
 assert.equal(parseFunction(a.value).fn(Math.PI/2),1);
 a=keyEdit("x",1,1,"wrap","^");
 assert.deepEqual(a,{value:"x^()",start:3,end:3});
 a=keyEdit(a.value,a.start,a.end,"insert","3");
 assert.equal(parseFunction(a.value).fn(2),8);
 assert.deepEqual(keyEdit("2x+1",0,2,"wrap","cos"),{value:"cos(2x)+1",start:7,end:7});
 assert.deepEqual(keyEdit("sin(x)",4,5,"back",""),{value:"sin()",start:4,end:4});
 assert.deepEqual(keyEdit("x+3",1,2,"right",""),{value:"x+3",start:2,end:2});
});
test("Ein Link übernimmt alle Funktionen und den Winkelmodus, ungültige Daten werden abgelehnt",()=>{
 const {graphLink,sharedGraph}=require("./graph.js");
 const rows=["f(x)=x²","g(x)=sin(x)","","y=2x+1"],u=new URL(graphLink("https://example.test/graph.html?test=1#alt",rows,true));
 assert.deepEqual(sharedGraph(u.hash),{rows,degrees:true});
 assert.equal(u.pathname,"/graph.html");assert.equal(u.search,"");
 assert.equal(sharedGraph("#funktionen=%7B"),null);
 assert.equal(sharedGraph("#funktionen="+encodeURIComponent(JSON.stringify({rows:Array(9).fill("x"),degrees:false}))),null);
});

test("Zoom hält den Weltpunkt unter Mauszeiger oder wandernder Fingermitte",()=>{
 const {zoomViewAt}=require("./graph.js"),v={x:2,y:-3,zoom:1.75},w=750,h=400;
 const start={x:530,y:170},end={x:600,y:260};
 const world=(view,p)=>{const s=Math.min(w,h)*view.zoom/20;return [view.x+(p.x-w/2)/s,view.y-(p.y-h/2)/s];};
 const before=world(v,start),pinch=zoomViewAt(v,w,h,2,start,end),wheel=zoomViewAt(v,w,h,.5,start);
 assert.equal(pinch.zoom,3.5);
 world(pinch,end).forEach((x,i)=>close(x,before[i]));
 world(wheel,start).forEach((x,i)=>close(x,before[i]));
});
test("Zoomgrenzen bleiben auch bei großen Gesten erhalten",()=>{
 const {zoomViewAt}=require("./graph.js"),v={x:0,y:0,zoom:1},p={x:100,y:100};
 assert.equal(zoomViewAt(v,200,200,1e9,p).zoom,300);
 assert.equal(zoomViewAt(v,200,200,1e-9,p).zoom,.02);
});

test("Variable x und der sichtbare Malpunkt werden unterschiedlich ausgewertet",()=>{
 const {keyEdit}=require("./graph.js");
 let a=keyEdit("",0,0,"insert","x");
 a=keyEdit(a.value,a.start,a.end,"insert","²");
 assert.equal(a.value,"x²");
 assert.equal(parseFunction(a.value).fn(3),9);
 assert.equal(parseFunction("2·x²").fn(3),18);
 assert.equal(parseFunction("2×x²").fn(3),18);
 assert.throws(()=>parseFunction("×²"),/Taste „x“/);
});

test("Automatische Ansicht zeigt Sinus in RAD und DEG mit gut sichtbarer Amplitude",()=>{
 const {fitFunction}=require("./graph.js");
 const rad=fitFunction(parseFunction("sin(x)"),false);
 const deg=fitFunction(parseFunction("sin(x)","f",true),true);
 close(rad.spanX,4*Math.PI);close(deg.spanX,720);
 assert.ok(rad.spanY>2&&rad.spanY<3);close(rad.spanY,deg.spanY);close(rad.y,0);
 const shifted=fitFunction(parseFunction("5sin(2x)+100"),false);
 close(shifted.spanX,2*Math.PI);close(shifted.y,100);
 assert.ok(shifted.spanY>10&&shifted.spanY<15);
});
test("Einpassen arbeitet auch mit verschobenem Definitionsbereich und Polstelle",()=>{
 const {fitFunction,axisScales,zoomViewAt}=require("./graph.js");
 assert.equal(fitFunction(parseFunction("sqrt(x-25)"),false).spanX,200);
 assert.ok(fitFunction(parseFunction("1/x"),false).spanY<20);
 assert.equal(fitFunction(parseFunction("sqrt(-1)"),false),null);
 const v=fitFunction(parseFunction("sin(x)"),false),w=512,h=400,q={x:170,y:100};
 const xy=(v)=>{const a=axisScales(v,w,h);return [v.x+(q.x-w/2)/a.scaleX,v.y-(q.y-h/2)/a.scaleY];};
 const before=xy(v),after=xy(zoomViewAt(v,w,h,1.3,q));
 after.forEach((value,i)=>close(value,before[i]));
});
