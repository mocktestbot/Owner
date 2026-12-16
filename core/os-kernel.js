// =========================================================================
// OWNER OS KERNEL — AUTO-FOLDER REGISTRY + LIVE MONGODB BACKEND SYNC
// Syncs Folders, Order, Hidden State & Nodes automatically with Render API!
// =========================================================================
window.OwnerOS = (function () {
  const CUSTOM_FOLDERS_KEY = "raj_os_custom_folders_v1";
  const PREFS_KEY = "raj_os_folder_prefs_v1";
  const AUDIT_KEY = "raj_os_audit_v1";

  const codeFolders = new Map();
  const loadErrors = [];
  let backendModules = [];
  let backendModuleErrors = [];

  function getPrefs() {
    try { return JSON.parse(localStorage.getItem(PREFS_KEY)) || { disabled: [], order: [] }; }
    catch { return { disabled: [], order: [] }; }
  }

  function savePrefsLocal(p) {
    localStorage.setItem(PREFS_KEY, JSON.stringify(p));
  }

  function getCustomFolders() {
    try { return JSON.parse(localStorage.getItem(CUSTOM_FOLDERS_KEY)) || []; }
    catch { return []; }
  }

  function saveCustomFoldersLocal(arr) {
    localStorage.setItem(CUSTOM_FOLDERS_KEY, JSON.stringify(arr));
  }

  function isCloudReady() {
    const n = window.OwnerAPI.getNodes();
    return Boolean(n.ownerCore && window.OwnerAPI.getOwnerKey());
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

  // Pull live state from Render + MongoDB (/api/os/bootstrap)
  async function syncFromBackend(silent = true) {
    if (!isCloudReady()) {
      window.DesktopHome?.refreshCloudBadge?.();
      return { ok: false, skipped: true };
    }
    const res = await window.OwnerAPI.coreApi("/api/os/bootstrap", "GET");
    if (!res.ok || !res.data) {
      window.DesktopHome?.refreshCloudBadge?.();
      if (!silent) {
        window.OwnerUI.toast(`⚠️ Backend Sync Failed: ${(res.data && res.data.message) || "Check URL/Key"}`, "error");
      }
      return res;
    }

    const d = res.data;
    if (Array.isArray(d.folders)) {
      saveCustomFoldersLocal(d.folders);
    }
    if (d.prefs && typeof d.prefs === "object") {
      savePrefsLocal({
        disabled: Array.isArray(d.prefs.disabled) ? d.prefs.disabled : [],
        order: Array.isArray(d.prefs.order) ? d.prefs.order : []
      });
    }
    if (d.nodes && typeof d.nodes === "object") {
      const curCore = window.OwnerAPI.getNodes().ownerCore;
      window.OwnerAPI.saveNodes({ ...d.nodes, ownerCore: d.nodes.ownerCore || curCore });
    }
    backendModules = Array.isArray(d.loaded_modules) ? d.loaded_modules : [];
    backendModuleErrors = Array.isArray(d.module_errors) ? d.module_errors : [];

    window.DesktopHome?.renderFoldersGrid?.();
    window.DesktopHome?.refreshCloudBadge?.();
    if (!silent) {
      window.OwnerUI.toast(`🟢 Synced with MongoDB (${(d.folders || []).length} folders)`, "success");
    }
    return res;
  }

  async function addCustomFolder({ name, subtitle, icon, color, targetUrl, notes }) {
    const id = "cf_" + Date.now().toString(36).slice(-5);
    const item = {
      id,
      name: String(name || "New Module").trim(),
      subtitle: String(subtitle || "Custom Folder").trim(),
      icon: String(icon || "📁").trim() || "📁",
      color: String(color || "blue"),
      targetUrl: String(targetUrl || "").trim(),
      notes: String(notes || "").trim(),
      source: "custom"
    };

    // Optimistic local save so UI updates in 0ms
    const list = getCustomFolders();
    list.push(item);
    saveCustomFoldersLocal(list);
    logEvent("FOLDER_ADDED", `Added 3D/4D Folder "${item.name}"`);
    window.DesktopHome?.renderFoldersGrid?.();

    // Push permanently to MongoDB via Render Backend
    if (isCloudReady()) {
      const res = await window.OwnerAPI.coreApi("/api/os/folders", "POST", item);
      if (res.ok && res.data && Array.isArray(res.data.folders)) {
        saveCustomFoldersLocal(res.data.folders);
        window.DesktopHome?.renderFoldersGrid?.();
        window.DesktopHome?.refreshCloudBadge?.();
      } else if (!res.ok) {
        window.OwnerUI.toast(`⚠️ Saved locally, cloud sync error: ${(res.data && res.data.message) || res.status}`, "warning");
      }
    }
    return id;
  }

  async function removeCustomFolder(id) {
    const list = getCustomFolders().filter(x => x.id !== id);
    saveCustomFoldersLocal(list);
    logEvent("FOLDER_REMOVED", `Removed custom folder ${id}`);
    window.DesktopHome?.renderFoldersGrid?.();

    if (isCloudReady()) {
      const res = await window.OwnerAPI.coreApi(`/api/os/folders/${encodeURIComponent(id)}`, "DELETE");
      if (res.ok && res.data && Array.isArray(res.data.folders)) {
        saveCustomFoldersLocal(res.data.folders);
        window.DesktopHome?.renderFoldersGrid?.();
      }
    }
  }

  async function pushPrefsToCloud(prefs) {
    if (!isCloudReady()) return;
    await window.OwnerAPI.coreApi("/api/os/folders/prefs", "POST", prefs);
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
    savePrefsLocal(prefs);
    pushPrefsToCloud(prefs);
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
    savePrefsLocal(prefs);
    pushPrefsToCloud(prefs);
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
      console.warn("Manifest load skipped:", e);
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
    syncFromBackend,
    isCloudReady,
    getCustomFolders,
    logEvent,
    getEvents,
    getLoadErrors: () => loadErrors,
    getBackendModules: () => backendModules,
    getBackendModuleErrors: () => backendModuleErrors
  };
})();
