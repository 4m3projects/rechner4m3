const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { mkdtempSync, readFileSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const test = require("node:test");

test("Eine Offline-Datei enthält dieselben fünf Ansichten und alle lokalen Datensätze", () => {
  const temp = mkdtempSync(join(tmpdir(), "rechner-offline-"));
  try {
    const target = join(temp, "Rechner4M3.html");
    execFileSync(process.execPath, ["scripts/build-offline.mjs", ".", target], {cwd:__dirname});
    const result = readFileSync(target,"utf8");
    const [,payload] = result.match(/id="rechner4m3-bundle" type="application\/json">([^<]+)<\/script>/);
    const bundle = JSON.parse(payload);
    assert.deepEqual(Object.keys(bundle.entries),["index.html","graph.html","themen.html","umrechner.html","lernvideo.html"]);
    for (const {html,scripts} of Object.values(bundle.entries)) {
      assert.match(html,/<style>.+/s);
      assert.match(html,/class="utility-bar"/);
      assert.match(html,/id="settings-open"/);
      assert.match(html,/id="help-open" data-help-topic=/);
      assert.match(html,/id="fullscreen-enter"/);
      assert.match(html,/id="fullscreen-exit" hidden/);
      assert.doesNotMatch(html,/<script[^>]+src=|rel="stylesheet"/);
      assert.ok(scripts.length >= 1);
    }
    assert.deepEqual(Object.keys(bundle.data),["kanaele.json","themen.json","upload-dates.json","lernnotizen.json","kurse.json"]);
    assert.equal(bundle.data["kurse.json"].rates.EUR,1);
    const topics=JSON.parse(bundle.lazyData["docs/help/topics.json"]);
    assert.deepEqual(Object.keys(topics),["rechner","graph","themen","umrechnen","lernvideo"]);
    const example=topics.graph.images[0];
    assert.ok(example.alt&&example.caption&&example.width>0&&example.height>0);
    const image=readFileSync(join(__dirname,"docs/help/images",example.file));
    assert.equal(example.src,"data:image/webp;base64,"+image.toString("base64"));
    for(const [key,topic] of Object.entries(topics)){
      assert.ok(topic.title&&topic.intro&&topic.steps.length>=2);
      assert.ok(Object.values(bundle.entries).some(({html})=>html.includes('data-help-topic="'+key+'"')));
    }
  } finally { rmSync(temp,{recursive:true,force:true}); }
});
