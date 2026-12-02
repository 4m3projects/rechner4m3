import {readFile,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
const feed="https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml";
const source="https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html";
const current="https://4m3projects.github.io/rechner4m3/data/kurse.json";
export function parseEcb(xml){
 if(!xml.includes("eurofxref")||!xml.includes("European Central Bank"))throw Error("Keine EZB-Referenzkursdatei");
 const date=xml.match(/<Cube\s+time=['"](\d{4}-\d{2}-\d{2})['"]/i)?.[1];
 const rates={EUR:1};
 for(const m of xml.matchAll(/<Cube\s+currency=['"]([A-Z]{3})['"]\s+rate=['"](\d+(?:\.\d+)?)['"]\s*\/>/g))rates[m[1]]=Number(m[2]);
 return validate({date,source,rates});
}
function validate(data){
 const date=new Date(data.date+"T00:00:00Z");
 if(data.source!==source||!/^\d{4}-\d{2}-\d{2}$/.test(data.date)||Number.isNaN(date.getTime())||data.rates?.EUR!==1||!data.rates?.USD||
   Object.keys(data.rates).length<20||!Object.entries(data.rates).every(([k,v])=>/^[A-Z]{3}$/.test(k)&&Number.isFinite(v)&&v>0))throw Error("Unvollständige Kursdaten");
 return {date:data.date,source,rates:data.rates};
}
async function request(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(8500),cache:"no-store"});
 if(!r.ok)throw Error("HTTP "+r.status);
 return r;
}
async function run(){
 const dest=process.argv[2]||"data/kurse.json",seed=validate(JSON.parse(await readFile("data/kurse.json","utf8")));
 const attempts=await Promise.allSettled([request(feed).then(r=>r.text()).then(parseEcb),request(current).then(r=>r.json()).then(validate)]);
 const best=[...attempts.filter(x=>x.status==="fulfilled").map(x=>x.value),seed].sort((a,b)=>b.date.localeCompare(a.date))[0];
 await writeFile(dest,JSON.stringify(best,null,2)+"\n");
 console.log("Bereitgestellter EZB-Kursstand: "+best.date+(attempts[0].status==="rejected"?" (kein frischer Abruf; letzter verifizierter Stand)":""));
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await run();
