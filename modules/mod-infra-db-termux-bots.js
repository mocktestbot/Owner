// =========================================================================
// MODULES #3, #4, #5 & #8: MONGODBS, TERMUX, BOTS & DATABASE MANAGEMENT
// Auto-Spawns 4 Dedicated 3D/4D Folders on Dashboard
// =========================================================================
(function registerDbTermuxBotsModule() {
  const esc = window.OwnerUI.esc;

  let mongodbs = [];
  let termuxList = [];
  let botsList = [];
  let dbStats = null;
  let activeColName = "";
  let activeColDocs = [];
  let needKey = false;
  let loadedFlags = { mongodbs: false, termux: false, bots: false, db: false };
  let sumCounts = { mongodbs: null, termux: null, bots: null, db_collections: null };

  async function fetchSummary() {
    const base = window.OwnerAPI.getNodes().ownerCore;
    if (!base) return;
    try {
      const r = await fetch(`${base}/api/infra/summary?_t=${Date.now()}`, { cache: "no-store" });
      if (r.ok) {
        const d = await r.json();
        if (d && d.ok && d.counts) {
          sumCounts = { ...sumCounts, ...d.counts };
          window.DesktopHome?.renderFoldersGrid?.();
        }
      }
    } catch {}
  }

  async function loadInfra(kind) {
    if (!window.OwnerAPI.getOwnerKey()) {
      needKey = true;
      loadedFlags[kind] = true;
      window.SlideRouter.refresh();
      return;
    }
    const r = await window.OwnerAPI.coreApi(`/api/infra/${kind}`, "GET");
    loadedFlags[kind] = true;
    if (!r.ok) {
      if (r.status === 401) needKey = true;
      window.SlideRouter.refresh();
      return;
    }
    needKey = false;
    const arr = r.data.items || [];
    if (kind === "mongodbs") { mongodbs = arr; sumCounts.mongodbs = arr.length; }
    if (kind === "termux") { termuxList = arr; sumCounts.termux = arr.length; }
    if (kind === "bots") { botsList = arr; sumCounts.bots = arr.length; }
    if (r.data.mongo) dbStats = r.data.mongo;
    window.DesktopHome?.renderFoldersGrid?.();
    window.SlideRouter.refresh();
  }

  async function loadDbOverview() {
    if (!window.OwnerAPI.getOwnerKey()) {
      needKey = true;
      loadedFlags.db = true;
      window.SlideRouter.refresh();
      return;
    }
    const r = await window.OwnerAPI.coreApi("/api/db/overview", "GET");
    loadedFlags.db = true;
    if (!r.ok) {
      if (r.status === 401) needKey = true;
      window.SlideRouter.refresh();
      return;
    }
    needKey = false;
    dbStats = r.data.mongo;
    sumCounts.db_collections = dbStats ? dbStats.collections_count : 0;
    window.DesktopHome?.renderFoldersGrid?.();
    window.SlideRouter.refresh();
  }

  window.DbTermuxBotMod = {
    async reload(kind) {
      if (kind === "db") await loadDbOverview();
      else await loadInfra(kind);
      window.OwnerAPI.fetchLiveStats();
    },

    async addMongoCluster() {
      const name = (document.getElementById("mdbName")?.value || "").trim();
      const cluster = (document.getElementById("mdbCluster")?.value || "Cluster0").trim();
      const dbName = (document.getElementById("mdbDb")?.value || "raj_owner_os").trim();
      const limitMb = Number(document.getElementById("mdbLim")?.value || 512);
      const usedMb = Number(document.getElementById("mdbUsed")?.value || 0);
      const purpose = (document.getElementById("mdbPurp")?.value || "Primary OS / Courses").trim();
      if (!name) return window.OwnerUI.toast("Cluster Name required hai!", "warning");

      const r = await window.OwnerAPI.coreApi("/api/infra/mongodbs", "POST", { name, cluster, dbName, limitMb, usedMb, purpose });
      if (!r.ok) return window.OwnerUI.toast(`❌ ${(r.data && r.data.message) || "Failed"}`, "error");
      await loadInfra("mongodbs");
      window.OwnerUI.toast(`🍃 "${name}" Saved!`, "success");
    },

    async addTermuxDevice() {
      const name = (document.getElementById("tmxName")?.value || "").trim();
      const deviceId = (document.getElementById("tmxDevId")?.value || "").trim();
      const job = (document.getElementById("tmxJob")?.value || "Course Vault Sync").trim();
      const battery = Number(document.getElementById("tmxBat")?.value || 85);
      const storageFreeGb = Number(document.getElementById("tmxFree")?.value || 32);
      if (!name) return window.OwnerUI.toast("Device Name required hai!", "warning");

      const r = await window.OwnerAPI.coreApi("/api/infra/termux", "POST", { name, deviceId, job, battery, storageFreeGb, status: "online" });
      if (!r.ok) return window.OwnerUI.toast("❌ Failed", "error");
      await loadInfra("termux");
      window.OwnerUI.toast(`📱 "${name}" Added!`, "success");
    },

    async toggleTermuxStatus(id) {
      const t = termuxList.find(x => x.id === id);
      if (!t) return;
      const nextSt = t.status === "paused" ? "online" : "paused";
      const r = await window.OwnerAPI.coreApi(`/api/infra/termux/${encodeURIComponent(id)}`, "PATCH", { status: nextSt });
      if (r.ok) {
        await loadInfra("termux");
        window.OwnerUI.toast(`📱 ${t.name}: ${nextSt.toUpperCase()}`, "info");
      }
    },

    async addBot() {
      const name = (document.getElementById("btName")?.value || "").trim();
      const username = (document.getElementById("btUser")?.value || "").trim();
      const engine = document.getElementById("btEng")?.value || "Pyrogram";
      const host = (document.getElementById("btHost")?.value || "Render / Termux").trim();
      const healthUrl = (document.getElementById("btHealth")?.value || "").trim();
      if (!name) return window.OwnerUI.toast("Bot Name required hai!", "warning");

      const r = await window.OwnerAPI.coreApi("/api/infra/bots", "POST", { name, username, engine, host, healthUrl, status: "online" });
      if (!r.ok) return window.OwnerUI.toast(`❌ ${(r.data && r.data.message) || "Failed"}`, "error");
      await loadInfra("bots");
      window.OwnerUI.toast(`🤖 "${name}" Saved!`, "success");
    },

    async toggleBotStatus(id) {
      const b = botsList.find(x => x.id === id);
      if (!b) return;
      const nextSt = b.status === "paused" ? "online" : "paused";
      const r = await window.OwnerAPI.coreApi(`/api/infra/bots/${encodeURIComponent(id)}`, "PATCH", { status: nextSt });
      if (r.ok) {
        await loadInfra("bots");
        window.OwnerUI.toast(`🤖 ${b.name}: ${nextSt.toUpperCase()}`, "info");
      }
    },

    deleteInfra(kind, id, name) {
      window.OwnerUI.confirmAction({
        title: `Delete "${name}"?`,
        message: "MongoDB se yeh record delete ho jayega.",
        confirmLabel: "🗑 Delete",
        danger: true,
        onConfirm: async () => {
          const r = await window.OwnerAPI.coreApi(`/api/infra/${kind}/${encodeURIComponent(id)}`, "DELETE");
          if (r.ok) {
            await loadInfra(kind);
            window.OwnerAPI.fetchLiveStats();
            window.OwnerUI.toast("🗑 Deleted", "info");
          }
        }
      });
    },

    async openCollection(colName) {
      activeColName = colName;
      activeColDocs = [];
      window.SlideRouter.open("db_collection_detail", { colName });
      const r = await window.OwnerAPI.coreApi(`/api/db/collection/${encodeURIComponent(colName)}?limit=40`, "GET");
      if (!r.ok) {
        window.OwnerUI.toast(`⚠️ ${(r.data && r.data.message) || "Access denied"}`, "warning");
        return;
      }
      activeColDocs = r.data.docs || [];
      window.SlideRouter.refresh();
    },

    deleteCollectionDoc(colName, docId) {
      window.OwnerUI.confirmAction({
        title: `Delete Doc "${docId}"?`,
        message: `Collection "${colName}" se yeh document permanently delete hoga.`,
        confirmLabel: "🗑 Delete Doc",
        danger: true,
        onConfirm: async () => {
          const r = await window.OwnerAPI.coreApi(`/api/db/collection/${encodeURIComponent(colName)}/${encodeURIComponent(docId)}`, "DELETE");
          if (!r.ok) return window.OwnerUI.toast(`❌ ${(r.data && r.data.message) || "Delete blocked"}`, "error");
          activeColDocs = activeColDocs.filter(d => String(d.id) !== String(docId));
          window.OwnerAPI.fetchLiveStats();
          window.OwnerUI.toast("🗑 Document Deleted from MongoDB", "info");
          window.SlideRouter.refresh();
        }
      });
    },

    exportCollectionJson() {
      const blob = new Blob([JSON.stringify({ collection: activeColName, docs: activeColDocs }, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${activeColName}_export.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      window.OwnerUI.toast("📥 Collection JSON Exported!", "success");
    }
  };

  // ==================== SLIDE: MONGODBS SHARDS ====================
  window.SlideRouter.register("mongodbs_list", {
    title: "🍃 MongoDBs & Shards",
    subtitle: "Module #3 • Live Primary Atlas + Multi-Shard Storage Registry",
    headerRight() { return `<button onclick="DbTermuxBotMod.reload('mongodbs')" class="btn-3d b-slate py-1.5 px-2.5 text-xs">🔄</button>`; },
    render() {
      if (needKey) return window.OwnerModAuth.renderKeyCard("DbTermuxBotMod.reload('mongodbs')");
      const liveM = dbStats || window.OwnerAPI.getStatus().mongo;
      return `
        ${liveM ? `
          <div class="card-3d space-y-2.5 border-emerald-500/50 text-xs">
            <div class="flex items-center justify-between gap-2">
              <div>
                <div class="font-black text-sm text-emerald-300">🍃 Primary Live Cluster (${esc(liveM.db_name)})</div>
                <div class="text-[11px] text-slate-400 font-bold">Ping: ${liveM.ping_ms || 0}ms • Collections: ${liveM.collections_count} • Docs: ${liveM.total_docs}</div>
              </div>
              <span class="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-black text-[10px]">${liveM.used_mb} / ${liveM.limit_mb} MB</span>
            </div>
            <div class="w-full h-2.5 bg-[#060d1f] rounded-full overflow-hidden border border-slate-700">
              <div class="h-full bg-gradient-to-r from-emerald-400 to-cyan-400" style="width:${Math.max(Number(liveM.used_pct || 0), 2)}%"></div>
            </div>
            <button onclick="SlideRouter.open('db_manager_hub')" class="btn-3d b-cyan py-1.5 px-3 text-[11px]">🗄️ Browse All Collections →</button>
          </div>` : ""}

        <div class="card-3d space-y-2.5 border-sky-500/40 text-xs">
          <div class="font-black text-sm text-sky-300">➕ Register Additional MongoDB Shard / Cluster</div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input id="mdbName" type="text" placeholder="Cluster Label *" class="inp-3d">
            <input id="mdbCluster" type="text" placeholder="Cluster Host e.g. cluster0.abc" class="inp-3d font-mono">
            <input id="mdbDb" type="text" placeholder="DB Name" class="inp-3d">
            <input id="mdbUsed" type="number" value="0" placeholder="Used MB" class="inp-3d">
            <input id="mdbLim" type="number" value="512" placeholder="Limit MB" class="inp-3d">
            <input id="mdbPurp" type="text" placeholder="Purpose (Courses / HP11 / Tests)" class="inp-3d">
          </div>
          <button onclick="DbTermuxBotMod.addMongoCluster()" class="btn-3d b-green w-full py-2.5">💾 Save Shard in MongoDB</button>
        </div>

        <div class="space-y-2.5">
          ${mongodbs.map(m => {
            const pct = Math.min(100, Math.round((Number(m.usedMb || 0) / Math.max(1, Number(m.limitMb || 512))) * 100));
            return `
              <div class="card-3d space-y-2 border-emerald-500/30 text-xs">
                <div class="flex items-center justify-between gap-2">
                  <div>
                    <div class="font-black text-sm text-white">🍃 ${esc(m.name)}</div>
                    <div class="text-[11px] text-slate-400 font-bold">${esc(m.cluster)} • DB: <b>${esc(m.dbName)}</b> • ${esc(m.purpose)}</div>
                  </div>
                  <button onclick="DbTermuxBotMod.deleteInfra('mongodbs','${esc(m.id)}','${esc(m.name)}')" class="btn-3d b-rose py-1 px-2.5 text-[10px]">🗑</button>
                </div>
                <div class="flex justify-between text-[11px] font-bold"><span>Storage Quota</span><span class="${pct >= 80 ? "text-rose-400" : "text-emerald-400"}">${m.usedMb} / ${m.limitMb} MB (${pct}%)</span></div>
                <div class="w-full h-2 bg-[#060d1f] rounded-full overflow-hidden"><div class="h-full bg-gradient-to-r from-emerald-400 to-teal-400" style="width:${Math.max(pct, 2)}%"></div></div>
              </div>`;
          }).join("")}
        </div>`;
    },
    onMount() { if (!loadedFlags.mongodbs) loadInfra("mongodbs"); }
  });

  // ==================== SLIDE: TERMUX WORKERS ====================
  window.SlideRouter.register("termux_list", {
    title: "📱 Termux Workers Fleet",
    subtitle: "Module #4 • Android Edge Devices, Battery & Active Jobs",
    headerRight() { return `<button onclick="DbTermuxBotMod.reload('termux')" class="btn-3d b-slate py-1.5 px-2.5 text-xs">🔄</button>`; },
    render() {
      if (needKey) return window.OwnerModAuth.renderKeyCard("DbTermuxBotMod.reload('termux')");
      return `
        <div class="card-3d space-y-2.5 border-purple-500/40 text-xs">
          <div class="font-black text-sm text-purple-300">➕ Add Termux Android Worker</div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input id="tmxName" type="text" placeholder="Device Name (e.g. Redmi Primary) *" class="inp-3d">
            <input id="tmxDevId" type="text" placeholder="Device ID (e.g. dev_01)" class="inp-3d font-mono">
            <input id="tmxJob" type="text" value="Course Tree & KV Sync" placeholder="Primary Job" class="inp-3d">
            <input id="tmxBat" type="number" value="85" placeholder="Battery %" class="inp-3d">
            <input id="tmxFree" type="number" value="32" placeholder="Free Storage GB" class="inp-3d">
            <button onclick="DbTermuxBotMod.addTermuxDevice()" class="btn-3d b-purple py-2">💾 Save Device</button>
          </div>
        </div>
        <div class="space-y-2.5">
          ${termuxList.length ? termuxList.map(t => `
            <div class="card-3d flex flex-wrap items-center justify-between gap-3 border-purple-500/40 text-xs">
              <div>
                <div class="font-black text-sm text-white">📱 ${esc(t.name)} <span class="text-[10px] font-mono text-purple-300">${esc(t.deviceId || "")}</span></div>
                <div class="text-[11px] text-slate-300 font-bold mt-0.5">Job: ${esc(t.job)} • 🔋 ${t.battery || 0}% • 💾 ${t.storageFreeGb || 0} GB Free</div>
              </div>
              <div class="flex items-center gap-2">
                <button onclick="DbTermuxBotMod.toggleTermuxStatus('${esc(t.id)}')" class="btn-3d ${t.status === "paused" ? "b-green" : "b-amber"} py-1.5 px-3 text-[11px]">${t.status === "paused" ? "▶ Resume" : "⏸ Pause"}</button>
                <button onclick="DbTermuxBotMod.deleteInfra('termux','${esc(t.id)}','${esc(t.name)}')" class="btn-3d b-rose py-1.5 px-2.5 text-[11px]">🗑</button>
              </div>
            </div>`).join("") : `<div class="card-3d text-center py-8 text-xs text-slate-400 font-bold">Abhi koi Termux device saved nahi hai.</div>`}
        </div>`;
    },
    onMount() { if (!loadedFlags.termux) loadInfra("termux"); }
  });

  // ==================== SLIDE: TELEGRAM BOTS ====================
  window.SlideRouter.register("bots_list", {
    title: "🤖 Telegram Bots Fleet",
    subtitle: "Module #5 • Pyrogram, aiogram & Archiver Bots",
    headerRight() { return `<button onclick="DbTermuxBotMod.reload('bots')" class="btn-3d b-slate py-1.5 px-2.5 text-xs">🔄</button>`; },
    render() {
      if (needKey) return window.OwnerModAuth.renderKeyCard("DbTermuxBotMod.reload('bots')");
      return `
        <div class="card-3d space-y-2.5 border-cyan-500/40 text-xs">
          <div class="font-black text-sm text-cyan-300">➕ Register Telegram Bot</div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input id="btName" type="text" placeholder="Bot Name *" class="inp-3d">
            <input id="btUser" type="text" placeholder="@BotUsername" class="inp-3d font-mono">
            <select id="btEng" class="inp-3d"><option>Pyrogram</option><option>Pyrofork</option><option>aiogram</option><option>pyTelegramBotAPI</option></select>
            <input id="btHost" type="text" value="Render / Termux" placeholder="Host Node" class="inp-3d">
            <input id="btHealth" type="text" placeholder="Optional Webhook/Health HTTPS URL" class="inp-3d font-mono">
            <button onclick="DbTermuxBotMod.addBot()" class="btn-3d b-cyan py-2">💾 Save Bot</button>
          </div>
        </div>
        <div class="space-y-2.5">
          ${botsList.length ? botsList.map(b => `
            <div class="card-3d flex flex-wrap items-center justify-between gap-3 border-cyan-500/40 text-xs">
              <div>
                <div class="font-black text-sm text-white">🤖 ${esc(b.name)} <span class="text-cyan-300 font-mono text-[11px]">${esc(b.username || "")}</span></div>
                <div class="text-[11px] text-slate-400 font-bold">${esc(b.engine)} • Host: ${esc(b.host)} • Status: <b class="${b.status === "paused" ? "text-amber-300" : "text-emerald-400"}">${esc(String(b.status || "online").toUpperCase())}</b></div>
              </div>
              <div class="flex items-center gap-2">
                <button onclick="DbTermuxBotMod.toggleBotStatus('${esc(b.id)}')" class="btn-3d ${b.status === "paused" ? "b-green" : "b-amber"} py-1.5 px-3 text-[11px]">${b.status === "paused" ? "▶ Start" : "⏸ Pause"}</button>
                <button onclick="DbTermuxBotMod.deleteInfra('bots','${esc(b.id)}','${esc(b.name)}')" class="btn-3d b-rose py-1.5 px-2.5 text-[11px]">🗑</button>
              </div>
            </div>`).join("") : `<div class="card-3d text-center py-8 text-xs text-slate-400 font-bold">Abhi koi Telegram bot registered nahi hai.</div>`}
        </div>`;
    },
    onMount() { if (!loadedFlags.bots) loadInfra("bots"); }
  });

  // ==================== SLIDE: DATABASE MANAGEMENT (LIVE EXPLORER) ====================
  window.SlideRouter.register("db_manager_hub", {
    title: "🗄️ Database Management",
    subtitle: "Module #8 • Live MongoDB Collection Explorer & Storage Breakdown",
    headerRight() { return `<button onclick="DbTermuxBotMod.reload('db')" class="btn-3d b-green py-1.5 px-3 text-xs">🔄 Refresh</button>`; },
    render() {
      if (needKey) return window.OwnerModAuth.renderKeyCard("DbTermuxBotMod.reload('db')");
      const m = dbStats || window.OwnerAPI.getStatus().mongo;
      if (!m) return `<div class="card-3d text-center py-10 text-xs text-slate-400 font-bold">MongoDB stats load ho rahe hain...</div>`;

      return `
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-xs">
          <div class="card-3d py-3 border-emerald-500/40"><div class="text-[10px] text-slate-400 font-black">USED / LIMIT</div><div class="text-base font-black text-emerald-400 mt-0.5">${m.used_mb} / ${m.limit_mb} MB</div></div>
          <div class="card-3d py-3 border-sky-500/40"><div class="text-[10px] text-slate-400 font-black">DATA / INDEX</div><div class="text-base font-black text-sky-400 mt-0.5">${m.data_mb} / ${m.index_mb} MB</div></div>
          <div class="card-3d py-3 border-indigo-500/40"><div class="text-[10px] text-slate-400 font-black">COLLECTIONS</div><div class="text-base font-black text-indigo-300 mt-0.5">${m.collections_count}</div></div>
          <div class="card-3d py-3 border-purple-500/40"><div class="text-[10px] text-slate-400 font-black">TOTAL DOCS</div><div class="text-base font-black text-purple-300 mt-0.5">${m.total_docs}</div></div>
        </div>

        <div class="card-3d space-y-2.5 border-indigo-500/40 text-xs">
          <div class="font-black text-sm text-indigo-300">📁 Live Collections in "${esc(m.db_name)}" (Click Any Collection to Inspect Docs)</div>
          <div class="space-y-2">
            ${(m.collections || []).map(c => `
              <div onclick="DbTermuxBotMod.openCollection('${esc(c.name)}')" class="row-3d cursor-pointer flex items-center justify-between gap-2 hover:border-sky-400 transition">
                <div class="font-mono font-black text-sky-300">🗄️ ${esc(c.name)} ${c.name === "os_vault" ? '<span class="text-[10px] text-amber-300 ml-1">(Protected Vault)</span>' : ""}</div>
                <span class="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-200 font-black">${c.count} docs →</span>
              </div>`).join("")}
          </div>
        </div>`;
    },
    onMount() { if (!loadedFlags.db) loadDbOverview(); }
  });

  // ==================== SLIDE: COLLECTION DOCUMENT INSPECTOR ====================
  window.SlideRouter.register("db_collection_detail", {
    title(p) { return `🗄️ ${p.colName || activeColName}`; },
    subtitle: "Live MongoDB Document Viewer",
    headerRight() { return `<button onclick="DbTermuxBotMod.exportCollectionJson()" class="btn-3d b-cyan py-1.5 px-3 text-xs">📥 JSON</button>`; },
    render() {
      if (!activeColDocs.length) {
        return `<div class="card-3d text-center py-10 text-xs text-slate-400 font-bold">Is collection mein koi readable document nahi hai (ya load ho raha hai).</div>`;
      }
      return `
        <div class="space-y-2.5">
          ${activeColDocs.map(d => `
            <div class="card-3d space-y-2 border-slate-700 text-xs">
              <div class="flex items-center justify-between gap-2">
                <b class="font-mono text-sky-300">${esc(d.id || d._key || d.event_id || "doc")}</b>
                ${d.id && !["os_audit", "os_state", "os_vault"].includes(activeColName)
                  ? `<button onclick="DbTermuxBotMod.deleteCollectionDoc('${esc(activeColName)}','${esc(d.id)}')" class="btn-3d b-rose py-1 px-2.5 text-[10px]">🗑 Delete</button>` : ""}
              </div>
              <pre class="p-2.5 rounded-xl bg-[#050a16] text-[10.5px] text-slate-300 overflow-x-auto max-h-48 m-0">${esc(JSON.stringify(d, null, 2))}</pre>
            </div>`).join("")}
        </div>`;
    }
  });

  // AUTO-SPAWN ALL 4 FOLDERS ON 4D DASHBOARD
  window.OwnerOS.registerFolder({
    id: "infra_mongodbs", name: "MongoDBs", subtitle: "Atlas Shards & Quotas", icon: "🍃", color: "green", order: 4,
    badge: () => (sumCounts.mongodbs !== null ? `${sumCounts.mongodbs + 1} DB` : null),
    open: () => window.SlideRouter.open("mongodbs_list")
  });
  window.OwnerOS.registerFolder({
    id: "infra_termux", name: "Termux Fleet", subtitle: "Android Edge Workers", icon: "📱", color: "purple", order: 5,
    badge: () => (sumCounts.termux !== null ? `${sumCounts.termux} Dev` : null),
    open: () => window.SlideRouter.open("termux_list")
  });
  window.OwnerOS.registerFolder({
    id: "infra_bots", name: "Telegram Bots", subtitle: "Pyrogram & Alerts", icon: "🤖", color: "blue", order: 6,
    badge: () => (sumCounts.bots !== null ? `${sumCounts.bots} Bots` : null),
    open: () => window.SlideRouter.open("bots_list")
  });
  window.OwnerOS.registerFolder({
    id: "db_management", name: "Database Manager", subtitle: "Collections & Docs", icon: "🗄️", color: "teal", order: 9,
    badge: () => (sumCounts.db_collections !== null ? `${sumCounts.db_collections} Cols` : null),
    open: () => window.SlideRouter.open("db_manager_hub")
  });

  fetchSummary();
})();
