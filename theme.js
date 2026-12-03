(() => {
  const local = window.RechnerLocale;
  const en = !!local?.english;
  const key = "4m3.theme.v1";
  const root = document.documentElement;
  const system = matchMedia("(prefers-color-scheme: dark)");
  const offline = window.rechnerOffline;
  const choices = {system:"System", light:en?"Light":"Hell", dark:en?"Dark":"Dunkel"};
  let setting = "system", dialog;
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
    dialog.className = "share-dialog";
    dialog.setAttribute("aria-labelledby","settings-title");
    dialog.innerHTML = en
      ? '<h2 id="settings-title">Settings</h2><fieldset class="settings-options"><legend>Appearance</legend></fieldset><form method="dialog" class="share-dialog-actions"><button>Close</button></form>'
      : '<h2 id="settings-title">Einstellungen</h2><fieldset class="settings-options"><legend>Darstellung</legend></fieldset><form method="dialog" class="share-dialog-actions"><button>Schließen</button></form>';
    const group = dialog.querySelector("fieldset");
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
    opener.addEventListener("click",()=>dialog.showModal());
    dialog.addEventListener("close",()=>opener.focus({preventScroll:true}));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",settingsDialog,{once:true});
  else settingsDialog();
})();
