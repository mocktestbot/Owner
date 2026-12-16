// =========================================================================
// MODULES #1 & #2: SERVERS + CLOUDFLARE WORKERS (modules/mod-infra-servers-cf.js)
// Auto-Spawns: 🖥️ Servers + ☁️ Cloudflare Workers 3D/4D Folders
// 100% Real MongoDB Persistence via Render Backend (/api/infra/servers & workers)
// =========================================================================
(function registerServersAndCfModule() {
  const esc = window.OwnerUI.esc;

  // Shared 1-time Owner Key unlock card helper used across modules
  window.OwnerModAuth = window.OwnerModAuth || {
    renderKeyCard(onSuccessExpr) {
      return `
        <div class="card-3d space-y-3 border-amber-500/50 text-xs">
          <div class="flex items-center gap-2.5">
            <span class="text-2xl">🔐</span>
            <div>
              <div class="font-black text-sm text-amber-300">Owner Master Key Required (1-Time Unlock)</div>
              <div class="text-[11px] text-slate-300 font-semibold">MongoDB live data load & save karne ke liye Render wala <b>OWNER_MASTER_KEY</b> ek baar daalein.</div>
            </div>
          </div>
          <div class="flex gap-2">
            <input id="modSharedOwnerKeyInp" type="password" placeholder="Enter OWNER_MASTER_KEY..." onkeydown="if(event.key==='Enter') OwnerModAuth.unlock(() => { ${onSuccessExpr} })" class="inp-3d flex-1">
            <button onclick="OwnerModAuth.unlock(() => { ${onSuccessExpr} })" class="btn-3d b-green px-4 shrink-0">🔓 Unlock</button>
          </div>
        </div>`;
    },
    async unlock(cb) {
      const k = (document.getElementById("modSharedOwnerKeyInp")?.value || "").trim();
      if (!k) return window.OwnerUI.toast("OWNER_MASTER_KEY daalein!", "warning");
      window.OwnerAPI.setOwnerKey(k);
      window.OwnerUI.toast("🔓 Key Saved — Loading MongoDB Data...", "info");
      if (typeof cb === "function") await cb();
      window.OwnerAPI.fetchLiveStats();
    }
  };

  let servers = [];
  let workers = [];
  let loadedSrv = false;
  let loadedCf = false;
  let needKeySrv = false;
  let needKeyCf = false;
  let sumCounts = { servers: null, workers: null };

  async function fetchSummary() {
    const base = window.OwnerAPI.getNodes().ownerCore;
    if (!base) return;
    try {
      const r = await fetch(`${base}/api/infra/summary?_t=${Date.now()}`, { cache: "no-store" });
      if (r.ok) {
        const d = await r.json();
        if (d && d.ok && d.counts) {
          sumCounts.servers = d.counts.servers;
          sumCounts.workers = d.counts.workers;
          window.DesktopHome?.renderFoldersGrid?.();
        }
      }
    } catch {}
  }

  async function loadKind(kind, silent = false) {
    if (!window.OwnerAPI.getOwnerKey()) {
      if (kind === "servers") { needKeySrv = true; loadedSrv = true; }
      else { needKeyCf = true; loadedCf = true; }
      window.SlideRouter.refresh();
      return false;
    }
    const r = await window.OwnerAPI.coreApi(`/api/infra/${kind}`, "GET");
    if (kind === "servers") loadedSrv = true; else loadedCf = true;
    if (!r.ok) {
      if (r.status === 401) {
        if (kind === "servers") needKeySrv = true; else needKeyCf = true;
      } else if (!silent) {
        window.OwnerUI.toast(`❌ ${(r.data && r.data.message) || "Load error"}`, "error");
      }
      window.SlideRouter.refresh();
      return false;
    }
    if (kind === "servers") {
      needKeySrv = false;
      servers = r.data.items || [];
      sumCounts.servers = servers.length;
    } else {
      needKeyCf = false;
      workers = r.data.items || [];
      sumCounts.workers = workers.length;
    }
    window.DesktopHome?.renderFoldersGrid?.();
    window.SlideRouter.refresh();
    return true;
  }

  window.SrvCfMod = {
    async reload(kind) {
      window.OwnerUI.toast("🔄 Syncing from MongoDB...", "info");
      await loadKind(kind, false);
      window.OwnerAPI.fetchLiveStats();
    },

    async addServer() {
      const name = (document.getElementById("svName")?.value || "").trim();
      const provider = document.getElementById("svProv")?.value || "Render";
      const url = (document.getElementById("svUrl")?.value || "").trim();
      const healthUrl = (document.getElementById("svHealth")?.value || "").trim();
      const region = (document.getElementById("svReg")?.value || "Singapore / Mumbai").trim();
      const plan = (document.getElementById("svPlan")?.value || "Free Tier").trim();
      if (!name) return window.OwnerUI.toast("Server Name required hai!", "warning");

      const r = await window.OwnerAPI.coreApi("/api/infra/servers", "POST", { name, provider, url, healthUrl, region, plan });
      if (!r.ok) return window.OwnerUI.toast(`❌ ${(r.data && r.data.message) || "Save failed"}`, "error");
      await loadKind("servers", true);
      window.OwnerAPI.fetchLiveStats();
      window.OwnerUI.toast(`🖥️ "${name}" Saved to MongoDB!`, "success");
    },

    async addRenderPresets() {
      const presets = [
        { id: "srv_owner_core", name: "Owner OS Backend", provider: "Render", url: "https://mock-bot-l091.onrender.com", healthUrl: "https://mock-bot-l091.onrender.com/health", region: "Singapore", plan: "Free Tier" },
        { id: "srv_hp11", name: "HP11 Auth & Profile Hub", provider: "Render", url: "https://rwaweb-hp11.onrender.com", healthUrl: "https://rwaweb-hp11.onrender.com/ping", region: "Singapore", plan: "Free Tier" },
        { id: "srv_test_vault", name: "CBT Test Series Server", provider: "Render", url: "https://pdfsownlaoder.onrender.com", healthUrl: "https://pdfsownlaoder.onrender.com/ping", region: "Singapore", plan: "Free Tier" }
      ];
      window.OwnerUI.toast("⚡ Adding Render servers to MongoDB...", "info");
      for (const p of presets) {
        await window.OwnerAPI.coreApi("/api/infra/servers", "POST", p);
      }
      await loadKind("servers", true);
      window.OwnerAPI.fetchLiveStats();
      window.OwnerUI.toast("🖥️ 3 Render Servers Added!", "success");
    },

    async addWorker() {
      const name = (document.getElementById("cfwName")?.value || "").trim();
      const url = (document.getElementById("cfwUrl")?.value || "").trim();
      const healthUrl = (document.getElementById("cfwHealth")?.value || "").trim();
      const kvNamespace = (document.getElementById("cfwKv")?.value || "VAULT_KV").trim();
      const cron = (document.getElementById("cfwCron")?.value || "None").trim();
      const dailyLimit = Number(document.getElementById("cfwLimit")?.value || 100000);
      if (!name) return window.OwnerUI.toast("Worker Name required hai!", "warning");

      const r = await window.OwnerAPI.coreApi("/api/infra/workers", "POST", { name, url, healthUrl, kvNamespace, cron, dailyLimit, encryption: "AES-256-CBC" });
      if (!r.ok) return window.OwnerUI.toast(`❌ ${(r.data && r.data.message) || "Save failed"}`, "error");
      await loadKind("workers", true);
      window.OwnerAPI.fetchLiveStats();
      window.OwnerUI.toast(`☁️ "${name}" Saved to MongoDB!`, "success");
    },

    async addCfPresets() {
      const presets = [
        { id: "cf_course_vault", name: "rwa-vault-api (Course KV)", url: "https://rwa-vault-api.uploder122.workers.dev", healthUrl: "https://rwa-vault-api.uploder122.workers.dev/health", kvNamespace: "VAULT_KV", cron: "On-Demand", dailyLimit: 100000, encryption: "AES-256-CBC" },
        { id: "cf_sky_edge", name: "rwa-sky-edge Proxy", url: "https://rwa.godarark224.workers.dev/edge", healthUrl: "https://rwa.godarark224.workers.dev/edge/api/v1/sky/health", kvNamespace: "None", cron: "None", dailyLimit: 100000, encryption: "AES-256-CBC" },
        { id: "cf_keepalive", name: "rwa-keepalive Cron", url: "https://rwa-vault-api.uploder122.workers.dev", healthUrl: "https://rwa-vault-api.uploder122.workers.dev/health", kvNamespace: "None", cron: "*/10 * * * *", dailyLimit: 100000, encryption: "TLS" }
      ];
      window.OwnerUI.toast("⚡ Adding Cloudflare Workers to MongoDB...", "info");
      for (const p of presets) {
        await window.OwnerAPI.coreApi("/api/infra/workers", "POST", p);
      }
      await loadKind("workers", true);
      window.OwnerAPI.fetchLiveStats();
      window.OwnerUI.toast("☁️ 3 Cloudflare Workers Added!", "success");
    },

    async pingItem(kind, id) {
      window.OwnerUI.toast("⚡ Live Pinging from Render Backend...", "info");
      const r = await window.OwnerAPI.coreApi(`/api/infra/${kind}/${encodeURIComponent(id)}/ping`, "POST", {});
      if (!r.ok) return window.OwnerUI.toast(`❌ ${(r.data && r.data.message) || "Ping failed"}`, "error");
      await loadKind(kind, true);
      const p = r.data.ping;
      window.OwnerUI.toast(p.ok ? `🟢 Online: HTTP ${p.status} (${p.ms}ms)` : `🔴 Offline (${p.error || p.status})`, p.ok ? "success" : "error");
    },

    deleteItem(kind, id, name) {
      window.OwnerUI.confirmAction({
        title: `Delete "${name}"?`,
        message: "Yeh record MongoDB se permanently delete ho jayega.",
        confirmLabel: "🗑 Yes, Delete",
        danger: true,
        onConfirm: async () => {
          const r = await window.OwnerAPI.coreApi(`/api/infra/${kind}/${encodeURIComponent(id)}`, "DELETE");
          if (!r.ok) return window.OwnerUI.toast("❌ Delete failed", "error");
          await loadKind(kind, true);
          window.OwnerAPI.fetchLiveStats();
          window.OwnerUI.toast(`🗑 "${name}" Deleted`, "info");
          window.SlideRouter.back();
        }
      });
    }
  };

  // ==================== SLIDE: SERVERS LIST ====================
  window.SlideRouter.register("servers_list", {
    title: "🖥️ Servers Manager",
    subtitle: "Module #1 • Render, VPS & Edge Servers (MongoDB Synced)",
    headerRight() {
      return `<button onclick="SrvCfMod.reload('servers')" class="btn-3d b-slate py-1.5 px-2.5 text-xs">🔄</button>`;
    },
    render() {
      if (needKeySrv) return window.OwnerModAuth.renderKeyCard("SrvCfMod.reload('servers')");
      return `
        <div class="card-3d space-y-3 border-sky-500/40 text-xs">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="font-black text-sm text-sky-300">➕ Add Server (Render / VPS / Cloud)</div>
            ${!servers.length ? `<button onclick="SrvCfMod.addRenderPresets()" class="btn-3d b-purple py-1.5 px-3 text-[11px]">⚡ Quick Add My Render Servers</button>` : ""}
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input id="svName" type="text" placeholder="Server Name *" class="inp-3d">
            <select id="svProv" class="inp-3d"><option>Render</option><option>VPS / Linux</option><option>Railway</option><option>Cloudflare</option><option>Other</option></select>
            <input id="svReg" type="text" value="Singapore" placeholder="Region" class="inp-3d">
            <input id="svUrl" type="text" placeholder="Base URL (https://...)" class="inp-3d font-mono">
            <input id="svHealth" type="text" placeholder="Health / Ping URL (https://.../health)" class="inp-3d font-mono">
            <input id="svPlan" type="text" value="Free Tier" placeholder="Plan / RAM" class="inp-3d">
          </div>
          <button onclick="SrvCfMod.addServer()" class="btn-3d b-green w-full py-2.5">💾 Save Server to MongoDB</button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          ${servers.length ? servers.map(s => `
            <div onclick="SlideRouter.open('server_detail', { id: '${esc(s.id)}' })" class="card-3d cursor-pointer space-y-2 border-blue-500/40 hover:border-sky-400 transition text-xs">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <div class="font-black text-sm text-white truncate">🖥️ ${esc(s.name)}</div>
                  <div class="text-[11px] text-sky-300 font-bold">${esc(s.provider || "Server")} • ${esc(s.region || "--")} • ${esc(s.plan || "")}</div>
                </div>
                <span class="px-2 py-0.5 rounded-full text-[9.5px] font-black ${s.status === "offline" ? "bg-rose-500/20 text-rose-300" : "bg-emerald-500/20 text-emerald-300"}">${esc(String(s.status || "online").toUpperCase())}</span>
              </div>
              ${s.url ? `<div class="text-[11px] font-mono text-slate-400 truncate">${esc(s.url)}</div>` : ""}
              <div class="flex justify-between items-center pt-1 border-t border-slate-800/80 text-[10.5px] font-bold">
                <span class="text-emerald-400">${s.lastPing ? `⚡ ${s.lastPing.ms}ms (HTTP ${s.lastPing.status})` : "Tap to Ping / Inspect"}</span>
                <span class="text-sky-300">Open →</span>
              </div>
            </div>`).join("") : `<div class="card-3d col-span-full text-center py-8 text-xs text-slate-400 font-bold">Abhi koi server saved nahi hai — upar se add karein ya Quick Add dabayein.</div>`}
        </div>`;
    },
    onMount() { if (!loadedSrv) loadKind("servers", true); }
  });

  // ==================== SLIDE: SERVER DETAIL ====================
  window.SlideRouter.register("server_detail", {
    title(p) {
      const s = servers.find(x => x.id === p.id);
      return s ? `🖥️ ${s.name}` : "Server Detail";
    },
    subtitle: "Full-Screen Server Inspector & Live Ping",
    render(p) {
      const s = servers.find(x => x.id === p.id);
      if (!s) return `<div class="card-3d text-center py-10 text-rose-400 font-bold">Server nahi mila.</div>`;
      return `
        <div class="card-3d space-y-3 border-sky-500/40 text-xs">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div class="text-base font-black text-white">${esc(s.name)}</div>
              <div class="text-sky-300 font-bold">${esc(s.provider)} • ${esc(s.region)} • ${esc(s.plan)}</div>
            </div>
            <span class="px-3 py-1 rounded-full text-xs font-black ${s.status === "offline" ? "bg-rose-600 text-white" : "bg-emerald-500/20 text-emerald-300"}">${esc(String(s.status || "online").toUpperCase())}</span>
          </div>
          <div class="row-3d space-y-1.5 font-mono text-[11px]">
            <div><span class="text-slate-400">Base URL:</span> <span class="text-sky-300 break-all">${esc(s.url || "--")}</span></div>
            <div><span class="text-slate-400">Health URL:</span> <span class="text-emerald-300 break-all">${esc(s.healthUrl || "--")}</span></div>
            ${s.lastPing ? `<div><span class="text-slate-400">Last Ping:</span> <b class="${s.lastPing.ok ? "text-emerald-400" : "text-rose-400"}">HTTP ${s.lastPing.status} • ${s.lastPing.ms}ms • ${esc(s.lastPing.at)}</b></div>` : ""}
          </div>
          <div class="flex flex-wrap gap-2">
            <button onclick="SrvCfMod.pingItem('servers','${esc(s.id)}')" class="btn-3d b-green flex-1 py-2.5 text-xs">⚡ Live Health Ping</button>
            ${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener" class="btn-3d b-blue no-underline py-2.5 px-4 text-xs">🌐 Open URL</a>` : ""}
            <button onclick="SrvCfMod.deleteItem('servers','${esc(s.id)}','${esc(s.name)}')" class="btn-3d b-rose py-2.5 px-4 text-xs">🗑 Delete</button>
          </div>
        </div>`;
    }
  });

  // ==================== SLIDE: CLOUDFLARE WORKERS LIST ====================
  window.SlideRouter.register("cf_workers_list", {
    title: "☁️ Cloudflare Workers",
    subtitle: "Module #2 • Edge Proxies, KV Namespaces & Keep-Alive Crons",
    headerRight() {
      return `<button onclick="SrvCfMod.reload('workers')" class="btn-3d b-slate py-1.5 px-2.5 text-xs">🔄</button>`;
    },
    render() {
      if (needKeyCf) return window.OwnerModAuth.renderKeyCard("SrvCfMod.reload('workers')");
      return `
        <div class="card-3d space-y-3 border-amber-500/40 text-xs">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="font-black text-sm text-amber-300">➕ Add Cloudflare Worker</div>
            ${!workers.length ? `<button onclick="SrvCfMod.addCfPresets()" class="btn-3d b-amber py-1.5 px-3 text-[11px]">⚡ Quick Add My CF Workers</button>` : ""}
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input id="cfwName" type="text" placeholder="Worker Name *" class="inp-3d">
            <input id="cfwUrl" type="text" placeholder="Worker URL (https://*.workers.dev)" class="inp-3d font-mono">
            <input id="cfwHealth" type="text" placeholder="Health URL (https://.../health)" class="inp-3d font-mono">
            <input id="cfwKv" type="text" value="VAULT_KV" placeholder="KV Namespace" class="inp-3d">
            <input id="cfwCron" type="text" value="*/10 * * * *" placeholder="Cron Schedule" class="inp-3d font-mono">
            <input id="cfwLimit" type="number" value="100000" placeholder="Daily Req Limit" class="inp-3d">
          </div>
          <button onclick="SrvCfMod.addWorker()" class="btn-3d b-green w-full py-2.5">💾 Save Worker to MongoDB</button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          ${workers.length ? workers.map(w => `
            <div onclick="SlideRouter.open('cf_worker_detail', { id: '${esc(w.id)}' })" class="card-3d cursor-pointer space-y-2 border-amber-500/40 hover:border-amber-300 transition text-xs">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <div class="font-black text-sm text-amber-300 truncate">☁️ ${esc(w.name)}</div>
                  <div class="text-[11px] font-mono text-sky-400 truncate">${esc(w.url || "--")}</div>
                </div>
                <span class="px-2 py-0.5 rounded-full text-[9.5px] font-black ${w.status === "offline" ? "bg-rose-500/20 text-rose-300" : "bg-emerald-500/20 text-emerald-300"}">${esc(String(w.status || "online").toUpperCase())}</span>
              </div>
              <div class="text-[10.5px] text-slate-400 font-bold">KV: <b class="text-white">${esc(w.kvNamespace || "None")}</b> • Cron: <b class="text-sky-300">${esc(w.cron || "None")}</b> • Limit: ${Number(w.dailyLimit || 100000).toLocaleString("en-IN")}/d</div>
              <div class="flex justify-between items-center pt-1 border-t border-slate-800/80 text-[10.5px] font-bold">
                <span class="text-emerald-400">${w.lastPing ? `⚡ ${w.lastPing.ms}ms` : "Tap to Test"}</span>
                <span class="text-amber-300">Inspect →</span>
              </div>
            </div>`).join("") : `<div class="card-3d col-span-full text-center py-8 text-xs text-slate-400 font-bold">Abhi koi Cloudflare Worker saved nahi hai.</div>`}
        </div>`;
    },
    onMount() { if (!loadedCf) loadKind("workers", true); }
  });

  // ==================== SLIDE: CLOUDFLARE WORKER DETAIL ====================
  window.SlideRouter.register("cf_worker_detail", {
    title(p) {
      const w = workers.find(x => x.id === p.id);
      return w ? `☁️ ${w.name}` : "Worker Detail";
    },
    subtitle: "Full-Screen Cloudflare Worker Control",
    render(p) {
      const w = workers.find(x => x.id === p.id);
      if (!w) return `<div class="card-3d text-center py-10 text-rose-400 font-bold">Worker nahi mila.</div>`;
      return `
        <div class="card-3d space-y-3 border-amber-500/40 text-xs">
          <div class="font-black text-base text-amber-300">${esc(w.name)}</div>
          <div class="row-3d space-y-1.5 font-mono text-[11px]">
            <div><span class="text-slate-400">Edge URL:</span> <span class="text-sky-300 break-all">${esc(w.url || "--")}</span></div>
            <div><span class="text-slate-400">Health URL:</span> <span class="text-emerald-300 break-all">${esc(w.healthUrl || "--")}</span></div>
            <div><span class="text-slate-400">KV Binding:</span> <b class="text-white">${esc(w.kvNamespace || "None")}</b> • <span class="text-slate-400">Cron:</span> <b class="text-amber-300">${esc(w.cron || "None")}</b></div>
            ${w.lastPing ? `<div><span class="text-slate-400">Last Ping:</span> <b class="${w.lastPing.ok ? "text-emerald-400" : "text-rose-400"}">HTTP ${w.lastPing.status} • ${w.lastPing.ms}ms • ${esc(w.lastPing.at)}</b></div>` : ""}
          </div>
          <div class="flex flex-wrap gap-2">
            <button onclick="SrvCfMod.pingItem('workers','${esc(w.id)}')" class="btn-3d b-green flex-1 py-2.5">⚡ Live Edge Ping</button>
            <button onclick="SrvCfMod.deleteItem('workers','${esc(w.id)}','${esc(w.name)}')" class="btn-3d b-rose py-2.5 px-4">🗑 Delete</button>
          </div>
        </div>`;
    }
  });

  // AUTO-SPAWN FOLDERS ON 4D DASHBOARD
  window.OwnerOS.registerFolder({
    id: "infra_servers",
    name: "Servers",
    subtitle: "Render, VPS & Health",
    icon: "🖥️",
    color: "cyan",
    order: 2,
    badge: () => (sumCounts.servers !== null ? `${sumCounts.servers} Live` : null),
    open: () => window.SlideRouter.open("servers_list")
  });

  window.OwnerOS.registerFolder({
    id: "infra_cf_workers",
    name: "Cloudflare Workers",
    subtitle: "KV, Edge & Crons",
    icon: "☁️",
    color: "amber",
    order: 3,
    badge: () => (sumCounts.workers !== null ? `${sumCounts.workers} Edge` : null),
    open: () => window.SlideRouter.open("cf_workers_list")
  });

  fetchSummary();
})();
