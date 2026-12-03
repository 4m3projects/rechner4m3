/* Embedded only into the downloadable single-file build. */
(() => {
  const bundle = JSON.parse(document.querySelector("#rechner4m3-bundle").textContent);
  const home = new URL(bundle.online);
  const consentKey = "p4m3.ytVorschaubilder";
  const values = new Map();
  const storage = {
    getItem: key => values.get(key) ?? null,
    setItem(key, value) { if (key !== consentKey) values.set(key, String(value)); },
    removeItem: key => values.delete(key),
  };
  let frame, app;

  function route(input) {
    try {
      const url = new URL(input, home);
      if (url.origin !== home.origin || !url.pathname.startsWith(home.pathname)) return null;
      const name = url.pathname.slice(home.pathname.length) || "index.html";
      return Object.hasOwn(bundle.entries, name) ? {name, url} : null;
    } catch { return null; }
  }
  function frameURL(url) {
    const suffix = url.pathname.slice(home.pathname.length) + url.search + url.hash;
    return suffix ? "#" + encodeURIComponent(suffix) : location.href.split("#")[0];
  }
  function routeFromHash() {
    try { return route(decodeURIComponent(location.hash.slice(1))) ?? route(home); }
    catch { return route(home); }
  }
  function readData(input) {
    const url = new URL(String(input), home);
    if (url.origin !== home.origin || !url.pathname.startsWith(home.pathname)) return Promise.resolve(new Response(null, {status:404}));
    const path = url.pathname.slice(home.pathname.length);
    const key = path.startsWith("data/") ? path.slice(5) : "";
    const body = key && Object.hasOwn(bundle.data, key) ? JSON.stringify(bundle.data[key]) : bundle.lazyData?.[path];
    return Promise.resolve(typeof body === "string"
      ? new Response(body, {headers: {"Content-Type":"application/json"}})
      : new Response(null, {status:404}));
  }
  function show(next) {
    if (app && app.url.href === next.url.href) return;
    if (app && app.url.pathname === next.url.pathname && app.url.search === next.url.search) {
      app.url = next.url;
      frame.contentDocument.querySelector("base").href=next.url.href;
      frame.contentWindow.dispatchEvent(new frame.contentWindow.Event("hashchange"));
      frame.contentDocument.getElementById(app.url.hash.slice(1))?.scrollIntoView();
      return;
    }

    frame?.remove();
    frame = document.createElement("iframe");
    frame.title = "Rechner4M3 Offline";
    frame.allowFullscreen = true;
    // An about:blank document inherits this file's origin. A canonical base
    // resolves links, while application data and navigation stay in this file.
    document.body.append(frame);
    const view = frame.contentWindow, doc = frame.contentDocument;
    app = {
      url: next.url, storage, readData,
      replaceRoute(target) {
        const updated = route(new URL(target, this.url));
        if (!updated) return;
        this.url = updated.url;
        history.replaceState(null, "", frameURL(updated.url));
      },
    };
    const entry = bundle.entries[next.name];
    doc.open();
    doc.write(entry.html.replace("<head>", '<head><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data:">'));
    doc.close();
    const base=doc.createElement("base");base.href=next.url.href;doc.head.prepend(base);
    view.rechnerOffline = app;
    for (const script of entry.scripts) {
      const element = doc.createElement("script");element.textContent = script;doc.body.append(element);
    }
    doc.addEventListener("click", event => {
      const link = event.target.closest("a[href]");
      if (!link || event.defaultPrevented || event.button !== 0 || link.hasAttribute("download")) return;
      const internal = route(link.href);
      if (!internal) {
        if (!link.target) { link.target = "_blank"; link.rel = "noopener noreferrer"; }
        return;
      }
      event.preventDefault();
      const skipTo = link.getAttribute("href").startsWith("#") && doc.getElementById(internal.url.hash.slice(1));
      if (skipTo) { skipTo.scrollIntoView(); return; }
      history.pushState(null, "", frameURL(internal.url));
      show(internal);
    });
  }
  addEventListener("hashchange", () => show(routeFromHash()));
  show(routeFromHash());
})();
