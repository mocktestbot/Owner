// =========================================================================
// OWNER OS KERNEL — AUTO-FOLDER REGISTRY & PLUG-IN LOADER (core/os-kernel.js)
// Any drop-in module in modules/*.js simply calls OwnerOS.registerFolder({...})
// and its 3D/4D Folder automatically appears on the Date & Time Desktop!
// =========================================================================
window.OwnerOS = (function () {
  const CUSTOM_FOLDERS_KEY = "raj_os_custom_folders_v1";
  const PREFS_KEY = "raj_os_folder_prefs_v1";
  const AUDIT_KEY = "raj_os_audit_v1";

  const codeFolders = new Map(); // Registered dynamically by modules/*.js
  const loadErrors = [];

  function getPrefs() {
    try { return JSON.parse(localStorage.getItem(PREFS_KEY)) || { disabled: [], order: [] }; }
    catch { return { disabled: [], order: [] }; }
  }

  function savePrefs(p) {
    localStorage.setItem(PREFS_KEY, JSON.stringify(p));
  }

  function getCustomFolders() {
    try { return JSON.parse(localStorage.getItem(CUSTOM_FOLDERS_KEY)) || []; }
    catch { return []; }
  }

  function saveCustomFolders(arr) {
    localStorage.setItem(CUSTOM_FOLDERS_KEY, JSON.stringify(arr));
  }

  function logEvent(action, detail) {
    try {
      const list = JSON.parse(localStorage.getItem(AUDIT_KEY)) || [];
      list.unshift({
        id: "EVT-" + Math.floor(100 + Math.random() * 900),
        action,
        detail,
        at: new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: true })
      });
      localStorage.setItem(AUDIT_KEY, JSON.stringify(list.slice(0, 80)));
    } catch {}
  }

  function getEvents() {
    try { return JSON.parse(localStorage.getItem(AUDIT_KEY)) || []; }
    catch { return []; }
  }

  /**
   * Called by ANY plug-in module file (modules/mod-*.js):
   * OwnerOS.registerFolder({
   *   id: "utr_manager",
   *   name: "UTR Payments",
   *   subtitle: "Approve & Verify",
   *   icon: "💳",
   *   color: "amber", // blue|indigo|green|amber|cyan|rose|purple|teal
   *   badge: () => "3 Pending",
   *   open: () => SlideRouter.open("utr_list")
   * });
   */
  function registerFolder(def) {
    if (!def || !def.id || !def.name) return;
    codeFolders.set(String(def.id), {
      id: String(def.id),
      name: String(def.name),
      subtitle: String(def.subtitle || "Module"),
      icon: String(def.icon || "📁"),
      color: String(def.color || "blue"),
      badge: def.badge || null,
      open: typeof def.open === "function" ? def.open : () => window.OwnerUI.toast(`${def.name} opened`),
      source: "plugin"
    });
    window.DesktopHome?.renderFoldersGrid?.();
  }

  function addCustomFolder({ name, subtitle, icon, color, targetUrl, notes }) {
    const id = "cf_" + Date.now().toString(36).slice(-5);
    const list = getCustomFolders();
    list.push({
      id,
      name: String(name || "New Module").trim(),
      subtitle: String(subtitle || "Custom Folder").trim(),
      icon: String(icon || "📁").trim() || "📁",
      color: String(color || "blue"),
      targetUrl: String(targetUrl || "").trim(),
      notes: String(notes || "").trim(),
      source: "custom"
    });
    saveCustomFolders(list);
    logEvent("FOLDER_ADDED", `Added 3D/4D Folder "${name}"`);
    window.DesktopHome?.renderFoldersGrid?.();
    return id;
  }

  function removeCustomFolder(id) {
    const list = getCustomFolders().filter(x => x.id !== id);
    saveCustomFolders(list);
    logEvent("FOLDER_REMOVED", `Removed custom folder ${id}`);
    window.DesktopHome?.renderFoldersGrid?.();
  }

  function getAllFolders() {
    const prefs = getPrefs();
    const disSet = new Set(prefs.disabled || []);
    const all = [];

    codeFolders.forEach(f => {
      all.push({ ...f, enabled: !disSet.has(f.id) });
    });

    getCustomFolders().forEach(cf => {
      all.push({
        ...cf,
        enabled: !disSet.has(cf.id),
        badge: cf.targetUrl ? "LIVE" : null,
        open: () => window.SlideRouter.open("custom_folder_view", { folderId: cf.id })
      });
    });

    // Respect saved custom ordering
    const ord = prefs.order || [];
    all.sort((a, b) => {
      const ia = ord.indexOf(a.id);
      const ib = ord.indexOf(b.id);
      if (ia === -1 && ib === -1) return 0;
      if (ia === -1) return 1;
      if (ib === -1) return -1;
      return ia - ib;
    });
    return all;
  }

  function getVisibleFolders() {
    return getAllFolders().filter(f => f.enabled);
  }

  function toggleFolderEnabled(id) {
    const prefs = getPrefs();
    const set = new Set(prefs.disabled || []);
    if (set.has(id)) set.delete(id);
    else set.add(id);
    prefs.disabled = Array.from(set);
    savePrefs(prefs);
    logEvent("FOLDER_TOGGLE", `Folder ${id} -> ${set.has(id) ? "HIDDEN" : "VISIBLE"}`);
    window.DesktopHome?.renderFoldersGrid?.();
  }

  function moveFolder(id, dir) {
    const allIds = getAllFolders().map(f => f.id);
    const idx = allIds.indexOf(id);
    const nxt = idx + dir;
    if (idx === -1 || nxt < 0 || nxt >= allIds.length) return;
    [allIds[idx], allIds[nxt]] = [allIds[nxt], allIds[idx]];
    const prefs = getPrefs();
    prefs.order = allIds;
    savePrefs(prefs);
    window.DesktopHome?.renderFoldersGrid?.();
  }

  function openFolderById(id) {
    const f = getAllFolders().find(x => x.id === id);
    if (!f) return;
    try {
      f.open();
    } catch (err) {
      window.OwnerUI.toast(`Module "${f.name}" error isolated cleanly`, "error");
      console.error("[OwnerOS Fault Isolation]", err);
    }
  }

  // Dynamic Drop-In Script Loader: Reads modules-manifest.json with Fault Isolation!
  function injectScript(src) {
    return new Promise((resolve) => {
      const s = document.createElement("script");
      s.src = `${src}${src.includes("?") ? "&" : "?"}v=${Date.now()}`;
      s.async = false;
      s.onload = () => resolve({ ok: true, src });
      s.onerror = () => {
        loadErrors.push({ src, reason: "Failed to load script file" });
        resolve({ ok: false, src });
      };
      document.body.appendChild(s);
    });
  }

  async function bootManifest() {
    try {
      const r = await fetch(`modules-manifest.json?_t=${Date.now()}`, { cache: "no-store" });
      if (!r.ok) return;
      const manifest = await r.json();
      const files = Array.isArray(manifest.modules) ? manifest.modules : [];
      for (const item of files) {
        if (!item) continue;
        const path = typeof item === "string" ? item : item.file;
        const enabled = typeof item === "string" ? true : item.enabled !== false;
        if (path && enabled) {
          await injectScript(path);
        }
      }
    } catch (e) {
      console.warn("Manifest load skipped (file:// or offline):", e);
    }
    window.DesktopHome?.renderFoldersGrid?.();
  }

  return {
    registerFolder,
    addCustomFolder,
    removeCustomFolder,
    getAllFolders,
    getVisibleFolders,
    toggleFolderEnabled,
    moveFolder,
    openFolderById,
    bootManifest,
    getCustomFolders,
    logEvent,
    getEvents,
    getLoadErrors: () => loadErrors
  };
})();
