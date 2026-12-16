// =========================================================================
// MODULES #11, #12, #13 & #15: STAFF RBAC, SUPPORT, OWNER TOOLS & MAINTENANCE
// Auto-Spawns 4 Dedicated 3D/4D Folders on Dashboard
// =========================================================================
(function registerStaffSupportOwnerModule() {
  const esc = window.OwnerUI.esc;
  let staffList = [];
  let tickets = [];
  let maint = null;
  let searchHits = [];
  let needKey = false;
  let loaded = { staff: false, support: false, maint: false };
  let badges = { staff: null, tickets: null, maintOn: false };

  const SERVICE_SWITCHES = [
    { key: "coachingsPortal", label: "🏫 Coachings Portal Live" },
    { key: "utrPayments", label: "💳 UTR / UPI Checkout Active" },
    { key: "testSeries", label: "📝 Test Series / CBT Live" },
    { key: "telegramBots", label: "🤖 Telegram Bots Active" },
    { key: "termuxSync", label: "📱 Termux Auto-Sync Active" },
    { key: "newRegistrations", label: "👤 New Student Registrations" }
  ];

  async function fetchSummary() {
    const base = window.OwnerAPI.getNodes().ownerCore;
    if (!base) return;
    try {
      const r = await fetch(`${base}/api/ops/summary?_t=${Date.now()}`, { cache: "no-store" });
      if (r.ok) {
        const d = await r.json();
        if (d && d.ok) {
          badges.staff = Number(d.staff_total || 0);
          badges.tickets = Number(d.tickets_open || 0);
          badges.maintOn = Boolean(d.global_maintenance);
          window.DesktopHome?.renderFoldersGrid?.();
        }
      }
    } catch {}
  }

  async function loadStaff() {
    if (!window.OwnerAPI.getOwnerKey()) { needKey = true; loaded.staff = true; window.SlideRouter.refresh(); return; }
    const r = await window.OwnerAPI.coreApi("/api/ops/staff", "GET");
    loaded.staff = true;
    if (!r.ok) { if (r.status === 401) needKey = true; window.SlideRouter.refresh(); return; }
    needKey = false;
    staffList = r.data.staff || [];
    badges.staff = staffList.length;
    window.DesktopHome?.renderFoldersGrid?.();
    window.SlideRouter.refresh();
  }

  async function loadSupport() {
    if (!window.OwnerAPI.getOwnerKey()) { needKey = true; loaded.support = true; window.SlideRouter.refresh(); return; }
    const r = await window.OwnerAPI.coreApi("/api/ops/support", "GET");
    loaded.support = true;
    if (!r.ok) { if (r.status === 401) needKey = true; window.SlideRouter.refresh(); return; }
    needKey = false;
    tickets = r.data.tickets || [];
    badges.tickets = tickets.filter(t => ["open", "pending", "in_progress"].includes(String(t.status).toLowerCase())).length;
    window.DesktopHome?.renderFoldersGrid?.();
    window.SlideRouter.refresh();
  }

  async function loadMaint() {
    if (!window.OwnerAPI.getOwnerKey()) { needKey = true; loaded.maint = true; window.SlideRouter.refresh(); return; }
    const r = await window.OwnerAPI.coreApi("/api/ops/maintenance", "GET");
    loaded.maint = true;
    if (!r.ok) { if (r.status === 401) needKey = true; window.SlideRouter.refresh(); return; }
    needKey = false;
    maint = r.data.maintenance || {};
    badges.maintOn = Boolean(maint.globalMaintenance);
    window.DesktopHome?.renderFoldersGrid?.();
    window.SlideRouter.refresh();
  }

  window.OpsMod = {
    reloadStaff: loadStaff,
    reloadSupport: loadSupport,
    reloadMaint: loadMaint,

    async addStaff() {
      const name = (document.getElementById("stfName")?.value || "").trim();
      const role = document.getElementById("stfRole")?.value || "SUPPORT";
      const scope = (document.getElementById("stfScope")?.value || "RWA Sky Only").trim();
      const contact = (document.getElementById("stfContact")?.value || "").trim();
      if (!name) return window.OwnerUI.toast("Staff Name required hai!", "warning");
      const r = await window.OwnerAPI.coreApi("/api/ops/staff", "POST", { name, role, scope, contact });
      if (r.ok) { await loadStaff(); window.OwnerAPI.fetchLiveStats(); window.OwnerUI.toast(`👮 ${name} Added!`, "success"); }
    },

    toggleStaffStatus(id, name, curSt) {
      const nextSt = curSt === "active" ? "suspended" : "active";
      window.OwnerUI.confirmAction({
        title: `${nextSt === "suspended" ? "Suspend" : "Activate"} ${name}?`,
        message: `Staff member ka access turant ${nextSt.toUpperCase()} ho jayega.`,
        confirmLabel: nextSt === "suspended" ? "🚫 Suspend" : "✅ Activate",
        danger: nextSt === "suspended",
        onConfirm: async () => {
          const r = await window.OwnerAPI.coreApi(`/api/ops/staff/${encodeURIComponent(id)}`, "PATCH", { status: nextSt });
          if (r.ok) await loadStaff();
        }
      });
    },

    deleteStaff(id, name) {
      window.OwnerUI.confirmAction({
        title: `Remove "${name}"?`,
        message: "Staff profile MongoDB se delete hoga.",
        confirmLabel: "🗑 Delete",
        danger: true,
        onConfirm: async () => {
          const r = await window.OwnerAPI.coreApi(`/api/ops/staff/${encodeURIComponent(id)}`, "DELETE");
          if (r.ok) await loadStaff();
        }
      });
    },

    async addTicket() {
      const kind = document.getElementById("tkKind")?.value || "support";
      const priority = document.getElementById("tkPri")?.value || "medium";
      const userName = (document.getElementById("tkUser")?.value || "Student").trim();
      const phone = (document.getElementById("tkPhone")?.value || "").trim();
      const subject = (document.getElementById("tkSub")?.value || "").trim();
      const message = (document.getElementById("tkMsg")?.value || "").trim();
      if (!subject) return window.OwnerUI.toast("Subject required hai!", "warning");
      const r = await window.OwnerAPI.coreApi("/api/ops/support", "POST", { kind, priority, userName, phone, subject, message });
      if (r.ok) { await loadSupport(); window.OwnerAPI.fetchLiveStats(); window.OwnerUI.toast("🆘 Ticket Created in MongoDB!", "success"); }
    },

    async sendReply(tid) {
      const message = (document.getElementById("tkReplyTxt")?.value || "").trim();
      const status = document.getElementById("tkReplySt")?.value || "resolved";
      if (!message) return window.OwnerUI.toast("Reply message type karein!", "warning");
      const r = await window.OwnerAPI.coreApi(`/api/ops/support/${encodeURIComponent(tid)}/reply`, "POST", { message, status });
      if (r.ok) { await loadSupport(); window.OwnerUI.toast("💬 Reply Saved!", "success"); }
    },

    deleteTicket(tid) {
      window.OwnerUI.confirmAction({
        title: `Delete Ticket ${tid}?`,
        message: "MongoDB se ticket permanently delete hoga.",
        confirmLabel: "🗑 Delete",
        danger: true,
        onConfirm: async () => {
          const r = await window.OwnerAPI.coreApi(`/api/ops/support/${encodeURIComponent(tid)}`, "DELETE");
          if (r.ok) { await loadSupport(); window.SlideRouter.back(); }
        }
      });
    },

    toggleCriticalSwitch(key, label) {
      const nextVal = !Boolean((maint || {})[key]);
      window.OwnerUI.confirmAction({
        title: `${nextVal ? "ACTIVATE" : "DISABLE"} ${label}?`,
        message: `Yeh critical OS control hai. "${label}" ko ${nextVal ? "ON" : "OFF"} karein?`,
        confirmLabel: nextVal ? "Yes, Turn ON" : "Yes, Turn OFF",
        danger: nextVal,
        onConfirm: async () => {
          const r = await window.OwnerAPI.coreApi("/api/ops/maintenance", "POST", { [key]: nextVal });
          if (r.ok) {
            maint = r.data.maintenance;
            badges.maintOn = Boolean(maint.globalMaintenance);
            window.DesktopHome?.renderFoldersGrid?.();
            window.OwnerUI.toast(`${label}: ${nextVal ? "ON 🔴" : "OFF 🟢"}`, nextVal ? "warning" : "success");
            window.SlideRouter.refresh();
          }
        }
      });
    },

    async toggleServiceSwitch(skey) {
      const cur = (maint && maint.serviceSwitches) || {};
      const nextMap = { ...cur, [skey]: !Boolean(cur[skey]) };
      const r = await window.OwnerAPI.coreApi("/api/ops/maintenance", "POST", { serviceSwitches: nextMap });
      if (r.ok) { maint = r.data.maintenance; window.SlideRouter.refresh(); }
    },

    async saveMaintMessages() {
      const payload = {
        maintenanceTitle: (document.getElementById("mntTitle")?.value || "").trim(),
        maintenanceMessage: (document.getElementById("mntMsg")?.value || "").trim(),
        broadcastNotice: (document.getElementById("mntBroad")?.value || "").trim(),
        broadcastEnabled: Boolean(document.getElementById("mntBroadEn")?.checked)
      };
      const r = await window.OwnerAPI.coreApi("/api/ops/maintenance", "POST", payload);
      if (r.ok) { maint = r.data.maintenance; window.OwnerUI.toast("💾 Maintenance & Notice Saved!", "success"); }
    },

    async runGlobalSearch() {
      const q = (document.getElementById("otSearchInp")?.value || "").trim();
      if (!q) return window.OwnerUI.toast("Search keyword daalein!", "warning");
      const r = await window.OwnerAPI.coreApi(`/api/ops/global-search?q=${encodeURIComponent(q)}`, "GET");
      if (r.ok) {
        searchHits = r.data.hits || [];
        window.OwnerUI.toast(`🔍 Found ${searchHits.length} MongoDB Matches`, "info");
        window.SlideRouter.refresh();
      }
    },

    toggle4DPerformance() {
      window.OwnerUI.toggle4DMode();
      window.SlideRouter.refresh();
    },

    clearOwnerKeySession() {
      window.OwnerUI.confirmAction({
        title: "Lock / Clear Saved Owner Key?",
        message: "Browser se saved OWNER_MASTER_KEY clear ho jayega; dobara access ke liye key enter karni hogi.",
        confirmLabel: "🔒 Lock & Clear Key",
        danger: true,
        onConfirm: () => {
          window.OwnerAPI.setOwnerKey("");
          window.OwnerUI.toast("🔒 Owner Key Cleared from Browser", "info");
          window.SlideRouter.goHome();
        }
      });
    }
  };

  // SLIDE 1: ADMIN & STAFF CONTROL (RBAC)
  window.SlideRouter.register("staff_rbac_hub", {
    title: "👮 Admin & Staff Control (RBAC)",
    subtitle: "Module #11 • Sub-Admins, Developers, Support & Scopes",
    headerRight() { return `<button onclick="OpsMod.reloadStaff()" class="btn-3d b-slate py-1.5 px-2.5 text-xs">🔄</button>`; },
    render() {
      if (needKey) return window.OwnerModAuth.renderKeyCard("OpsMod.reloadStaff()");
      return `
        <div class="card-3d space-y-2.5 border-indigo-500/40 text-xs">
          <div class="font-black text-sm text-indigo-300">➕ Add Team Member / Sub-Admin</div>
          <div class="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input id="stfName" type="text" placeholder="Staff Name *" class="inp-3d">
            <select id="stfRole" class="inp-3d"><option>SUB_ADMIN</option><option>MANAGER</option><option>DEVELOPER</option><option>SUPPORT</option><option>READ_ONLY</option></select>
            <input id="stfScope" type="text" value="RWA Sky Only" placeholder="Allowed Scope" class="inp-3d">
            <input id="stfContact" type="text" placeholder="Phone / Telegram" class="inp-3d">
          </div>
          <button onclick="OpsMod.addStaff()" class="btn-3d b-purple w-full py-2.5">💾 Save Staff to MongoDB</button>
        </div>

        <div class="space-y-2">
          ${staffList.length ? staffList.map(m => `
            <div class="row-3d flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <b class="text-white text-sm">${esc(m.name)}</b>
                <span class="ml-1.5 px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-[9.5px] font-black">${esc(m.role)}</span>
                <div class="text-[10.5px] text-slate-400 mt-0.5">Scope: ${esc(m.scope)} • ${esc(m.contact || "--")} • Status: <b class="${m.status === "active" ? "text-emerald-400" : "text-rose-400"}">${esc(m.status.toUpperCase())}</b></div>
              </div>
              <div class="flex gap-1.5">
                <button onclick="OpsMod.toggleStaffStatus('${esc(m.id)}','${esc(m.name)}','${esc(m.status)}')" class="btn-3d ${m.status === "active" ? "b-amber" : "b-green"} py-1.5 px-3 text-[10.5px]">${m.status === "active" ? "🚫 Suspend" : "✅ Activate"}</button>
                <button onclick="OpsMod.deleteStaff('${esc(m.id)}','${esc(m.name)}')" class="btn-3d b-rose py-1.5 px-2.5 text-[10.5px]">🗑</button>
              </div>
            </div>`).join("") : `<div class="card-3d text-center py-8 text-xs text-slate-400 font-bold">Abhi koi staff member added nahi hai.</div>`}
        </div>`;
    },
    onMount() { if (!loaded.staff) loadStaff(); }
  });

  // SLIDE 2: SUPPORT DESK LIST + FULL-SCREEN TICKET DETAIL
  window.SlideRouter.register("support_desk_hub", {
    title: "🆘 Support & Requests Desk",
    subtitle: "Module #12 • Tickets, Course Requests & 2-Way Replies",
    headerRight() { return `<button onclick="OpsMod.reloadSupport()" class="btn-3d b-slate py-1.5 px-2.5 text-xs">🔄</button>`; },
    render() {
      if (needKey) return window.OwnerModAuth.renderKeyCard("OpsMod.reloadSupport()");
      return `
        <div class="card-3d space-y-2.5 border-rose-500/40 text-xs">
          <div class="font-black text-sm text-rose-300">➕ Log Support Ticket / Student Request</div>
          <div class="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <select id="tkKind" class="inp-3d"><option value="support">🆘 Support Ticket</option><option value="request">📚 Course Request</option><option value="review">⭐ App Review</option></select>
            <select id="tkPri" class="inp-3d"><option value="high">🔴 High</option><option value="medium" selected>🟡 Medium</option><option value="low">🟢 Low</option></select>
            <input id="tkUser" type="text" placeholder="Student Name" class="inp-3d">
            <input id="tkPhone" type="text" placeholder="Phone / UID" class="inp-3d">
          </div>
          <input id="tkSub" type="text" placeholder="Subject *" class="inp-3d">
          <textarea id="tkMsg" rows="2" placeholder="Issue / Request details..." class="inp-3d"></textarea>
          <button onclick="OpsMod.addTicket()" class="btn-3d b-blue w-full py-2.5">💾 Save Ticket to MongoDB</button>
        </div>

        <div class="space-y-2">
          ${tickets.length ? tickets.map(tk => `
            <div onclick="SlideRouter.open('support_ticket_detail', { tid: '${esc(tk.id)}' })" class="row-3d cursor-pointer flex items-center justify-between gap-3 hover:border-sky-400 transition text-xs">
              <div class="min-w-0 flex-1">
                <span class="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-black text-[9.5px]">${esc(tk.id)} • ${esc(tk.kind.toUpperCase())}</span>
                <span class="ml-1 px-2 py-0.5 rounded-full bg-slate-800 text-sky-300 font-black text-[9.5px]">${esc(tk.status.toUpperCase())}</span>
                <div class="font-black text-white truncate mt-1">${esc(tk.subject)}</div>
                <div class="text-[10.5px] text-slate-400 truncate">👤 ${esc(tk.userName)} • ${(tk.replies || []).length} Replies</div>
              </div>
              <span class="btn-3d b-blue py-1.5 px-3 text-[10.5px] shrink-0">Open →</span>
            </div>`).join("") : `<div class="card-3d text-center py-8 text-xs text-slate-400 font-bold">Abhi koi support ticket nahi hai.</div>`}
        </div>`;
    },
    onMount() { if (!loaded.support) loadSupport(); }
  });

  window.SlideRouter.register("support_ticket_detail", {
    title(p) { return `🆘 Ticket ${p.tid || ""}`; },
    subtitle: "Full-Screen 2-Way Reply Thread",
    render(p) {
      const tk = tickets.find(x => x.id === p.tid);
      if (!tk) return `<div class="card-3d text-center py-10 text-rose-400 font-bold">Ticket nahi mila.</div>`;
      return `
        <div class="card-3d space-y-3 border-rose-500/40 text-xs">
          <div class="flex flex-wrap justify-between items-center gap-2">
            <h2 class="font-black text-base text-white m-0">${esc(tk.subject)}</h2>
            <span class="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-black">${esc(tk.status.toUpperCase())}</span>
          </div>
          <div class="text-slate-400 font-bold">👤 ${esc(tk.userName)} (${esc(tk.phone || "--")}) • ${esc(tk.created_at)}</div>
          <div class="row-3d text-slate-200 leading-relaxed">${esc(tk.message || "--")}</div>

          <div class="space-y-1.5">
            ${(tk.replies || []).map(r => `
              <div class="row-3d border-emerald-500/30">
                <div class="flex justify-between text-[10px] text-emerald-300 font-black"><span>👑 ${esc(r.sender)}</span><span>${esc(r.at)}</span></div>
                <div class="text-white mt-0.5">${esc(r.message)}</div>
              </div>`).join("")}
          </div>

          <textarea id="tkReplyTxt" rows="2" placeholder="Owner reply likhein..." class="inp-3d"></textarea>
          <div class="flex flex-wrap gap-2">
            <select id="tkReplySt" class="inp-3d w-auto"><option value="resolved">Mark Resolved ✅</option><option value="in_progress">In Progress ⏳</option><option value="open">Keep Open</option></select>
            <button onclick="OpsMod.sendReply('${esc(tk.id)}')" class="btn-3d b-green flex-1 py-2.5">💬 Send Reply</button>
            <button onclick="OpsMod.deleteTicket('${esc(tk.id)}')" class="btn-3d b-rose py-2.5 px-3">🗑</button>
          </div>
        </div>`;
    }
  });

  // SLIDE 3: ADVANCED OWNER TOOLS
  window.SlideRouter.register("owner_tools_hub", {
    title: "🧰 Advanced Owner Tools",
    subtitle: "Module #13 • Universal MongoDB Search, 4D/2D Mode & Owner Session Control",
    render() {
      if (needKey) return window.OwnerModAuth.renderKeyCard("SlideRouter.refresh()");
      const is2D = document.body.classList.contains("mode-2d");
      return `
        <div class="card-3d space-y-3 border-sky-500/40 text-xs">
          <div class="font-black text-sm text-sky-300">🔍 Universal MongoDB Search (Across All Collections)</div>
          <div class="flex gap-2">
            <input id="otSearchInp" type="text" onkeydown="if(event.key==='Enter') OpsMod.runGlobalSearch()" placeholder="Search Coaching, UTR, Server, Bot, Platform, Staff, Ticket..." class="inp-3d flex-1">
            <button onclick="OpsMod.runGlobalSearch()" class="btn-3d b-blue px-4">🔍 Search</button>
          </div>
          ${searchHits.length ? `
            <div class="space-y-1.5 pt-1">
              ${searchHits.map(h => `
                <div class="row-3d py-2 flex items-center justify-between gap-2">
                  <div class="min-w-0">
                    <span class="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 font-black text-[9.5px]">${esc(h.tag)}</span>
                    <b class="text-white ml-1.5">${esc(h.title)}</b>
                    <div class="text-[10px] text-slate-400 truncate">${esc(h.sub)}</div>
                  </div>
                  <span class="font-mono text-[10px] text-slate-500">${esc(h.collection)}</span>
                </div>`).join("")}
            </div>` : ""}
        </div>

        <div class="card-3d space-y-2.5 border-purple-500/40 text-xs">
          <div class="font-black text-sm text-purple-300">⚡ Instant Owner Controls</div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button onclick="OpsMod.toggle4DPerformance()" class="btn-3d b-purple py-3">${is2D ? "🧊 Switch to 4D Ultra" : "⚡ Switch to 2D Lite"}</button>
            <button onclick="OwnerAPI.fetchLiveStats().then(() => OwnerUI.toast('🟢 Live Health Refreshed','success'))" class="btn-3d b-green py-3">🩺 Run Live Health Check</button>
            <button onclick="OpsMod.clearOwnerKeySession()" class="btn-3d b-rose py-3">🔒 Lock & Clear Key</button>
          </div>
        </div>`;
    }
  });

  // SLIDE 4: MAINTENANCE & KILL SWITCHES
  window.SlideRouter.register("maintenance_hub", {
    title: "🚧 Maintenance & Emergency Switches",
    subtitle: "Global Maintenance, Read-Only Lock, Kill Switches & Service Controls",
    headerRight() { return `<button onclick="OpsMod.reloadMaint()" class="btn-3d b-slate py-1.5 px-2.5 text-xs">🔄</button>`; },
    render() {
      if (needKey) return window.OwnerModAuth.renderKeyCard("OpsMod.reloadMaint()");
      const m = maint || {};
      const sw = m.serviceSwitches || {};
      return `
        <div class="card-3d space-y-3 border-rose-500/50 text-xs">
          <div class="font-black text-sm text-rose-400">🛡️ Critical Emergency Kill Switches (2-Step Confirmation Required)</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div class="row-3d flex items-center justify-between gap-2">
              <div><b class="text-white">🚧 Global Maintenance Mode</b><div class="text-[10px] text-slate-400">Pause all student portals</div></div>
              <div onclick="OpsMod.toggleCriticalSwitch('globalMaintenance','Global Maintenance Mode')" class="sw-3d ${m.globalMaintenance ? "on" : ""}" style="${m.globalMaintenance ? "background:linear-gradient(180deg,#f43f5e,#be123c);" : ""}"></div>
            </div>
            <div class="row-3d flex items-center justify-between gap-2">
              <div><b class="text-white">🔒 Emergency Read-Only Lock</b><div class="text-[10px] text-slate-400">Freeze all write operations</div></div>
              <div onclick="OpsMod.toggleCriticalSwitch('readOnlyLock','Emergency Read-Only Lock')" class="sw-3d ${m.readOnlyLock ? "on" : ""}" style="${m.readOnlyLock ? "background:linear-gradient(180deg,#f43f5e,#be123c);" : ""}"></div>
            </div>
            <div class="row-3d flex items-center justify-between gap-2">
              <div><b class="text-white">🤖 AI Kill Switch</b><div class="text-[10px] text-slate-400">Stop all AI automations</div></div>
              <div onclick="OpsMod.toggleCriticalSwitch('aiKillSwitch','AI Kill Switch')" class="sw-3d ${m.aiKillSwitch ? "on" : ""}" style="${m.aiKillSwitch ? "background:linear-gradient(180deg,#f43f5e,#be123c);" : ""}"></div>
            </div>
            <div class="row-3d flex items-center justify-between gap-2">
              <div><b class="text-white">🧊 Deployment Freeze</b><div class="text-[10px] text-slate-400">Block production releases</div></div>
              <div onclick="OpsMod.toggleCriticalSwitch('deployFreeze','Deployment Freeze')" class="sw-3d ${m.deployFreeze ? "on" : ""}" style="${m.deployFreeze ? "background:linear-gradient(180deg,#f43f5e,#be123c);" : ""}"></div>
            </div>
          </div>
        </div>

        <div class="card-3d space-y-2.5 border-indigo-500/40 text-xs">
          <div class="font-black text-sm text-indigo-300">🎛️ Per-Service Live Feature Switches</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            ${SERVICE_SWITCHES.map(s => `
              <div class="row-3d flex items-center justify-between gap-2">
                <b class="text-white">${esc(s.label)}</b>
                <div onclick="OpsMod.toggleServiceSwitch('${esc(s.key)}')" class="sw-3d ${sw[s.key] !== false ? "on" : ""}"></div>
              </div>`).join("")}
          </div>
        </div>

        <div class="card-3d space-y-2.5 border-amber-500/40 text-xs">
          <div class="font-black text-sm text-amber-300">📢 Custom Maintenance Screen & Global Broadcast Notice</div>
          <input id="mntTitle" type="text" value="${esc(m.maintenanceTitle || "")}" placeholder="Maintenance Title" class="inp-3d">
          <textarea id="mntMsg" rows="2" placeholder="Maintenance Message shown to users..." class="inp-3d">${esc(m.maintenanceMessage || "")}</textarea>
          <input id="mntBroad" type="text" value="${esc(m.broadcastNotice || "")}" placeholder="Top Live Broadcast Banner Text..." class="inp-3d">
          <label class="flex items-center gap-2 font-bold text-amber-300 cursor-pointer"><input id="mntBroadEn" type="checkbox" ${m.broadcastEnabled ? "checked" : ""} class="w-4 h-4 accent-amber-500"><span>Show Broadcast Banner Live</span></label>
          <button onclick="OpsMod.saveMaintMessages()" class="btn-3d b-green w-full py-2.5">💾 Save Maintenance & Notice to MongoDB</button>
        </div>`;
    },
    onMount() { if (!loaded.maint) loadMaint(); }
  });

  window.OwnerOS.registerFolder({
    id: "staff_rbac", name: "Admin & Staff", subtitle: "RBAC Roles & Scopes", icon: "👮", color: "indigo", order: 12,
    badge: () => (badges.staff !== null ? `${badges.staff} Team` : null),
    open: () => window.SlideRouter.open("staff_rbac_hub")
  });
  window.OwnerOS.registerFolder({
    id: "support_desk", name: "Support Desk", subtitle: "Tickets & Replies", icon: "🆘", color: "rose", order: 13,
    badge: () => (badges.tickets !== null && badges.tickets > 0 ? `${badges.tickets} Open` : null),
    open: () => window.SlideRouter.open("support_desk_hub")
  });
  window.OwnerOS.registerFolder({
    id: "adv_owner_tools", name: "Owner Tools", subtitle: "Search, 4D & Control", icon: "🧰", color: "blue", order: 14,
    open: () => window.SlideRouter.open("owner_tools_hub")
  });
  window.OwnerOS.registerFolder({
    id: "maintenance_ctrl", name: "Maintenance", subtitle: "Switches & Kill Gate", icon: "🚧", color: "amber", order: 16,
    badge: () => (badges.maintOn ? "ACTIVE" : null),
    open: () => window.SlideRouter.open("maintenance_hub")
  });

  fetchSummary();
})();
