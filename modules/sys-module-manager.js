// =========================================================================
// SYSTEM MODULE MANAGER & NODE CONFIG SLIDES (modules/sys-module-manager.js)
// Opens ONLY when user taps "⊕ Modules" or "🔌 Backends" in the bottom Dock.
// =========================================================================
(function registerSystemSlides() {
  const esc = window.OwnerUI.esc;
  let mgrTab = "installed"; // installed | create | devguide

  window.SysMgr = {
    setTab(t) { mgrTab = t; window.SlideRouter.refresh(); },

    createFolderNow() {
      const name = (document.getElementById("mfName")?.value || "").trim();
      const subtitle = (document.getElementById("mfSub")?.value || "").trim() || "Module Folder";
      const icon = (document.getElementById("mfIcon")?.value || "📁").trim();
      const color = document.getElementById("mfColor")?.value || "blue";
      const targetUrl = (document.getElementById("mfUrl")?.value || "").trim();
      const notes = (document.getElementById("mfNotes")?.value || "").trim();
      if (!name) return window.OwnerUI.toast("Module / Folder Name daalein!", "warning");

      window.OwnerOS.addCustomFolder({ name, subtitle, icon, color, targetUrl, notes });
      window.OwnerUI.toast(`✅ "${name}" 3D/4D Folder Dashboard par add ho gaya!`, "success");
      mgrTab = "installed";
      window.SlideRouter.goHome();
    },

    deleteFolder(id, name) {
      window.OwnerUI.confirmAction({
        title: `Remove "${name}" Folder?`,
        message: "Yeh custom folder Dashboard se hata diya jayega.",
        confirmLabel: "🗑 Yes, Remove",
        danger: true,
        onConfirm: () => {
          window.OwnerOS.removeCustomFolder(id);
          window.OwnerUI.toast(`🗑 "${name}" Removed`, "info");
          window.SlideRouter.refresh();
        }
      });
    },

    saveNodesSettings() {
      const skyEdge = (document.getElementById("ndSky")?.value || "").trim().replace(/\/+$/, "");
      const skySlug = (document.getElementById("ndSlug")?.value || "rwa").trim();
      const hp11 = (document.getElementById("ndHp11")?.value || "").trim().replace(/\/+$/, "");
      const courseVault = (document.getElementById("ndCv")?.value || "").trim().replace(/\/+$/, "");
      const testVault = (document.getElementById("ndTv")?.value || "").trim().replace(/\/+$/, "");
      const ownerCore = (document.getElementById("ndCore")?.value || "").trim().replace(/\/+$/, "");
      const key = (document.getElementById("ndKey")?.value || "").trim();
      const pin = (document.getElementById("ndPin")?.value || "").trim();

      window.OwnerAPI.saveNodes({ skyEdge, skySlug, hp11, courseVault, testVault, ownerCore });
      if (key) window.OwnerAPI.setAdminKey(key);
      localStorage.setItem("raj_os_lock_pin", pin);
      window.OwnerOS.logEvent("NODES_SAVED", "Updated distributed backend URLs & OS security settings");
      window.OwnerUI.toast("💾 Backend Nodes & PIN Saved!", "success");
    },

    async testAllNodes() {
      const n = window.OwnerAPI.getNodes();
      window.OwnerUI.toast("⚡ Pinging Cloudflare & Render nodes...", "info");
      const checks = await Promise.all([
        window.OwnerAPI.signedGet(`${n.courseVault}/health`),
        window.OwnerAPI.signedGet(`${n.skyEdge}/api/v1/sky/health`),
        window.OwnerAPI.signedGet(`${n.hp11}/api/get_tokens`)
      ]);
      const okCnt = checks.filter(c => c.ok).length;
      window.OwnerUI.toast(`🟢 ${okCnt}/3 Primary Nodes Responded Live!`, okCnt ? "success" : "warning");
    }
  };

  // SLIDE 1: MODULE MANAGER (ADD / ON-OFF / REORDER / PLUG-IN GUIDE)
  window.SlideRouter.register("module_manager", {
    title: "⊕ Module & Auto-Folder Manager",
    subtitle: "Add, Reorder, ON/OFF any 3D/4D Desktop Folder",
    render() {
      const all = window.OwnerOS.getAllFolders();
      const errs = window.OwnerOS.getLoadErrors();

      let body = "";
      if (mgrTab === "installed") {
        body = `
          ${errs.length ? `
            <div class="card-3d border-rose-500/50 text-xs space-y-1">
              <div class="font-black text-rose-400">⚠️ Isolated Module Load Warnings (${errs.length})</div>
              ${errs.map(e => `<div class="text-slate-300 font-mono">${esc(e.src)} — ${esc(e.reason)}</div>`).join("")}
            </div>` : ""}

          <div class="card-3d space-y-3 border-sky-500/40">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div class="font-black text-sm text-sky-300">Active & Installed Folders (${all.length})</div>
                <div class="text-[11px] text-slate-400 font-semibold">Switch OFF karne par folder Dashboard se hide ho jayega; ⬆️/⬇️ se order badlo.</div>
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
                      <button onclick="OwnerOS.moveFolder('${esc(f.id)}', -1)" class="btn-3d b-slate py-1.5 px-2 text-[10px]" ${idx === 0 ? "disabled" : ""}>⬆️</button>
                      <button onclick="OwnerOS.moveFolder('${esc(f.id)}', 1)" class="btn-3d b-slate py-1.5 px-2 text-[10px]" ${idx === all.length - 1 ? "disabled" : ""}>⬇️</button>
                      <div onclick="OwnerOS.toggleFolderEnabled('${esc(f.id)}'); SlideRouter.refresh();" class="sw-3d ${f.enabled ? "on" : ""}"></div>
                      ${f.source === "custom" ? `<button onclick="SysMgr.deleteFolder('${esc(f.id)}','${esc(f.name)}')" class="btn-3d b-rose py-1.5 px-2 text-[10px]">🗑</button>` : ""}
                    </div>
                  </div>`).join("")}
              </div>`
            : `<div class="text-center py-8 text-xs text-slate-400 font-bold">Abhi koi folder installed nahi hai — "➕ Add New Folder" se test karein ya next phase mein real modules plug karein.</div>`}
          </div>`;
      } else if (mgrTab === "create") {
        body = `
          <div class="card-3d space-y-3 border-purple-500/40 text-xs">
            <div class="font-black text-sm text-purple-300">➕ Create Instant 3D / 4D Desktop Folder</div>
            <p class="text-slate-400 font-semibold m-0">Create dabate hi yeh folder automatically aapke clean Date & Time Dashboard par appear ho jayega.</p>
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
              <div class="sm:col-span-2"><label class="font-bold text-sky-300">External Portal / Admin URL (Optional)</label><input id="mfUrl" type="text" placeholder="https://..." class="inp-3d mt-1"></div>
              <div class="sm:col-span-2"><label class="font-bold text-slate-300">Notes / Description (Optional)</label><textarea id="mfNotes" rows="2" placeholder="Module details..." class="inp-3d mt-1"></textarea></div>
            </div>
            <button onclick="SysMgr.createFolderNow()" class="btn-3d b-green w-full py-3 text-sm">🚀 Add Folder to Dashboard</button>
          </div>`;
      } else {
        body = `
          <div class="card-3d space-y-3 border-emerald-500/40 text-xs">
            <div class="font-black text-sm text-emerald-300">🧩 Plug-and-Play Module Auto-Registration Spec</div>
            <p class="text-slate-300 leading-relaxed m-0">
              Aage hum jo bhi module banayenge (Coaching, Users HP11, UTR, MongoDB, Cloudflare, Termux, Module 41), uski file sirf <code>modules/</code> folder mein daalni hogi aur <code>modules-manifest.json</code> mein file path add karna hoga — Dashboard aur <code>index.html</code> kabhi edit nahi karne padenge!
            </p>
            <pre class="p-3 rounded-2xl bg-[#050a16] border border-slate-800 text-[11px] text-sky-300 overflow-x-auto m-0">OwnerOS.registerFolder({
  id: "utr_manager",
  name: "UTR Payments",
  subtitle: "Approve & Verify",
  icon: "💳",
  color: "amber",
  badge: () => "3 Pending",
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

  // SLIDE 2: DISTRIBUTED BACKEND NODES & OS PIN SETTINGS
  window.SlideRouter.register("nodes_settings", {
    title: "🔌 Distributed Backend Nodes & PIN",
    subtitle: "Connect Sky Edge, HP11, Cloudflare Vault & Owner Core API",
    headerRight() {
      return `<button onclick="SysMgr.testAllNodes()" class="btn-3d b-amber py-1.5 px-3 text-xs">⚡ Ping</button>`;
    },
    render() {
      const n = window.OwnerAPI.getNodes();
      const pin = localStorage.getItem("raj_os_lock_pin") || "";
      return `
        <div class="card-3d space-y-3 border-emerald-500/40 text-xs">
          <div class="font-black text-sm text-emerald-300">🌐 Connected Node Endpoints (Shared Across All Future Modules)</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div><label class="font-bold text-sky-300">RWA Sky Edge API</label><input id="ndSky" type="text" value="${esc(n.skyEdge)}" class="inp-3d mt-1"></div>
            <div><label class="font-bold text-slate-300">Default Coaching Slug</label><input id="ndSlug" type="text" value="${esc(n.skySlug)}" class="inp-3d mt-1"></div>
            <div><label class="font-bold text-emerald-300">HP11 Auth & Profile Hub</label><input id="ndHp11" type="text" value="${esc(n.hp11)}" class="inp-3d mt-1"></div>
            <div><label class="font-bold text-amber-300">Cloudflare Course Vault KV</label><input id="ndCv" type="text" value="${esc(n.courseVault)}" class="inp-3d mt-1"></div>
            <div><label class="font-bold text-indigo-300">Test Series / CBT Server</label><input id="ndTv" type="text" value="${esc(n.testVault)}" class="inp-3d mt-1"></div>
            <div><label class="font-bold text-purple-300">Owner Core Control Plane (Optional)</label><input id="ndCore" type="text" value="${esc(n.ownerCore)}" placeholder="https://your-owner-core.onrender.com" class="inp-3d mt-1"></div>
            <div><label class="font-bold text-rose-300">Admin Master Key (Session Stored)</label><input id="ndKey" type="password" value="${esc(window.OwnerAPI.getAdminKey())}" placeholder="ADMIN_MASTER_KEY" class="inp-3d mt-1"></div>
            <div><label class="font-bold text-amber-300">Owner OS Lock PIN (Optional)</label><input id="ndPin" type="password" value="${esc(pin)}" placeholder="e.g. 2244 (Blank = No PIN)" class="inp-3d mt-1"></div>
          </div>
          <button onclick="SysMgr.saveNodesSettings()" class="btn-3d b-green w-full py-3 text-sm">💾 Save All Nodes & Security Settings</button>
        </div>`;
    }
  });

  // SLIDE 3: CUSTOM FOLDER FULL-SCREEN WORKSPACE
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
})();
