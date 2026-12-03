(() => {
  const local = window.RechnerLocale;
  const en = !!local?.english;
  const key = "4m3.theme.v1";
  const root = document.documentElement;
  const system = matchMedia("(prefers-color-scheme: dark)");
  const offline = window.rechnerOffline;
  const choices = {system:"System", light:en?"Light":"Hell", dark:en?"Dark":"Dunkel"};
  let setting = "system", dialog;
  const closeName = en ? "Close" : "Schließen";

  function shell(dialog, heading, body) {
    const header = document.createElement("div");
    header.className = "dialog-head";
    const form = document.createElement("form");
    form.method = "dialog";
    const close = document.createElement("button");
    close.className = "dialog-close";
    close.type = "submit";
    close.value = "cancel";
    close.title = closeName;
    close.setAttribute("aria-label",closeName);
    close.textContent = "×";
    form.append(close);
    header.append(heading,form);
    body.classList.add("dialog-scroll");
    dialog.classList.add("share-dialog");
    dialog.setAttribute("aria-labelledby",heading.id);
    dialog.append(header,body);
  }
  function open(dialog, opener, {focus, fallback}={}) {
    if (dialog.open) return;
    dialog.returnValue = "";
    dialog.querySelector(".dialog-scroll").scrollTop = 0;
    dialog.showModal();
    focus?.focus({preventScroll:true});
    dialog.addEventListener("close",()=>{
      const next = opener?.isConnected && !opener.disabled ? opener : fallback;
      next?.focus({preventScroll:true});
    },{once:true});
  }
  window.RechnerDialogs = Object.freeze({shell,open});
  const normalize = value => Object.hasOwn(choices, value) ? value : "system";
  const storage = () => offline?.storage ?? localStorage;

  function apply(value) {
    setting = normalize(value);
    const resolved = setting === "system" ? (system.matches ? "dark" : "light") : setting;
    root.dataset.theme = resolved;
    if (dialog) dialog.querySelectorAll("input[name=theme]").forEach(input => {input.checked = input.value === setting;});
    window.dispatchEvent(new CustomEvent("4m3:theme",{detail:{theme:resolved}}));
  }
  function load() {
    try { apply(storage().getItem(key)); } catch { apply(setting); }
  }
  load();
  const onSystemChange = () => { if (setting === "system") apply(setting); };
  if (system.addEventListener) system.addEventListener("change",onSystemChange);
  else system.addListener(onSystemChange);
  if (!offline) window.addEventListener("storage",event=>{if(event.key===key||event.key===null)load();});

  function settingsDialog() {
    const opener = document.querySelector("#settings-open");
    if (!opener) return;
    dialog = document.createElement("dialog");
    dialog.id="settings-dialog";
    const heading=document.createElement("h2"), body=document.createElement("div");
    heading.id="settings-title";heading.textContent=en?"Settings":"Einstellungen";
    const group=document.createElement("fieldset"), legend=document.createElement("legend");
    group.className="settings-options";legend.textContent=en?"Appearance":"Darstellung";
    group.append(legend);body.append(group);shell(dialog,heading,body);
    for (const [value,name] of Object.entries(choices)) {
      const field = document.createElement("label");
      const input = document.createElement("input");
      input.type = "radio";
      input.name = "theme";
      input.value = value;
      input.checked = value === setting;
      input.addEventListener("change",()=>{
        if (!input.checked) return;
        try { storage().setItem(key,value); } catch { /* The choice still works for the open page. */ }
        apply(value);
      });
      field.append(input,name);
      group.append(field);
    }
    document.body.append(dialog);
    opener.addEventListener("click",()=>open(dialog,opener));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",settingsDialog,{once:true});
  else settingsDialog();
})();
