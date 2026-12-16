// =========================================================================
// SYSTEM MODULE MANAGER + LIVE BACKEND CONNECT, VAULT & AUDIT SLIDES
// Connected to Render Phase 1 API (/health, /bootstrap, /folders, /vault, /audit)
// =========================================================================
(function registerSystemSlides() {
  const esc = window.OwnerUI.esc;
  let mgrTab = "installed"; // installed | create | devguide
  let nodeTab = "connect";  // connect | vault | audit
  let lastPingResults = null;
  let cachedVaultRefs = [];
  let cachedAuditEvents = [];

  window.SysMgr = {
    setTab(t) { mgrTab = t; window.SlideRouter.refresh(); },

    async setNodeTab(t) {
      nodeTab = t;
      window.SlideRouter.refresh();
      if (t === "vault" && window.OwnerOS.isCloudReady()) {
        const r = await window.OwnerAPI.coreApi("/api/os/vault", "GET");
        if (r.ok && r.data && Array.isArray(r.data.refs)) {
          cachedVaultRefs = r.data.refs;
          window.SlideRouter.refresh();
        }
      } else if (t === "audit" && window.OwnerOS.isCloudReady()) {
        const r = await window.OwnerAPI.coreApi("/api/os/audit?limit=40", "GET");
        if (r.ok && r.data && Array.isArray(r.data.events)) {
          cachedAuditEvents = r.data.events;
          window.SlideRouter.refresh();
        }
      }
    },

    toggleKeyVisibility(inputId, btnId) {
      const inp = document.getElementById(inputId);
      const btn = document.getElementById(btnId);
      if (!inp) return;
      if (inp.type === "password") { inp.type = "text"; if (btn) btn.textContent = "🙈"; }
      else { inp.type = "password"; if (btn) btn.textContent = "👁️"; }
    },

    async createFolderNow() {
      const name = (document.getElementById("mfName")?.value || "").trim();
      const subtitle = (document.getElementById("mfSub")?.value || "").trim() || "Module Folder";
      const icon = (document.getElementById("mfIcon")?.value || "📁").trim();
      const color = document.getElementById("mfColor")?.value || "blue";
      const targetUrl = (document.getElementById("mfUrl")?.value || "").trim();
      const notes = (document.getElementById("mfNotes")?.value || "").trim();
      if (!name) return window.OwnerUI.toast("Module / Folder Name daalein!", "warning");

      await window.OwnerOS.addCustomFolder({ name, subtitle, icon, color, targetUrl, notes });
      window.OwnerUI.toast(`✅ "${name}" Folder Added & Synced!`, "success");
      mgrTab = "installed";
      window.SlideRouter.goHome();
    },

    deleteFolder(id, name) {
      window.OwnerUI.confirmAction({
        title: `Remove "${name}" Folder?`,
        message: "Yeh custom folder Dashboard aur MongoDB dono se hata diya jayega.",
        confirmLabel: "🗑 Yes, Remove",
        danger: true,
        onConfirm: async () => {
          await window.OwnerOS.removeCustomFolder(id);
          window.OwnerUI.toast(`🗑 "${name}" Removed`, "info");
          window.SlideRouter.refresh();
        }
      });
    },

    // PRIMARY ACTION: Connect Dashboard to Render Backend + Verify MongoDB + Bootstrap Sync!
    async connectPrimaryBackend() {
      const rawUrl = (document.getElementById("ndCore")?.value || "").trim();
      const ownerKey = (document.getElementById("ndOwnerKey")?.value || "").trim();
      const cleanUrl = window.OwnerAPI.cleanBaseUrl(rawUrl);

      if (!cleanUrl || !cleanUrl.startsWith("https://")) {
        return window.OwnerUI.toast("Valid HTTPS Render URL daalein (e.g. https://raj-owner-os-backend.onrender.com)", "warning");
      }
      if (!ownerKey) {
        return window.OwnerUI.toast("Render mein set kiya hua OWNER_MASTER_KEY daalein!", "warning");
      }

      window.OwnerUI.toast("⚡ Step 1/2: Checking Render /health & MongoDB...", "info");
      const h = await window.OwnerAPI.checkCoreHealth(cleanUrl);
      if (!h.ok) {
        return window.OwnerUI.toast(`❌ Backend Health Fail: ${(h.data && h.data.message) || "HTTP " + h.status}`, "error");
      }

      // Save credentials & test authenticated encrypted /api/os/bootstrap
      window.OwnerAPI.saveNodes({ ownerCore: cleanUrl });
      window.OwnerAPI.setOwnerKey(ownerKey);

      window.OwnerUI.toast(`🟢 Render Awake (${h.data.storage}, ${h.ms}ms)! Step 2/2: Syncing...`, "info");
      const boot = await window.OwnerOS.syncFromBackend(false);
      if (!boot.ok) {
        if (boot.status === 401) {
          window.OwnerUI.toast("❌ OWNER_MASTER_KEY galat hai (401 Unauthorized)!", "error");
        }
      }
      window.SlideRouter.refresh();
    },

    async saveAllOtherNodes() {
      const skyEdge = (document.getElementById("ndSky")?.value || "").trim();
      const skySlug = (document.getElementById("ndSlug")?.value || "rwa").trim();
      const hp11 = (document.getElementById("ndHp11")?.value || "").trim();
      const courseVault = (document.getElementById("ndCv")?.value || "").trim();
      const testVault = (document.getElementById("ndTv")?.value || "").trim();
      const skyKey = (document.getElementById("ndSkyKey")?.value || "").trim();
      const pin = (document.getElementById("ndPin")?.value || "").trim();

      const saved = window.OwnerAPI.saveNodes({ skyEdge, skySlug, hp11, courseVault, testVault });
      if (skyKey) window.OwnerAPI.setAdminKey(skyKey);
      localStorage.setItem("raj_os_lock_pin", pin);

      if (window.OwnerOS.isCloudReady()) {
        const r = await window.OwnerAPI.coreApi("/api/os/nodes", "POST", saved);
        if (r.ok) {
          window.OwnerUI.toast("💾 Distributed Nodes Saved to MongoDB!", "success");
        } else {
          window.OwnerUI.toast(`⚠️ Local saved, cloud error: ${(r.data && r.data.message) || r.status}`, "warning");
        }
      } else {
        window.OwnerUI.toast("💾 Nodes & PIN Saved Locally!", "success");
      }
      window.SlideRouter.refresh();
    },

    async serverPingAllNodes() {
      if (!window.OwnerOS.isCloudReady()) {
        return window.OwnerUI.toast("Pehle upar Render Owner Backend connect karein!", "warning");
      }
      window.OwnerUI.toast("⚡ Running server-side SSRF-safe ping on all nodes...", "info");
      const r = await window.OwnerAPI.coreApi("/api/os/nodes/ping", "POST", {});
      if (r.ok && r.data && r.data.results) {
        lastPingResults = r.data.results;
        const okCnt = Object.values(lastPingResults).filter(x => x.ok).length;
        window.OwnerUI.toast(`🟢 ${okCnt}/${Object.keys(lastPingResults).length} Nodes Online!`, "success");
        window.SlideRouter.refresh();
      } else {
        window.OwnerUI.toast(`❌ Ping failed: ${(r.data && r.data.message) || r.status}`, "error");
      }
    },

    async saveVaultSecret() {
      const ref = (document.getElementById("vltRef")?.value || "").trim();
      const val = (document.getElementById("vltVal")?.value || "").trim();
      if (!ref || !val) return window.OwnerUI.toast("Secret Reference aur Value dono daalein!", "warning");
      const r = await window.OwnerAPI.coreApi("/api/os/vault", "POST", { secret_ref: ref, secret: val });
      if (r.ok) {
        document.getElementById("vltVal").value = "";
        window.OwnerUI.toast(`🔐 Encrypted & Stored: ${ref}`, "success");
        await window.SysMgr.setNodeTab("vault");
      } else {
        window.OwnerUI.toast(`❌ Vault Error: ${(r.data && r.data.message) || r.status}`, "error");
      }
    },

    revokeVaultSecret(ref) {
      window.OwnerUI.confirmAction({
        title: `Revoke Vault Secret?`,
        message: `Secret "${ref}" permanently MongoDB Vault se delete ho jayega.`,
        confirmLabel: "🗑 Yes, Revoke",
        danger: true,
        onConfirm: async () => {
          const r = await window.OwnerAPI.coreApi("/api/os/vault", "DELETE", { secret_ref: ref });
          if (r.ok) {
            window.OwnerUI.toast("🗑 Secret Revoked!", "info");
            await window.SysMgr.setNodeTab("vault");
          }
        }
      });
    }
  };

  // ==================== SLIDE 1: MODULE MANAGER ====================
  window.SlideRouter.register("module_manager", {
    title: "⊕ Module & Auto-Folder Manager",
    subtitle: "Add, Reorder, ON/OFF any 3D/4D Desktop Folder",
    headerRight() {
      return window.OwnerOS.isCloudReady()
        ? `<button onclick="OwnerOS.syncFromBackend(false).then(() => SlideRouter.refresh())" class="btn-3d b-cyan py-1.5 px-3 text-xs">🔄 Sync</button>`
        : "";
    },
    render() {
      const all = window.OwnerOS.getAllFolders();
      const errs = window.OwnerOS.getLoadErrors();
      const bkMods = window.OwnerOS.getBackendModules();

      let body = "";
      if (mgrTab === "installed") {
        body = `
          ${errs.length ? `
            <div class="card-3d border-rose-500/50 text-xs space-y-1">
              <div class="font-black text-rose-400">⚠️ Isolated Frontend Module Warnings (${errs.length})</div>
              ${errs.map(e => `<div class="text-slate-300 font-mono">${esc(e.src)} — ${esc(e.reason)}</div>`).join("")}
            </div>` : ""}

          ${bkMods.length ? `
            <div class="card-3d border-emerald-500/40 text-xs space-y-1.5">
              <div class="font-black text-emerald-300">🐍 Live Render Backend Blueprints Loaded (${bkMods.length})</div>
              <div class="flex flex-wrap gap-1.5">
                ${bkMods.map(m => `<span class="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 font-black text-[10.5px]">✅ ${esc(m.name)} (v${esc(m.version || "1.0")})</span>`).join("")}
              </div>
            </div>` : ""}

          <div class="card-3d space-y-3 border-sky-500/40">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div class="font-black text-sm text-sky-300">Active & Installed Folders (${all.length})</div>
                <div class="text-[11px] text-slate-400 font-semibold">Switch OFF karne par folder hide hoga; har change MongoDB par auto-save hota hai.</div>
              </div>
              <button onclick="SysMgr.setTab('create')" class="btn-3d b-green text-xs">➕ Add New Folder</button>
            </div>

            ${all.length ? `
              <div class="space-y-2.5">
                ${all.map((f, idx) => `
                  <div class="row-3d flex flex-wrap items-center justify-between gap-2.5 text-xs">
                    <div class="flex items-center gap-3 min-w-0 flex-1">
                      <div class="w-10 h-10 rounded-xl g-${esc(f.color || "blue")} flex items-center justify-center text-lg shrink-0">${esc(f.icon)}</div>
                      <div class="min-w-0">
                        <div class="font-black text-white truncate">${esc(f.name)}</div>
                        <div class="text-[10.5px] text-slate-400 truncate">${esc(f.subtitle)} • <span class="text-sky-400 uppercase">${esc(f.source)}</span></div>
                      </div>
                    </div>
                    <div class="flex items-center gap-1.5 shrink-0">
                      <button onclick="OwnerOS.moveFolder('${esc(f.id)}', -1); SlideRouter.refresh();" class="btn-3d b-slate py-1.5 px-2 text-[10px]" ${idx === 0 ? "disabled" : ""}>⬆️</button>
                      <button onclick="OwnerOS.moveFolder('${esc(f.id)}', 1); SlideRouter.refresh();" class="btn-3d b-slate py-1.5 px-2 text-[10px]" ${idx === all.length - 1 ? "disabled" : ""}>⬇️</button>
                      <div onclick="OwnerOS.toggleFolderEnabled('${esc(f.id)}'); SlideRouter.refresh();" class="sw-3d ${f.enabled ? "on" : ""}"></div>
                      ${f.source === "custom" ? `<button onclick="SysMgr.deleteFolder('${esc(f.id)}','${esc(f.name)}')" class="btn-3d b-rose py-1.5 px-2 text-[10px]">🗑</button>` : ""}
                    </div>
                  </div>`).join("")}
              </div>`
            : `<div class="text-center py-8 text-xs text-slate-400 font-bold">Abhi koi folder active nahi hai — "➕ Add New Folder" dabaa kar pehla 3D/4D folder test karein.</div>`}
          </div>`;
      } else if (mgrTab === "create") {
        body = `
          <div class="card-3d space-y-3 border-purple-500/40 text-xs">
            <div class="font-black text-sm text-purple-300">➕ Create Instant 3D / 4D Desktop Folder (MongoDB Synced)</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div><label class="font-bold text-slate-300">Folder / Module Name</label><input id="mfName" type="text" placeholder="e.g. RWA Sky Portal ya UTR Desk" class="inp-3d mt-1"></div>
              <div><label class="font-bold text-slate-300">Short Subtitle</label><input id="mfSub" type="text" placeholder="e.g. Courses, Users & Payments" class="inp-3d mt-1"></div>
              <div><label class="font-bold text-slate-300">Emoji Icon</label><input id="mfIcon" type="text" value="🏫" class="inp-3d mt-1"></div>
              <div>
                <label class="font-bold text-slate-300">3D / 4D Glow Color</label>
                <select id="mfColor" class="inp-3d mt-1">
                  <option value="blue">Royal Blue</option>
                  <option value="indigo">Neon Indigo</option>
                  <option value="green">Emerald Green</option>
                  <option value="amber">Solar Amber</option>
                  <option value="cyan">Cyber Cyan</option>
                  <option value="purple">Ultra Purple</option>
                  <option value="rose">Crimson Rose</option>
                  <option value="teal">Ocean Teal</option>
                </select>
              </div>
              <div class="sm:col-span-2"><label class="font-bold text-sky-300">HTTPS Portal / Admin URL (Optional)</label><input id="mfUrl" type="text" placeholder="https://..." class="inp-3d mt-1"></div>
              <div class="sm:col-span-2"><label class="font-bold text-slate-300">Notes / Description (Optional)</label><textarea id="mfNotes" rows="2" placeholder="Module details..." class="inp-3d mt-1"></textarea></div>
            </div>
            <button onclick="SysMgr.createFolderNow()" class="btn-3d b-green w-full py-3 text-sm">🚀 Add Folder & Save to MongoDB</button>
          </div>`;
      } else {
        body = `
          <div class="card-3d space-y-3 border-emerald-500/40 text-xs">
            <div class="font-black text-sm text-emerald-300">🧩 Plug-and-Play Full-Stack Module Spec</div>
            <p class="text-slate-300 leading-relaxed m-0">
              Ab frontend aur backend dono 100% plug-and-play hain:
              <br>• <b>Frontend:</b> <code>modules/mod-*.js</code> + <code>modules-manifest.json</code>
              <br>• <b>Backend:</b> <code>backend_modules/bp_*.py</code> (Render server auto-load karta hai)
            </p>
            <pre class="p-3 rounded-2xl bg-[#050a16] border border-slate-800 text-[11px] text-sky-300 overflow-x-auto m-0">OwnerOS.registerFolder({
  id: "utr_manager",
  name: "UTR Payments",
  subtitle: "Approve & Verify",
  icon: "💳",
  color: "amber",
  open: () => SlideRouter.open("utr_list")
});</pre>
          </div>`;
      }

      return `
        <div class="flex gap-2 overflow-x-auto pb-1">
          <button onclick="SysMgr.setTab('installed')" class="chip-3d ${mgrTab === "installed" ? "active" : ""}">📁 Installed (${all.length})</button>
          <button onclick="SysMgr.setTab('create')" class="chip-3d ${mgrTab === "create" ? "active" : ""}">➕ Add Folder</button>
          <button onclick="SysMgr.setTab('devguide')" class="chip-3d ${mgrTab === "devguide" ? "active" : ""}">🧩 Plug-In Spec</button>
        </div>
        ${body}
      `;
    }
  });

  // ==================== SLIDE 2: LIVE BACKEND CONNECTION, VAULT & AUDIT ====================
  window.SlideRouter.register("nodes_settings", {
    title: "🔌 Live Backend Connection & Vault",
    subtitle: "Connect Render Phase 1 Backend + MongoDB Atlas",
    headerRight() {
      return window.OwnerOS.isCloudReady()
        ? `<button onclick="OwnerOS.syncFromBackend(false).then(() => SlideRouter.refresh())" class="btn-3d b-cyan py-1.5 px-3 text-xs">🔄 Sync</button>`
        : "";
    },
    render() {
      const n = window.OwnerAPI.getNodes();
      const st = window.OwnerAPI.getStatus();
      const pin = localStorage.getItem("raj_os_lock_pin") || "";

      let body = "";
      if (nodeTab === "connect") {
        body = `
          <!-- LIVE STATUS BANNER -->
          <div class="card-3d flex flex-wrap items-center justify-between gap-2.5 ${st.connected ? "border-emerald-500/50" : "border-amber-500/40"} text-xs">
            <div class="flex items-center gap-2.5">
              <span class="text-2xl">${st.connected ? "🟢" : "🔌"}</span>
              <div>
                <div class="font-black text-sm ${st.connected ? "text-emerald-300" : "text-amber-300"}">
                  ${st.connected ? `CONNECTED LIVE (${st.storage.toUpperCase()})` : "RENDER BACKEND CONNECT KAREIN"}
                </div>
                <div class="text-[11px] text-slate-300 font-semibold">
                  ${st.connected ? `Latency: ${st.latencyMs}ms • Backend Modules: ${st.modulesLoaded} • Last Sync: ${esc(st.lastSync)}` : esc(st.message)}
                </div>
              </div>
            </div>
            ${st.connected ? `<button onclick="SysMgr.serverPingAllNodes()" class="btn-3d b-amber py-2 px-3 text-xs">⚡ Ping All Nodes</button>` : ""}
          </div>

          <!-- PRIMARY PHASE 1 RENDER BACKEND CONNECTION CARD -->
          <div class="card-3d space-y-3 border-sky-500/50 text-xs">
            <div class="font-black text-sm text-sky-300">👑 Step 1: Apna Render Owner Backend Connect Karein</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label class="font-bold text-sky-300">Render Backend URL (HTTPS)</label>
                <input id="ndCore" type="text" value="${esc(n.ownerCore)}" placeholder="https://raj-owner-os-backend.onrender.com" class="inp-3d mt-1">
              </div>
              <div>
                <label class="font-bold text-emerald-300">OWNER_MASTER_KEY (Render Env Var)</label>
                <div class="flex gap-1.5 mt-1">
                  <input id="ndOwnerKey" type="password" value="${esc(window.OwnerAPI.getOwnerKey())}" placeholder="Apna OWNER_MASTER_KEY daalein" class="inp-3d flex-1">
                  <button id="ndOwnerKeyEye" onclick="SysMgr.toggleKeyVisibility('ndOwnerKey','ndOwnerKeyEye')" class="btn-3d b-slate px-3">👁️</button>
                </div>
              </div>
            </div>
            <button onclick="SysMgr.connectPrimaryBackend()" class="btn-3d b-green w-full py-3 text-sm">⚡ Test, Connect Live & Sync MongoDB</button>
          </div>

          ${lastPingResults ? `
            <div class="card-3d space-y-2 border-indigo-500/40 text-xs">
              <div class="font-black text-indigo-300">📡 Server-Side Node Ping Results</div>
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                ${Object.entries(lastPingResults).map(([k, v]) => `
                  <div class="row-3d text-center py-2">
                    <div class="text-[10px] font-black text-slate-400 uppercase">${esc(k)}</div>
                    <div class="font-black text-sm mt-0.5 ${v.ok ? "text-emerald-400" : "text-rose-400"}">${v.ok ? `🟢 ${v.ms}ms` : `🔴 ${esc(v.detail || v.status)}`}</div>
                  </div>`).join("")}
              </div>
            </div>` : ""}

          <!-- OTHER DISTRIBUTED NODES + OS LOCK PIN -->
          <div class="card-3d space-y-3 border-slate-700 text-xs">
            <div class="font-black text-sm text-slate-200">🌐 Step 2: Other Connected Nodes & OS Lock PIN</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div><label class="font-bold text-sky-300">RWA Sky Edge API</label><input id="ndSky" type="text" value="${esc(n.skyEdge)}" class="inp-3d mt-1"></div>
              <div><label class="font-bold text-slate-300">Default Coaching Slug</label><input id="ndSlug" type="text" value="${esc(n.skySlug)}" class="inp-3d mt-1"></div>
              <div><label class="font-bold text-emerald-300">HP11 Auth & Profile Hub</label><input id="ndHp11" type="text" value="${esc(n.hp11)}" class="inp-3d mt-1"></div>
              <div><label class="font-bold text-amber-300">Cloudflare Course Vault KV</label><input id="ndCv" type="text" value="${esc(n.courseVault)}" class="inp-3d mt-1"></div>
              <div><label class="font-bold text-indigo-300">Test Series / CBT Server</label><input id="ndTv" type="text" value="${esc(n.testVault)}" class="inp-3d mt-1"></div>
              <div><label class="font-bold text-rose-300">Sky Portal Admin Key (Optional)</label><input id="ndSkyKey" type="password" value="${esc(window.OwnerAPI.getAdminKey())}" placeholder="Sky ADMIN_MASTER_KEY" class="inp-3d mt-1"></div>
              <div class="sm:col-span-2"><label class="font-bold text-amber-300">Owner OS Lock PIN (Optional)</label><input id="ndPin" type="password" value="${esc(pin)}" placeholder="e.g. 2244 (Blank = No PIN)" class="inp-3d mt-1"></div>
            </div>
            <button onclick="SysMgr.saveAllOtherNodes()" class="btn-3d b-blue w-full py-2.5 text-xs">💾 Save Distributed Nodes & PIN</button>
          </div>`;
      } else if (nodeTab === "vault") {
        body = !window.OwnerOS.isCloudReady()
          ? `<div class="card-3d text-center py-8 text-xs text-amber-300 font-bold">Pehle "🔌 Connect & Sync" tab mein Render Backend connect karein.</div>`
          : `
            <div class="card-3d space-y-3 border-emerald-500/40 text-xs">
              <div class="font-black text-sm text-emerald-300">🔐 Write-Only Encrypted MongoDB Secret Vault</div>
              <p class="text-slate-400 m-0">Yahan save kiye gaye API tokens Fernet AES-encrypted hokar MongoDB mein save hote hain — browser mein kabhi plaintext wapas nahi aate.</p>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input id="vltRef" type="text" placeholder="Ref e.g. vault://cf/api_token" class="inp-3d font-mono">
                <input id="vltVal" type="password" placeholder="Secret API Token / Key..." class="inp-3d">
              </div>
              <button onclick="SysMgr.saveVaultSecret()" class="btn-3d b-green w-full py-2.5">🔐 Encrypt & Save in MongoDB Vault</button>
            </div>
            <div class="space-y-2">
              ${cachedVaultRefs.length ? cachedVaultRefs.map(r => `
                <div class="row-3d flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div class="font-mono font-black text-emerald-300">${esc(r.secret_ref)}</div>
                    <div class="text-[10px] text-slate-400">Encrypted in MongoDB • By: ${esc(r.rotated_by || "owner")}</div>
                  </div>
                  <button onclick="SysMgr.revokeVaultSecret('${esc(r.secret_ref)}')" class="btn-3d b-rose py-1.5 px-2.5 text-[10px]">🗑 Revoke</button>
                </div>`).join("") : `<div class="card-3d text-center py-6 text-xs text-slate-400 font-bold">Abhi Vault mein koi secret store nahi hai.</div>`}
            </div>`;
      } else {
        body = !window.OwnerOS.isCloudReady()
          ? `<div class="card-3d text-center py-8 text-xs text-amber-300 font-bold">Pehle "🔌 Connect & Sync" tab mein Render Backend connect karein.</div>`
          : `
            <div class="space-y-2">
              ${cachedAuditEvents.length ? cachedAuditEvents.map(ev => `
                <div class="row-3d flex flex-wrap items-start justify-between gap-2 text-xs">
                  <div>
                    <span class="px-2 py-0.5 rounded bg-indigo-500/25 text-indigo-300 font-black text-[10px]">${esc(ev.action)}</span>
                    <b class="text-white ml-1.5">${esc(ev.resource)}</b>
                    <div class="text-[10.5px] text-slate-400 mt-0.5">${esc(JSON.stringify(ev.details || {}))}</div>
                  </div>
                  <span class="text-[10px] text-slate-400 shrink-0">${esc(ev.at)}</span>
                </div>`).join("") : `<div class="card-3d text-center py-6 text-xs text-slate-400 font-bold">Abhi koi cloud audit event nahi hai.</div>`}
            </div>`;
      }

      return `
        <div class="flex gap-2 overflow-x-auto pb-1">
          <button onclick="SysMgr.setNodeTab('connect')" class="chip-3d ${nodeTab === "connect" ? "active" : ""}">🔌 Connect & Sync</button>
          <button onclick="SysMgr.setNodeTab('vault')" class="chip-3d ${nodeTab === "vault" ? "active" : ""}">🔐 Secret Vault</button>
          <button onclick="SysMgr.setNodeTab('audit')" class="chip-3d ${nodeTab === "audit" ? "active" : ""}">📜 Cloud Audit</button>
        </div>
        ${body}
      `;
    }
  });

  // ==================== SLIDE 3: CUSTOM FOLDER FULL-SCREEN WORKSPACE ====================
  window.SlideRouter.register("custom_folder_view", {
    title(p) {
      const cf = window.OwnerOS.getCustomFolders().find(x => x.id === p.folderId);
      return cf ? `${cf.icon} ${cf.name}` : "Custom Folder";
    },
    subtitle: "Full-Screen Module Workspace",
    render(p) {
      const cf = window.OwnerOS.getCustomFolders().find(x => x.id === p.folderId);
      if (!cf) return `<div class="card-3d text-center py-10 text-rose-400 font-bold">Folder nahi mila.</div>`;
      return `
        <div class="card-3d space-y-4 border-sky-500/40">
          <div class="flex items-center gap-3.5">
            <div class="ico-4d g-${esc(cf.color || "blue")}">${esc(cf.icon)}</div>
            <div>
              <h2 class="text-lg font-black text-white m-0">${esc(cf.name)}</h2>
              <div class="text-xs text-sky-300 font-bold mt-0.5">${esc(cf.subtitle)}</div>
            </div>
          </div>
          ${cf.notes ? `<div class="row-3d text-xs text-slate-200 leading-relaxed">${esc(cf.notes)}</div>` : ""}
          ${cf.targetUrl ? `
            <div class="flex flex-wrap gap-2.5">
              <a href="${esc(cf.targetUrl)}" target="_blank" rel="noopener" class="btn-3d b-green no-underline py-2.5 px-5 text-xs">🚀 Open Live URL</a>
            </div>` : ""}
        </div>`;
    }
  });


  // ==================== SLIDE 4: LIVE MONGODB STATS & COLLECTIONS INSPECTOR ====================
  window.SlideRouter.register("mongo_live_inspector", {
    title: "🍃 Live MongoDB Atlas Inspector",
    subtitle: "Real-Time Storage, Collections & Universal Module Database",
    headerRight() {
      return `<button onclick="OwnerAPI.fetchLiveStats().then(() => SlideRouter.refresh())" class="btn-3d b-green py-1.5 px-3 text-xs">🔄 Refresh</button>`;
    },
    render() {
      const st = window.OwnerAPI.getStatus();
      const m = st.mongo;
      if (!m) {
        return `
          <div class="card-3d text-center py-10 space-y-3 border-amber-500/40">
            <div class="text-3xl">🍃</div>
            <div class="font-black text-sm text-amber-300">Live MongoDB Stats Abhi Load Nahi Hue</div>
            <div class="text-xs text-slate-400 font-semibold max-w-md mx-auto">
              Agar aapne backend par latest <code>core/database.py</code> aur <code>bp_os_core.py</code> update kar diya hai, toh Refresh dabao ya <b>🔌 Backend</b> mein apna Render URL check karo.
            </div>
            <div class="flex justify-center gap-2">
              <button onclick="OwnerAPI.fetchLiveStats().then(() => SlideRouter.refresh())" class="btn-3d b-green text-xs">🔄 Retry Live Stats</button>
              <button onclick="SlideRouter.open('nodes_settings')" class="btn-3d b-blue text-xs">🔌 Check Render URL</button>
            </div>
          </div>`;
      }

      const pct = Math.min(100, Number(m.used_pct || 0));
      const barCol = pct >= 80 ? "from-rose-500 to-amber-500" : "from-emerald-400 to-cyan-400";
      return `
        <div class="card-3d space-y-3 border-emerald-500/50 text-xs">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div class="font-black text-base text-white">Database: <span class="text-emerald-400">${esc(m.db_name)}</span></div>
              <div class="text-[11px] text-slate-400 font-bold">Mode: ${esc(m.storage.toUpperCase())} • DB Ping: ${m.ping_ms}ms • Backend: ${esc(window.OwnerAPI.getNodes().ownerCore)}</div>
            </div>
            <span class="px-3 py-1 rounded-full text-xs font-black ${m.connected ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"}">
              ${m.connected ? "🟢 MONGODB LIVE" : "🟡 MEMORY FALLBACK"}
            </span>
          </div>

          <div class="space-y-1.5">
            <div class="flex justify-between font-extrabold">
              <span class="text-slate-300">Atlas Free-Tier Storage Guard</span>
              <span class="text-emerald-400">${m.used_mb} MB / ${m.limit_mb} MB (${pct}%)</span>
            </div>
            <div class="w-full h-3 bg-[#060d1f] rounded-full overflow-hidden border border-slate-700">
              <div class="h-full bg-gradient-to-r ${barCol}" style="width:${Math.max(pct, 2)}%"></div>
            </div>
            <div class="grid grid-cols-3 gap-2 pt-1 text-center">
              <div class="row-3d py-2"><div class="text-[10px] text-slate-400">DATA SIZE</div><b class="text-sky-300">${m.data_mb} MB</b></div>
              <div class="row-3d py-2"><div class="text-[10px] text-slate-400">STORAGE</div><b class="text-emerald-300">${m.storage_mb} MB</b></div>
              <div class="row-3d py-2"><div class="text-[10px] text-slate-400">INDEXES</div><b class="text-purple-300">${m.index_mb} MB</b></div>
            </div>
          </div>
        </div>

        <div class="card-3d space-y-2.5 border-indigo-500/40 text-xs">
          <div class="flex items-center justify-between">
            <div class="font-black text-sm text-indigo-300">🗄️ Live Collections in MongoDB (${m.collections_count})</div>
            <span class="font-black text-sky-300">Total Docs: ${m.total_docs}</span>
          </div>
          <p class="text-[11px] text-slate-400 m-0">Aage hum jitne bhi modules add karenge (Coachings, Users, UTR, Platforms, Tests, Bots), sabka data yahin alag-alag MongoDB collections mein permanently save hota jayega.</p>
          <div class="space-y-2 pt-1">
            ${(m.collections || []).length ? m.collections.map(c => `
              <div class="row-3d flex items-center justify-between gap-2">
                <span class="font-mono font-black text-sky-300">${esc(c.name)}</span>
                <span class="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-200 font-black">${c.count} docs</span>
              </div>`).join("") : `<div class="text-center py-4 text-slate-400">Abhi collections create honi shuru nahi hui — pehla folder save karte hi dikhengi.</div>`}
          </div>
        </div>
      `;
    }
  });
})();
