// =========================================================================
// MODULE #6: CREATE PLATFORM (MODULE 41 UNIVERSAL ENGINE)
// Auto-Spawns: 🧩 Create Platform Folder + Any Platform with spawnFolder=true!
// =========================================================================
(function registerCreatePlatformModule() {
  const esc = window.OwnerUI.esc;
  let platforms = [];
  let loaded = false;
  let needKey = false;
  let totalBadge = null;
  let lastTestOut = null;

  function registerDynamicPlatformFolders(list) {
    (list || []).forEach(p => {
      if (!p || !p.id || !p.name) return;
      if (p.spawnFolder === false || p.status === "archived") return;
      window.OwnerOS.registerFolder({
        id: `dyn_plat_${p.id}`,
        name: p.name,
        subtitle: p.category || "Custom Platform",
        icon: p.icon || "🌐",
        color: p.color || "indigo",
        order: 40,
        badge: () => (p.status ? p.status.toUpperCase() : "API"),
        open: () => window.SlideRouter.open("platform_studio", { pid: p.id })
      });
    });
  }

  async function fetchSummary() {
    const base = window.OwnerAPI.getNodes().ownerCore;
    if (!base) return;
    try {
      const r = await fetch(`${base}/api/pf/summary?_t=${Date.now()}`, { cache: "no-store" });
      if (r.ok) {
        const d = await r.json();
        if (d && d.ok) {
          totalBadge = Number(d.platforms_total || 0);
          if (Array.isArray(d.platforms_spawned)) registerDynamicPlatformFolders(d.platforms_spawned);
          window.DesktopHome?.renderFoldersGrid?.();
        }
      }
    } catch {}
  }

  async function loadPlatforms() {
    if (!window.OwnerAPI.getOwnerKey()) {
      needKey = true; loaded = true; window.SlideRouter.refresh(); return;
    }
    const r = await window.OwnerAPI.coreApi("/api/platforms", "GET");
    loaded = true;
    if (!r.ok) {
      if (r.status === 401) needKey = true;
      window.SlideRouter.refresh();
      return;
    }
    needKey = false;
    platforms = r.data.platforms || [];
    totalBadge = platforms.length;
    registerDynamicPlatformFolders(platforms);
    window.DesktopHome?.renderFoldersGrid?.();
    window.SlideRouter.refresh();
  }

  window.PlatMod = {
    async reload() { await loadPlatforms(); window.OwnerAPI.fetchLiveStats(); },

    async savePlatform(editId = "") {
      const name = (document.getElementById("plName")?.value || "").trim();
      const baseUrl = (document.getElementById("plBaseUrl")?.value || "").trim();
      const apiPrefix = (document.getElementById("plPrefix")?.value || "").trim();
      const category = document.getElementById("plCat")?.value || "API";
      const env = document.getElementById("plEnv")?.value || "Production";
      const icon = (document.getElementById("plIcon")?.value || "🌐").trim();
      const color = document.getElementById("plCol")?.value || "indigo";
      const authType = document.getElementById("plAuthType")?.value || "bearer";
      const authHeader = (document.getElementById("plAuthHdr")?.value || "Authorization").trim();
      const secretValue = (document.getElementById("plSecret")?.value || "").trim();
      const spawnFolder = Boolean(document.getElementById("plSpawn")?.checked);
      const description = (document.getElementById("plDesc")?.value || "").trim();
      if (!name) return window.OwnerUI.toast("Platform Name required hai!", "warning");

      const payload = { name, baseUrl, apiPrefix, category, env, icon, color, authType, authHeader, spawnFolder, description };
      if (editId) payload.id = editId;
      if (secretValue) payload.secretValue = secretValue;

      const r = await window.OwnerAPI.coreApi("/api/platforms", "POST", payload);
      if (!r.ok) return window.OwnerUI.toast(`❌ ${(r.data && r.data.message) || "Save failed"}`, "error");
      await loadPlatforms();
      window.OwnerAPI.fetchLiveStats();
      window.OwnerUI.toast(`🧩 "${name}" Saved in MongoDB!`, "success");
      window.SlideRouter.replace("platform_studio", { pid: r.data.platform.id });
    },

    async addEndpoint(pid) {
      const name = (document.getElementById("peName")?.value || "").trim();
      const method = document.getElementById("peMethod")?.value || "GET";
      const path = (document.getElementById("pePath")?.value || "").trim();
      const responsePath = (document.getElementById("peMap")?.value || "$.ok").trim();
      if (!name || !path.startsWith("/")) return window.OwnerUI.toast("Endpoint Name aur '/' se shuru hone wala Path daalein!", "warning");
      const r = await window.OwnerAPI.coreApi(`/api/platforms/${encodeURIComponent(pid)}/endpoints`, "POST", { name, method, path, responsePath });
      if (!r.ok) return window.OwnerUI.toast(`❌ ${(r.data && r.data.message) || "Failed"}`, "error");
      await loadPlatforms();
      window.OwnerUI.toast(`✅ Endpoint ${method} ${path} Added!`, "success");
    },

    async testEndpoint(pid, epId, method) {
      const run = async () => {
        window.OwnerUI.toast("🧪 Running SSRF-Safe Live API Test from Render...", "info");
        const r = await window.OwnerAPI.coreApi(`/api/platforms/${encodeURIComponent(pid)}/endpoints/${encodeURIComponent(epId)}/test`, "POST", { confirmed: true });
        lastTestOut = r.data || { ok: false, message: `HTTP ${r.status}` };
        window.OwnerUI.toast(r.ok ? `🟢 HTTP ${lastTestOut.status} (${lastTestOut.ms}ms)` : `❌ Test Error: ${lastTestOut.message || lastTestOut.status}`, r.ok ? "success" : "error");
        window.SlideRouter.refresh();
      };
      if (method !== "GET") {
        window.OwnerUI.confirmAction({
          title: `Execute ${method} Test?`,
          message: "Write method execute karne ke liye confirmation zaroori hai.",
          confirmLabel: `Yes, Run ${method}`,
          danger: true,
          onConfirm: run
        });
      } else {
        await run();
      }
    },

    async clonePlatform(pid) {
      const r = await window.OwnerAPI.coreApi(`/api/platforms/${encodeURIComponent(pid)}/clone`, "POST", {});
      if (r.ok) {
        await loadPlatforms();
        window.OwnerUI.toast("📋 Platform Cloned (Secrets Excluded)!", "success");
      }
    },

    deletePlatform(pid, name) {
      window.OwnerUI.confirmAction({
        title: `Delete Platform "${name}"?`,
        message: "MongoDB se platform aur uske endpoints permanently delete honge.",
        confirmLabel: "🗑 Delete",
        danger: true,
        onConfirm: async () => {
          const r = await window.OwnerAPI.coreApi(`/api/platforms/${encodeURIComponent(pid)}`, "DELETE");
          if (r.ok) {
            await loadPlatforms();
            window.OwnerAPI.fetchLiveStats();
            window.OwnerUI.toast("🗑 Platform Deleted", "info");
            window.SlideRouter.back();
          }
        }
      });
    }
  };

  // SLIDE 1: PLATFORMS LIST + CREATE
  window.SlideRouter.register("platforms_list", {
    title: "🧩 Create Platform (Module 41)",
    subtitle: "Module #6 • Universal External API Connector & Auto-Folder Spawner",
    headerRight() { return `<button onclick="PlatMod.reload()" class="btn-3d b-slate py-1.5 px-2.5 text-xs">🔄</button>`; },
    render() {
      if (needKey) return window.OwnerModAuth.renderKeyCard("PlatMod.reload()");
      return `
        <div class="card-3d space-y-3 border-purple-500/40 text-xs">
          <div class="font-black text-sm text-purple-300">➕ Create New Platform / Server / API</div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input id="plName" type="text" placeholder="Platform Name *" class="inp-3d">
            <select id="plCat" class="inp-3d"><option>API</option><option>Website</option><option>Coaching</option><option>Hosting</option><option>Payment</option></select>
            <select id="plEnv" class="inp-3d"><option>Production</option><option>Staging</option><option>Development</option></select>
            <input id="plBaseUrl" type="text" placeholder="HTTPS Base URL (SSRF Safe)" class="inp-3d sm:col-span-2 font-mono">
            <input id="plPrefix" type="text" placeholder="API Prefix e.g. /api/v1" class="inp-3d font-mono">
            <select id="plAuthType" class="inp-3d"><option value="bearer">Bearer Token</option><option value="api_key">API Key Header</option><option value="none">No Auth</option></select>
            <input id="plAuthHdr" type="text" value="Authorization" placeholder="Auth Header Name" class="inp-3d font-mono">
            <input id="plSecret" type="password" placeholder="Write-Only Secret (Vault Encrypted)" class="inp-3d">
            <input id="plIcon" type="text" value="🌐" placeholder="Emoji Icon" class="inp-3d">
            <select id="plCol" class="inp-3d"><option value="indigo">Indigo</option><option value="blue">Blue</option><option value="purple">Purple</option><option value="green">Green</option><option value="amber">Amber</option><option value="cyan">Cyan</option></select>
            <label class="flex items-center gap-2 font-bold text-emerald-300 px-1 cursor-pointer"><input id="plSpawn" type="checkbox" checked class="w-4 h-4 accent-emerald-500"><span>Auto-Spawn 3D Folder</span></label>
            <input id="plDesc" type="text" placeholder="Short description..." class="inp-3d sm:col-span-3">
          </div>
          <button onclick="PlatMod.savePlatform()" class="btn-3d b-purple w-full py-2.5 text-sm">🚀 Create Platform in MongoDB</button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          ${platforms.length ? platforms.map(p => `
            <div onclick="SlideRouter.open('platform_studio', { pid: '${esc(p.id)}' })" class="card-3d cursor-pointer space-y-2 border-indigo-500/40 hover:border-purple-400 transition text-xs">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <div class="font-black text-sm text-white truncate">${esc(p.icon || "🧩")} ${esc(p.name)}</div>
                  <div class="text-[11px] font-mono text-sky-400 truncate">${esc(p.baseUrl || "--")}${esc(p.apiPrefix || "")}</div>
                </div>
                <span class="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 text-[9.5px] font-black">${esc(p.env)}</span>
              </div>
              <div class="text-[10.5px] text-slate-400 font-bold">
                ${esc(p.category)} • ${(p.endpoints || []).length} Endpoints • ${p.secretConfigured ? "🔐 Vault Set" : "No Secret"} ${p.spawnFolder ? "• 📁 Folder ON" : ""}
              </div>
            </div>`).join("") : `<div class="card-3d col-span-full text-center py-8 text-xs text-slate-400 font-bold">Abhi koi custom platform created nahi hai.</div>`}
        </div>`;
    },
    onMount() { if (!loaded) loadPlatforms(); }
  });

  // SLIDE 2: PLATFORM STUDIO (ENDPOINTS + LIVE SSRF TESTER)
  window.SlideRouter.register("platform_studio", {
    title(p) {
      const pl = platforms.find(x => x.id === p.pid);
      return pl ? `${pl.icon || "🧩"} ${pl.name}` : "Platform Studio";
    },
    subtitle: "Module 41 • Endpoints, Encrypted Vault & Live Server-Side API Tester",
    render(p) {
      if (needKey) return window.OwnerModAuth.renderKeyCard("PlatMod.reload()");
      const pl = platforms.find(x => x.id === p.pid);
      if (!pl) return `<div class="card-3d text-center py-10 text-rose-400 font-bold">Platform load ho raha hai... <button onclick="PlatMod.reload()" class="btn-3d b-blue ml-2 py-1 px-3 text-xs">Load</button></div>`;

      const eps = pl.endpoints || [];
      return `
        <div class="card-3d flex flex-wrap items-center justify-between gap-2 border-purple-500/40 text-xs">
          <div class="min-w-0">
            <div class="font-mono font-black text-sky-300 break-all">${esc(pl.baseUrl || "--")}${esc(pl.apiPrefix || "")}</div>
            <div class="text-[11px] text-slate-400 font-bold mt-0.5">Auth: ${esc(pl.authType)} (${esc(pl.authHeader)}) • Vault: <b class="text-emerald-300">${pl.secretConfigured ? "Encrypted 🔐" : "Empty"}</b></div>
          </div>
          <div class="flex gap-2">
            <button onclick="PlatMod.clonePlatform('${esc(pl.id)}')" class="btn-3d b-slate py-1.5 px-3 text-xs">📋 Clone</button>
            <button onclick="PlatMod.deletePlatform('${esc(pl.id)}','${esc(pl.name)}')" class="btn-3d b-rose py-1.5 px-3 text-xs">🗑</button>
          </div>
        </div>

        <div class="card-3d space-y-2.5 border-indigo-500/40 text-xs">
          <div class="font-black text-sm text-indigo-300">➕ Add API Endpoint & JSONPath Mapper</div>
          <div class="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input id="peName" type="text" placeholder="Endpoint Name *" class="inp-3d">
            <select id="peMethod" class="inp-3d"><option>GET</option><option>POST</option><option>PUT</option><option>PATCH</option><option>DELETE</option></select>
            <input id="pePath" type="text" placeholder="/health ya /users" class="inp-3d font-mono">
            <input id="peMap" type="text" value="$.ok" placeholder="Map e.g. $.data.total" class="inp-3d font-mono">
          </div>
          <button onclick="PlatMod.addEndpoint('${esc(pl.id)}')" class="btn-3d b-blue w-full py-2.5">➕ Register Endpoint</button>
        </div>

        <div class="space-y-2">
          ${eps.length ? eps.map(ep => `
            <div class="row-3d flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span class="px-2 py-0.5 rounded bg-slate-800 text-emerald-300 font-black text-[10px]">${esc(ep.method)}</span>
                <b class="text-white ml-1.5">${esc(ep.name)}</b>
                <span class="font-mono text-sky-400 ml-1.5">${esc(ep.path)}</span>
                <div class="text-[10px] text-slate-400 mt-0.5">JSONPath: <code class="text-emerald-300">${esc(ep.responsePath)}</code></div>
              </div>
              <button onclick="PlatMod.testEndpoint('${esc(pl.id)}','${esc(ep.id)}','${esc(ep.method)}')" class="btn-3d b-green py-1.5 px-3 text-[11px]">🧪 Live Test</button>
            </div>`).join("") : `<div class="card-3d text-center py-6 text-xs text-slate-400 font-bold">Abhi koi endpoint register nahi hai.</div>`}
        </div>

        ${lastTestOut ? `
          <div class="card-3d space-y-2 border-cyan-500/40 text-xs">
            <div class="font-black text-cyan-300">🧪 Last Server-Side Test Result (HTTP ${esc(lastTestOut.status || 0)} • ${esc(lastTestOut.ms || 0)}ms)</div>
            <div class="text-emerald-300 font-bold">Mapped (${esc(lastTestOut.mapped_path || "")}): <span class="text-white">${esc(JSON.stringify(lastTestOut.mapped_value))}</span></div>
            <pre class="p-2.5 rounded-xl bg-[#050a16] text-[10.5px] text-slate-300 overflow-x-auto max-h-48 m-0">${esc(JSON.stringify(lastTestOut.preview || lastTestOut, null, 2))}</pre>
          </div>` : ""}
      `;
    },
    onMount() { if (!loaded) loadPlatforms(); }
  });

  window.OwnerOS.registerFolder({
    id: "create_platform_m41",
    name: "Create Platform",
    subtitle: "Module 41 API Studio",
    icon: "🧩",
    color: "purple",
    order: 7,
    badge: () => (totalBadge !== null ? `${totalBadge} APIs` : null),
    open: () => window.SlideRouter.open("platforms_list")
  });

  fetchSummary();
})();
