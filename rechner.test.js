const test=require("node:test");
const assert=require("node:assert/strict");
const {evaluate,format}=require("./rechner.js");
for(const [expr,result] of [["2+3×4",14],["(2+3)*4",20],["10÷4",2.5],["-2^2",-4],["2^-2",.25],["2^3^2",512],["20%",.2],["2(3+4)",14],["sqrt(81)",9],["log(100)",2],["abs(-5)",5],["2e3+7",2007],["3,5 + 2.5",6]])test(expr,()=>assert.equal(evaluate(expr),result));
test("Winkel",()=>{assert.ok(Math.abs(evaluate("sin(30)")-.5)<1e-12);assert.ok(Math.abs(evaluate("sin(pi/2)",{degrees:false})-1)<1e-12);assert.throws(()=>evaluate("tan(90)"));});
test("Ans und Dezimaldarstellung",()=>{assert.equal(evaluate("ans*2",{ans:4}),8);assert.equal(format(evaluate("0,1+0,2")),"0,3");});
for(const e of ["1/0","sqrt(-1)","2+","alert(2)","2 3","1,2,3","(3+2","3)","." ])test("Fehleingabe "+e,()=>assert.throws(()=>evaluate(e)));

test("Live-Vorschau, Bestätigung und wiederverwendbarer Verlauf",()=>{
 const vm=require("node:vm"),fs=require("node:fs"), src=fs.readFileSync(require.resolve("./rechner.js"),"utf8");
 const storage=new Map();
 function init(){
  function el(tag){
   return {tagName:tag.toUpperCase(),children:[],listeners:{},dataset:{},attrs:{},classList:{toggle(){}},textContent:"",value:"",hidden:false,selectionStart:0,selectionEnd:0,
    append(...x){this.children.push(...x);},replaceChildren(){this.children=[];},
    addEventListener(k,f){this.listeners[k]=f;},setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];},
    setRangeText(t,a,b){this.value=this.value.slice(0,a)+t+this.value.slice(b);this.setSelectionRange(a+t.length,a+t.length);},
    setSelectionRange(a,b){this.selectionStart=a;this.selectionEnd=b;},focus(){doc.activeElement=this;},
    querySelector(){return this.children.find(x=>x.dataset.key==="angle");}
   };
  }
  const dom=Object.fromEntries(["expression","result","calc","standard","scientific","history-list","history-empty"].map(n=>["#"+n,el(n==="expression"?"input":"div")]));
  const modes=[el("button"),el("button")];modes[0].dataset.calculatorMode="std";modes[1].dataset.calculatorMode="sci";
  const doc={querySelector:n=>dom[n],querySelectorAll:()=>modes,createElement:el,addEventListener(){}};
  const getItem=k=>storage.get(k),setItem=(k,v)=>storage.set(k,v);
  vm.runInNewContext(src,{document:doc,window:{localStorage:{getItem,setItem}},Intl});
  const input=dom["#expression"], result=dom["#result"], history=dom["#history-list"];
  const enter=()=>dom["#calc"].listeners.submit({preventDefault(){}});
  const type=v=>{input.value=v;input.setSelectionRange(v.length,v.length);input.listeners.input();};
  const key=(value,group="#standard")=>dom[group].listeners.click({target:{closest:()=>({dataset:{key:value}})}});
  return {input,result,history,enter,type,key};
 }
 const a=init();
 for(const num of ["2","+","3"])a.key(num);
 assert.equal(a.result.textContent,"5");
 assert.equal(a.history.children.length,0);
 a.enter(); a.enter();
 assert.equal(a.history.children.length,1);
 assert.equal(a.input.value,"5");
 assert.equal(a.history.children[0].children[0].children[0].textContent,"2+3");
 a.key("×");a.key("2");
 assert.equal(a.input.value,"5×2");assert.equal(a.result.textContent,"10");
 a.enter();assert.equal(a.history.children.length,2);
 a.type("2+");assert.equal(a.result.textContent,"…");a.enter();assert.equal(a.history.children.length,2);
 const b=init();assert.equal(b.history.children.length,2);
 b.history.children[0].children[0].listeners.click();
 assert.equal(b.input.value,"5×2");assert.equal(b.result.textContent,"10");
 b.key("+");b.key("4");
 assert.equal(b.result.textContent,"14"); assert.equal(b.history.children.length,2);
 b.enter();assert.equal(b.history.children.length,3);
 const c=init();
 c.type("1/3");c.enter();assert.equal(c.input.value,"0,33333333333333");
 c.key("×");c.key("3");c.enter();assert.equal(c.input.value,"1");
 const d=init();d.history.children[0].children[0].listeners.click();
 assert.equal(d.input.value,"0,33333333333333×3");assert.equal(d.result.textContent,"1");
 d.type("−2");d.enter();d.key("^");d.key("2");d.enter();
 assert.equal(d.input.value,"4");
});
