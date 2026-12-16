// =========================================================================
// OWNER OS KERNEL — AUTO-FOLDER REGISTRY & PLUG-IN LOADER (core/os-kernel.js)
// Drop any module in modules/ + modules-manifest.json -> 3D/4D Folder Auto-Spawns!
// =========================================================================
window.OwnerOS = (function () {
  const codeFolders = new Map();
  const loadErrors = [];

  function registerFolder(def) {
    if (!def || !def.id || !def.name) return;
    codeFolders.set(String(def.id), {
      id: String(def.id),
      name: String(def.name),
      subtitle: String(def.subtitle || "Module"),
      icon: String(def.icon || "📁"),
      color: String(def.color || "blue"),
      order: Number(def.order ?? 100),
      badge: def.badge || null,
      open: typeof def.open === "function" ? def.open : () => {}
    });
    window.DesktopHome?.renderFoldersGrid?.();
  }

  function getVisibleFolders() {
    return Array.from(codeFolders.values()).sort((a, b) => a.order - b.order);
  }

  function openFolderById(id) {
    const f = codeFolders.get(String(id));
    if (!f) return;
    try {
      f.open();
    } catch (err) {
      window.OwnerUI.toast(`Module "${f.name}" error isolated`, "error");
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
        loadErrors.push({ src, reason: "Failed to load script" });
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
        if (path && enabled) await injectScript(path);
      }
    } catch (e) {
      console.warn("Manifest skipped:", e);
    }
    window.DesktopHome?.renderFoldersGrid?.();
  }

  return { registerFolder, getVisibleFolders, openFolderById, bootManifest, getLoadErrors: () => loadErrors };
})();
