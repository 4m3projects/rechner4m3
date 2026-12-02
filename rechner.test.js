const test=require("node:test");
const assert=require("node:assert/strict");
const {evaluate,format}=require("./rechner.js");
for(const [expr,result] of [["2+3×4",14],["(2+3)*4",20],["10÷4",2.5],["-2^2",-4],["2^-2",.25],["2^3^2",512],["20%",.2],["2(3+4)",14],["sqrt(81)",9],["log(100)",2],["abs(-5)",5],["2e3+7",2007],["3,5 + 2.5",6]])test(expr,()=>assert.equal(evaluate(expr),result));
test("Winkel",()=>{assert.ok(Math.abs(evaluate("sin(30)")-.5)<1e-12);assert.ok(Math.abs(evaluate("sin(pi/2)",{degrees:false})-1)<1e-12);assert.throws(()=>evaluate("tan(90)"));});
test("Ans und Dezimaldarstellung",()=>{assert.equal(evaluate("ans*2",{ans:4}),8);assert.equal(format(evaluate("0,1+0,2")),"0,3");});
for(const e of ["1/0","sqrt(-1)","2+","alert(2)","2 3","1,2,3","(3+2","3)","." ])test("Fehleingabe "+e,()=>assert.throws(()=>evaluate(e)));