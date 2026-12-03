import {readFile, writeFile} from "node:fs/promises";
import {join} from "node:path";

const [source = ".", destination = "rechner4m3-offline.html"] = process.argv.slice(2);
const pages = ["index.html","graph.html","themen.html","umrechner.html","lernvideo.html"];
const dataFiles = ["kanaele.json","themen.json","upload-dates.json","lernnotizen.json","kurse.json"];
const online = "https://4m3projects.github.io/rechner4m3/";
const read = path => readFile(join(source, path), "utf8");
const literal = value => JSON.stringify(value).replaceAll("<", "\\u003c");
const stylesheet = await read("style.css");
const runtime = await readFile(new URL("offline-runtime.js",import.meta.url), "utf8");
const entries = {};
for (const page of pages) {
  let html = await read(page);
  const scripts = await Promise.all([...html.matchAll(/<script(?: defer)? src="\.\/([\w-]+\.js)(?:\?[^"]*)?"><\/script>/g)].map(([,path])=>read(path)));
  if (!scripts.length) throw Error(`Keine Anwendungsskripte in ${page}`);
  html = html.replace(/<script(?: defer)? src="[^"]*"><\/script>/g,"");
  if (!/<link rel="stylesheet" href="\.\/style\.css[^"]*">/.test(html)) throw Error(`Kein Stylesheet in ${page}`);
  html = html.replace(/<link rel="stylesheet" href="\.\/style\.css[^"]*">/,()=>"<style>"+stylesheet+"</style>");
  html = html.replace("<main",'<p class="offline-note">Offline-Kopie: Rechner, Graph, Themenkatalog und Umrechner funktionieren ohne Internet. Videos und neue Wechselkurse benötigen Internet.</p><main');
  if (/<script\b|<link\b[^>]*\brel="stylesheet"/i.test(html)) throw Error(`Ungebündelte Ressource in ${page}`);
  entries[page] = {html,scripts};
}
const data = Object.fromEntries(await Promise.all(dataFiles.map(async path=>[path,JSON.parse(await read("data/"+path))])));
// Keep help as unparsed text until requested by a tool view.
const lazyData = {};
for (const helpPath of ["docs/help/topics.json", "docs/help/topics.en.json"]) {
 const helpTopics = JSON.parse(await read(helpPath));
 for (const topic of Object.values(helpTopics)) {
  for (const image of topic.images ?? []) {
    if (!/^[a-z0-9][a-z0-9-]*\.webp$/.test(image.file)) throw Error(`Ungültiger Name für Hilfebild: ${image.file}`);
    const bytes=await readFile(join(source,"docs/help/images",image.file));
    image.src="data:image/webp;base64,"+bytes.toString("base64");
  }
 }
 lazyData[helpPath]=JSON.stringify(helpTopics);
}
const bundle = literal({online,entries,data,lazyData});
await writeFile(destination,`<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Rechner4M3 · Offline</title>
<style>html{background:#0b141f;color:#f0f7ff;color-scheme:light dark;font:1rem system-ui}@media(prefers-color-scheme:light){html{background:#edf4f8;color:#182b3d}}body{margin:0}iframe{display:block;position:fixed;inset:0;width:100%;height:100%;border:0}</style></head>
<body><noscript>Rechner4M3 benötigt JavaScript.</noscript><script id="rechner4m3-bundle" type="application/json">${bundle}</script>
<script>${runtime}</script></body></html>`);
