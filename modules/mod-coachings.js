// =========================================================================
// MODULE 01: ALL COACHINGS (modules/mod-coachings.js)
// Auto-Spawns "🏫 All Coachings" 3D/4D Folder on Dashboard
// 100% Real MongoDB Persistence via Render Backend (/api/coachings)
// =========================================================================
(function registerAllCoachingsModule() {
  const esc = window.OwnerUI.esc;

  let coachings = [];
  let loadedOnce = false;
  let needsOwnerKey = false;
  let listSearch = "";
  let listFilter = "all";
  let detailTab = "courses"; // courses | links | switches
  let summaryCount = null;

  const SWITCH_DEFS = [
    { key: "maintenance", label: "🚧 Maintenance Mode", sub: "Student portal pause karein", danger: true },
    { key: "allowSignups", label: "📝 New Student Signups", sub: "Naye registration allow karein", danger: false },
    { key: "demoEnabled", label: "🎁 Subject-Wise Demo", sub: "Free preview classes enable", danger: false },
    { key: "utrCheckout", label: "💳 UTR / UPI Checkout", sub: "Paid batch enrollment active", danger: false },
    { key: "pdfDownload", label: "📄 PDF Notes Download", sub: "Offline notes save allow", danger: false },
    { key: "screenshotGuard", label: "🛡️ Screenshot / Record Guard", sub: "App screen capture block", danger: false },
    { key: "vpnBlocker", label: "🚫 VPN Blocker", sub: "Active VPN par stream block", danger: false },
    { key: "noticeBanner", label: "📢 Top Notice Banner", sub: "Home announcement ticker ON", danger: false }
  ];

  function findCoaching(cid) {
    return coachings.find(c => String(c.id) === String(cid) || String(c.slug) === String(cid)) || null;
  }

  function updateSummaryCount() {
    summaryCount = coachings.length;
    window.DesktopHome?.renderFoldersGrid?.();
  }

  async function fetchSummaryBadge() {
    const base = window.OwnerAPI.getNodes().ownerCore;
    if (!base) return;
    try {
      const r = await fetch(`${base}/api/coachings/summary?_t=${Date.now()}`, { cache: "no-store" });
      if (r.ok) {
        const d = await r.json();
        if (d && d.ok) {
          summaryCount = Number(d.total || 0);
          window.DesktopHome?.renderFoldersGrid?.();
        }
      }
    } catch {}
  }

  async function loadCoachings(silent = false) {
    if (!window.OwnerAPI.getOwnerKey()) {
      needsOwnerKey = true;
      loadedOnce = true;
      window.SlideRouter.refresh();
      return false;
    }
    const r = await window.OwnerAPI.coreApi("/api/coachings", "GET");
    loadedOnce = true;
    if (!r.ok) {
      if (r.status === 401) {
        needsOwnerKey = true;
        if (!silent) window.OwnerUI.toast("🔐 OWNER_MASTER_KEY enter karein (401)", "warning");
      } else if (!silent) {
        window.OwnerUI.toast(`❌ Load failed: ${(r.data && r.data.message) || "HTTP " + r.status}`, "error");
      }
      window.SlideRouter.refresh();
      return false;
    }
    needsOwnerKey = false;
    coachings = Array.isArray(r.data.coachings) ? r.data.coachings : [];
    updateSummaryCount();
    window.SlideRouter.refresh();
    return true;
  }

  function renderOwnerKeyPrompt() {
    return `
      <div class="card-3d space-y-3 border-amber-500/50 text-xs">
        <div class="flex items-center gap-2.5">
          <span class="text-2xl">🔐</span>
          <div>
            <div class="font-black text-sm text-amber-300">Owner Key Required (1-Time Unlock)</div>
            <div class="text-[11px] text-slate-300 font-semibold">MongoDB se live Coachings load aur save karne ke liye Render wala <b>OWNER_MASTER_KEY</b> ek baar daalein.</div>
          </div>
        </div>
        <div class="flex gap-2">
          <input id="cgUnlockKeyInp" type="password" placeholder="Enter OWNER_MASTER_KEY..." onkeydown="if(event.key==='Enter') CoachingsMod.unlockWithKey()" class="inp-3d flex-1">
          <button onclick="CoachingsMod.unlockWithKey()" class="btn-3d b-green px-4 shrink-0">🔓 Unlock</button>
        </div>
      </div>`;
  }

  function renderListRows() {
    const filtered = coachings.filter(c => {
      if (listFilter !== "all" && c.status !== listFilter) return false;
      if (listSearch && !`${c.name} ${c.slug} ${c.category} ${c.portalUrl || ""}`.toLowerCase().includes(listSearch)) return false;
      return true;
    });

    if (!filtered.length) {
      return `
        <div class="card-3d text-center py-10 space-y-3 border-sky-500/30">
          <div class="text-4xl">🏫</div>
          <div class="font-black text-sm text-white">${coachings.length ? "Is search/filter mein koi coaching nahi mili." : "MongoDB mein abhi koi Coaching save nahi hai"}</div>
          <div class="text-xs text-slate-400 font-semibold max-w-md mx-auto">
            Nayi coaching add karein ya 1-click mein apna <b>RWA Sky Portal</b> MongoDB mein create karein.
          </div>
          <div class="flex flex-wrap justify-center gap-2.5 pt-1">
            <button onclick="SlideRouter.open('coaching_form', { mode: 'create' })" class="btn-3d b-blue py-2.5 px-4 text-xs">➕ Add New Coaching</button>
            ${!coachings.length ? `<button onclick="CoachingsMod.quickAddRwaPreset()" class="btn-3d b-green py-2.5 px-4 text-xs">⚡ Quick Add RWA Sky</button>` : ""}
          </div>
        </div>`;
    }

    return `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        ${filtered.map(c => {
          const isMaint = c.status === "maintenance";
          const stCls = isMaint ? "bg-rose-500/20 text-rose-300" : (c.status === "draft" ? "bg-amber-500/20 text-amber-300" : "bg-emerald-500/20 text-emerald-300");
          const crsCount = Array.isArray(c.courses) ? c.courses.length : 0;
          const pingBadge = c.lastPing
            ? (c.lastPing.ok ? `<span class="text-emerald-400">🟢 ${c.lastPing.ms}ms</span>` : `<span class="text-rose-400">🔴 Fail</span>`)
            : `<span class="text-slate-500">Tap to open</span>`;

          return `
            <div onclick="SlideRouter.open('coaching_detail', { coachingId: '${esc(c.id)}' })" class="card-3d cursor-pointer space-y-3 border-blue-500/40 hover:border-sky-400 transition">
              <div class="flex items-start justify-between gap-2.5">
                <div class="flex items-center gap-3 min-w-0">
                  <div class="ico-4d g-${esc(c.color || "blue")}" style="width:50px;height:50px;font-size:24px;border-radius:15px;">${esc(c.icon || "🏫")}</div>
                  <div class="min-w-0">
                    <div class="font-black text-base text-white truncate">${esc(c.name)}</div>
                    <div class="text-[11px] text-sky-300 font-bold truncate">${esc(c.category || "Coaching")} • <span class="font-mono text-slate-400">/${esc(c.slug)}</span></div>
                  </div>
                </div>
                <span class="px-2.5 py-0.5 rounded-full text-[10px] font-black shrink-0 ${stCls}">${esc(String(c.status || "live").toUpperCase())}</span>
              </div>

              ${c.portalUrl ? `<div class="text-[11px] font-mono text-sky-400 truncate bg-[#071022] px-2.5 py-1.5 rounded-xl border border-slate-800">${esc(c.portalUrl)}</div>` : ""}

              <div class="grid grid-cols-3 gap-2 text-center text-xs">
                <div class="row-3d py-2"><div class="text-[9.5px] text-slate-400 font-bold">COURSES</div><b class="text-sky-400">${crsCount}</b></div>
                <div class="row-3d py-2"><div class="text-[9.5px] text-slate-400 font-bold">STUDENTS</div><b class="text-indigo-300">${Number(c.studentsCount || 0).toLocaleString("en-IN")}</b></div>
                <div class="row-3d py-2"><div class="text-[9.5px] text-slate-400 font-bold">REVENUE</div><b class="text-emerald-400">₹${Number(c.revenue || 0).toLocaleString("en-IN")}</b></div>
              </div>

              <div class="flex items-center justify-between text-[11px] font-bold pt-1 border-t border-slate-800/80">
                <span>${pingBadge}</span>
                <span class="text-sky-300">Open Workspace →</span>
              </div>
            </div>`;
        }).join("")}
      </div>`;
  }

  window.CoachingsMod = {
    async unlockWithKey() {
      const k = (document.getElementById("cgUnlockKeyInp")?.value || "").trim();
      if (!k) return window.OwnerUI.toast("OWNER_MASTER_KEY daalein!", "warning");
      window.OwnerAPI.setOwnerKey(k);
      window.OwnerUI.toast("🔄 Connecting to MongoDB...", "info");
      const ok = await loadCoachings(false);
      if (ok) {
        window.OwnerUI.toast("🟢 Connected to MongoDB!", "success");
        window.OwnerAPI.fetchLiveStats();
      }
    },

    async refreshList() {
      window.OwnerUI.toast("🔄 Syncing from MongoDB...", "info");
      await loadCoachings(false);
      window.OwnerAPI.fetchLiveStats();
    },

    setFilter(f) {
      listFilter = f;
      window.SlideRouter.refresh();
    },

    setSearch(q) {
      listSearch = String(q || "").trim().toLowerCase();
      const box = document.getElementById("cgListContainer");
      if (box) box.innerHTML = renderListRows();
    },

    setDetailTab(t) {
      detailTab = t;
      window.SlideRouter.refresh();
    },

    async quickAddRwaPreset() {
      window.OwnerUI.toast("⚡ Creating RWA Sky Portal in MongoDB...", "info");
      const payload = {
        id: "rwa",
        slug: "rwa",
        name: "RWA Sky Portal",
        category: "SSC / Police / State Exams",
        icon: "🏫",
        color: "blue",
        portalUrl: "https://rwa.godarark224.workers.dev",
        apiUrl: "https://rwa.godarark224.workers.dev/edge/api/v1/sky/health",
        vaultUrl: "https://rwa-vault-api.uploder122.workers.dev",
        shareUrl: "https://t.me/rwa_sky_official",
        studentsCount: 0,
        revenue: 0,
        courses: [
          {
            id: "647",
            title: "SSC GD भर्ती 2027 (वीर बैच)",
            server: "RWA Main",
            mode: "demo",
            price: 499,
            validityDays: 365,
            demoCount: 5,
            demoScope: "specific_subjects",
            subjects: [
              { id: "sub_math", name: "Mathematics (Ganit)", videos: 42, pdfs: 40, demo: true, demoCount: 3 },
              { id: "sub_reas", name: "Reasoning", videos: 35, pdfs: 34, demo: true, demoCount: 2 },
              { id: "sub_gk", name: "GK / GS Special", videos: 50, pdfs: 48, demo: false, demoCount: 0 }
            ]
          }
        ]
      };
      const r = await window.OwnerAPI.coreApi("/api/coachings", "POST", payload);
      if (!r.ok) return window.OwnerUI.toast(`❌ ${(r.data && r.data.message) || "Save failed"}`, "error");
      await loadCoachings(true);
      window.OwnerAPI.fetchLiveStats();
      window.OwnerUI.toast("🏫 RWA Sky Portal Saved to MongoDB!", "success");
    },

    async saveCoachingForm(editId = "") {
      const name = (document.getElementById("cfName")?.value || "").trim();
      const slug = (document.getElementById("cfSlug")?.value || "").trim().toLowerCase();
      const category = (document.getElementById("cfCat")?.value || "Competitive Exams").trim();
      const icon = (document.getElementById("cfIcon")?.value || "🏫").trim() || "🏫";
      const color = document.getElementById("cfColor")?.value || "blue";
      const portalUrl = (document.getElementById("cfPortalUrl")?.value || "").trim();
      const apiUrl = (document.getElementById("cfApiUrl")?.value || "").trim();
      const vaultUrl = (document.getElementById("cfVaultUrl")?.value || "").trim();
      const shareUrl = (document.getElementById("cfShareUrl")?.value || "").trim();
      const notes = (document.getElementById("cfNotes")?.value || "").trim();

      if (!name) return window.OwnerUI.toast("Coaching Name required hai!", "warning");

      const payload = { name, slug, category, icon, color, portalUrl, apiUrl, vaultUrl, shareUrl, notes };
      if (editId) payload.id = editId;

      window.OwnerUI.toast("💾 Saving to MongoDB...", "info");
      const r = await window.OwnerAPI.coreApi("/api/coachings", "POST", payload);
      if (!r.ok) {
        return window.OwnerUI.toast(`❌ ${(r.data && r.data.message) || "Save failed"}`, "error");
      }
      const saved = r.data.coaching;
      const idx = coachings.findIndex(x => x.id === saved.id);
      if (idx >= 0) coachings[idx] = saved;
      else coachings.unshift(saved);
      updateSummaryCount();
      window.OwnerAPI.fetchLiveStats();
      window.OwnerUI.toast(`✅ "${saved.name}" Saved in MongoDB!`, "success");
      window.SlideRouter.replace("coaching_detail", { coachingId: saved.id });
    },

    async savePortalLinks(cid) {
      const payload = {
        portalUrl: (document.getElementById("cdPortalUrl")?.value || "").trim(),
        apiUrl: (document.getElementById("cdApiUrl")?.value || "").trim(),
        vaultUrl: (document.getElementById("cdVaultUrl")?.value || "").trim(),
        shareUrl: (document.getElementById("cdShareUrl")?.value || "").trim(),
        telegramUrl: (document.getElementById("cdTgUrl")?.value || "").trim(),
        whatsappUrl: (document.getElementById("cdWaUrl")?.value || "").trim(),
        notes: (document.getElementById("cdNotes")?.value || "").trim()
      };
      const r = await window.OwnerAPI.coreApi(`/api/coachings/${encodeURIComponent(cid)}`, "PATCH", payload);
      if (!r.ok) return window.OwnerUI.toast(`❌ ${(r.data && r.data.message) || "Save failed"}`, "error");
      const idx = coachings.findIndex(x => x.id === cid);
      if (idx >= 0) coachings[idx] = r.data.coaching;
      window.OwnerUI.toast("💾 Links & Share URL Saved to MongoDB!", "success");
      window.SlideRouter.refresh();
    },

    async pingCoaching(cid) {
      window.OwnerUI.toast("⚡ Pinging Coaching Portal from Render...", "info");
      const r = await window.OwnerAPI.coreApi(`/api/coachings/${encodeURIComponent(cid)}/ping`, "POST", {});
      if (!r.ok) return window.OwnerUI.toast(`❌ ${(r.data && r.data.message) || "Ping failed"}`, "error");
      const idx = coachings.findIndex(x => x.id === cid);
      if (idx >= 0 && r.data.coaching) coachings[idx] = r.data.coaching;
      const p = r.data.ping;
      window.OwnerUI.toast(p.ok ? `🟢 Online: HTTP ${p.status} (${p.ms}ms)` : `🔴 Unreachable (${p.error || p.status})`, p.ok ? "success" : "error");
      window.SlideRouter.refresh();
    },

    toggleSwitch(cid, swKey, swLabel, isDanger) {
      const c = findCoaching(cid);
      if (!c) return;
      const curVal = Boolean((c.switches || {})[swKey]);
      const nextVal = !curVal;

      const applySwitch = async () => {
        const nextSwitches = { ...(c.switches || {}), [swKey]: nextVal };
        const r = await window.OwnerAPI.coreApi(`/api/coachings/${encodeURIComponent(cid)}`, "PATCH", { switches: nextSwitches });
        if (!r.ok) return window.OwnerUI.toast(`❌ ${(r.data && r.data.message) || "Update failed"}`, "error");
        const idx = coachings.findIndex(x => x.id === cid);
        if (idx >= 0) coachings[idx] = r.data.coaching;
        window.OwnerUI.toast(`${swLabel}: ${nextVal ? "ON" : "OFF"} (Saved)`, nextVal && isDanger ? "warning" : "success");
        window.SlideRouter.refresh();
      };

      if (isDanger) {
        window.OwnerUI.confirmAction({
          title: `${nextVal ? "Enable" : "Disable"} ${swLabel}?`,
          message: `Coaching "${c.name}" ka status turant ${nextVal ? "MAINTENANCE" : "LIVE"} par switch ho jayega.`,
          confirmLabel: nextVal ? "🚧 Yes, Enable Maintenance" : "🟢 Yes, Go Live",
          danger: nextVal,
          onConfirm: applySwitch
        });
      } else {
        applySwitch();
      }
    },

    deleteCoaching(cid) {
      const c = findCoaching(cid);
      if (!c) return;
      window.OwnerUI.confirmAction({
        title: `Delete "${c.name}" Permanently?`,
        message: "Yeh coaching aur iske saare courses MongoDB se permanently delete ho jayenge.",
        confirmLabel: "🗑 Yes, Delete",
        danger: true,
        onConfirm: async () => {
          const r = await window.OwnerAPI.coreApi(`/api/coachings/${encodeURIComponent(cid)}`, "DELETE");
          if (!r.ok) return window.OwnerUI.toast(`❌ ${(r.data && r.data.message) || "Delete failed"}`, "error");
          coachings = coachings.filter(x => x.id !== cid);
          updateSummaryCount();
          window.OwnerAPI.fetchLiveStats();
          window.OwnerUI.toast(`🗑 "${c.name}" Deleted from MongoDB`, "info");
          window.SlideRouter.back();
        }
      });
    },

    async addQuickCourse(cid) {
      const title = (document.getElementById("ncTitle")?.value || "").trim();
      const id = (document.getElementById("ncId")?.value || "").trim();
      const mode = document.getElementById("ncMode")?.value || "demo";
      const price = Number(document.getElementById("ncPrice")?.value || 0);
      if (!title) return window.OwnerUI.toast("Course Title required hai!", "warning");

      const payload = { id: id || undefined, title, mode, price: mode === "free" ? 0 : price, demoCount: 3, demoScope: "specific_subjects", subjects: [] };
      const r = await window.OwnerAPI.coreApi(`/api/coachings/${encodeURIComponent(cid)}/courses`, "POST", payload);
      if (!r.ok) return window.OwnerUI.toast(`❌ ${(r.data && r.data.message) || "Failed"}`, "error");
      const idx = coachings.findIndex(x => x.id === cid);
      if (idx >= 0) coachings[idx] = r.data.coaching;
      window.OwnerAPI.fetchLiveStats();
      window.OwnerUI.toast(`🎓 Course "${title}" Saved in MongoDB!`, "success");
      window.SlideRouter.refresh();
    },

    async saveCourseDetail(cid, courseId) {
      const c = findCoaching(cid);
      const cr = c && (c.courses || []).find(x => String(x.id) === String(courseId));
      if (!cr) return;

      const mode = document.getElementById("edCrsMode")?.value || cr.mode;
      const payload = {
        id: cr.id,
        title: (document.getElementById("edCrsTitle")?.value || cr.title).trim(),
        server: (document.getElementById("edCrsServer")?.value || cr.server || c.name).trim(),
        mode,
        price: mode === "free" ? 0 : Math.max(0, Number(document.getElementById("edCrsPrice")?.value || 0)),
        validityDays: Math.max(1, Number(document.getElementById("edCrsVal")?.value || 365)),
        demoCount: Math.max(0, Number(document.getElementById("edCrsDemoCnt")?.value || 3)),
        demoScope: document.getElementById("edCrsDemoScope")?.value || "specific_subjects",
        subjects: cr.subjects || []
      };
      const r = await window.OwnerAPI.coreApi(`/api/coachings/${encodeURIComponent(cid)}/courses`, "POST", payload);
      if (!r.ok) return window.OwnerUI.toast(`❌ ${(r.data && r.data.message) || "Save failed"}`, "error");
      const idx = coachings.findIndex(x => x.id === cid);
      if (idx >= 0) coachings[idx] = r.data.coaching;
      window.OwnerUI.toast("💾 Course Settings Saved to MongoDB!", "success");
      window.SlideRouter.refresh();
    },

    async addSubject(cid, courseId) {
      const c = findCoaching(cid);
      const cr = c && (c.courses || []).find(x => String(x.id) === String(courseId));
      if (!cr) return;
      const name = (document.getElementById("newSubName")?.value || "").trim();
      const videos = Math.max(0, Number(document.getElementById("newSubVid")?.value || 0));
      const pdfs = Math.max(0, Number(document.getElementById("newSubPdf")?.value || 0));
      const demoCount = Math.max(0, Number(document.getElementById("newSubDemo")?.value || 2));
      if (!name) return window.OwnerUI.toast("Subject Name daalein!", "warning");

      const nextSubjects = [
        ...(cr.subjects || []),
        { id: "sub_" + Date.now().toString(36).slice(-4), name, videos, pdfs, demo: demoCount > 0, demoCount }
      ];
      const r = await window.OwnerAPI.coreApi(`/api/coachings/${encodeURIComponent(cid)}/courses`, "POST", { ...cr, subjects: nextSubjects });
      if (!r.ok) return window.OwnerUI.toast(`❌ ${(r.data && r.data.message) || "Failed"}`, "error");
      const idx = coachings.findIndex(x => x.id === cid);
      if (idx >= 0) coachings[idx] = r.data.coaching;
      window.OwnerUI.toast(`📚 Subject "${name}" Added!`, "success");
      window.SlideRouter.refresh();
    },

    async toggleSubjectDemo(cid, courseId, subId) {
      const c = findCoaching(cid);
      const cr = c && (c.courses || []).find(x => String(x.id) === String(courseId));
      if (!cr) return;
      const nextSubjects = (cr.subjects || []).map(s => {
        if (s.id !== subId) return s;
        const nextDemo = !s.demo;
        return { ...s, demo: nextDemo, demoCount: nextDemo ? (s.demoCount || 2) : 0 };
      });
      const r = await window.OwnerAPI.coreApi(`/api/coachings/${encodeURIComponent(cid)}/courses`, "POST", { ...cr, subjects: nextSubjects });
      if (!r.ok) return window.OwnerUI.toast("❌ Update failed", "error");
      const idx = coachings.findIndex(x => x.id === cid);
      if (idx >= 0) coachings[idx] = r.data.coaching;
      window.SlideRouter.refresh();
    },

    async deleteSubject(cid, courseId, subId) {
      const c = findCoaching(cid);
      const cr = c && (c.courses || []).find(x => String(x.id) === String(courseId));
      if (!cr) return;
      const nextSubjects = (cr.subjects || []).filter(s => s.id !== subId);
      const r = await window.OwnerAPI.coreApi(`/api/coachings/${encodeURIComponent(cid)}/courses`, "POST", { ...cr, subjects: nextSubjects });
      if (!r.ok) return window.OwnerUI.toast("❌ Delete failed", "error");
      const idx = coachings.findIndex(x => x.id === cid);
      if (idx >= 0) coachings[idx] = r.data.coaching;
      window.SlideRouter.refresh();
    },

    deleteCourse(cid, courseId, title) {
      window.OwnerUI.confirmAction({
        title: `Delete Course "${title}"?`,
        message: "Course aur uske saare subjects MongoDB se delete ho jayenge.",
        confirmLabel: "🗑 Yes, Delete",
        danger: true,
        onConfirm: async () => {
          const r = await window.OwnerAPI.coreApi(`/api/coachings/${encodeURIComponent(cid)}/courses/${encodeURIComponent(courseId)}`, "DELETE");
          if (!r.ok) return window.OwnerUI.toast("❌ Delete failed", "error");
          const idx = coachings.findIndex(x => x.id === cid);
          if (idx >= 0) coachings[idx] = r.data.coaching;
          window.OwnerAPI.fetchLiveStats();
          window.OwnerUI.toast("🗑 Course Deleted", "info");
          window.SlideRouter.back();
        }
      });
    }
  };

  // ==================== SLIDE 1: ALL COACHINGS LIST ====================
  window.SlideRouter.register("coachings_list", {
    title: "🏫 All Coachings",
    subtitle: "Module 01 • MongoDB Live Multi-Coaching Control",
    headerRight() {
      return `
        <button onclick="CoachingsMod.refreshList()" class="btn-3d b-slate py-1.5 px-2.5 text-xs" title="Refresh">🔄</button>
        <button onclick="SlideRouter.open('coaching_form', { mode: 'create' })" class="btn-3d b-green py-1.5 px-3 text-xs">➕ Add</button>
      `;
    },
    render() {
      if (needsOwnerKey) return renderOwnerKeyPrompt();
      const liveCnt = coachings.filter(c => c.status === "live").length;
      const maintCnt = coachings.filter(c => c.status === "maintenance").length;

      return `
        <div class="card-3d space-y-3 border-sky-500/40">
          <input type="text" value="${esc(listSearch)}" oninput="CoachingsMod.setSearch(this.value)" placeholder="🔍 Search coaching name, slug, exam ya URL..." class="inp-3d">
          <div class="flex gap-2 overflow-x-auto pb-1">
            <button onclick="CoachingsMod.setFilter('all')" class="chip-3d ${listFilter === "all" ? "active" : ""}">All (${coachings.length})</button>
            <button onclick="CoachingsMod.setFilter('live')" class="chip-3d ${listFilter === "live" ? "active" : ""}">🟢 Live (${liveCnt})</button>
            <button onclick="CoachingsMod.setFilter('maintenance')" class="chip-3d ${listFilter === "maintenance" ? "active" : ""}">🚧 Maintenance (${maintCnt})</button>
          </div>
        </div>
        <div id="cgListContainer">${renderListRows()}</div>
      `;
    },
    onMount() {
      if (!loadedOnce) loadCoachings(true);
    }
  });

  // ==================== SLIDE 2: ADD / EDIT COACHING FORM ====================
  window.SlideRouter.register("coaching_form", {
    title(p) { return p && p.editId ? "✏️ Edit Coaching" : "➕ Add New Coaching"; },
    subtitle: "Saved Directly to MongoDB (coachings collection)",
    render(p) {
      if (needsOwnerKey) return renderOwnerKeyPrompt();
      const c = p && p.editId ? findCoaching(p.editId) : null;
      return `
        <div class="card-3d space-y-3.5 border-blue-500/40 text-xs">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label class="font-bold text-sky-300">Coaching Name *</label><input id="cfName" type="text" value="${esc(c ? c.name : "")}" placeholder="e.g. RWA Sky Portal" class="inp-3d mt-1"></div>
            <div><label class="font-bold text-slate-300">Unique Slug (auto if blank)</label><input id="cfSlug" type="text" value="${esc(c ? c.slug : "")}" placeholder="e.g. rwa" class="inp-3d mt-1 font-mono" ${c ? "readonly" : ""}></div>
            <div><label class="font-bold text-slate-300">Exam Category</label><input id="cfCat" type="text" value="${esc(c ? c.category : "SSC / Police / State Exams")}" class="inp-3d mt-1"></div>
            <div class="grid grid-cols-2 gap-2">
              <div><label class="font-bold text-slate-300">Emoji Icon</label><input id="cfIcon" type="text" value="${esc(c ? c.icon : "🏫")}" class="inp-3d mt-1"></div>
              <div>
                <label class="font-bold text-slate-300">3D Color</label>
                <select id="cfColor" class="inp-3d mt-1">
                  ${["blue", "indigo", "green", "amber", "cyan", "purple", "rose", "teal"].map(col => `<option value="${col}" ${(c ? c.color : "blue") === col ? "selected" : ""}>${col.toUpperCase()}</option>`).join("")}
                </select>
              </div>
            </div>
            <div><label class="font-bold text-emerald-300">Portal Website URL (HTTPS)</label><input id="cfPortalUrl" type="text" value="${esc(c ? c.portalUrl : "")}" placeholder="https://..." class="inp-3d mt-1 font-mono"></div>
            <div><label class="font-bold text-sky-300">Backend / Edge API URL (HTTPS)</label><input id="cfApiUrl" type="text" value="${esc(c ? c.apiUrl : "")}" placeholder="https://.../health" class="inp-3d mt-1 font-mono"></div>
            <div><label class="font-bold text-amber-300">Cloudflare Course Vault URL</label><input id="cfVaultUrl" type="text" value="${esc(c ? c.vaultUrl : "")}" placeholder="https://..." class="inp-3d mt-1 font-mono"></div>
            <div><label class="font-bold text-cyan-300">Direct App Share / Telegram URL</label><input id="cfShareUrl" type="text" value="${esc(c ? c.shareUrl : "")}" placeholder="https://t.me/..." class="inp-3d mt-1 font-mono"></div>
            <div class="sm:col-span-2"><label class="font-bold text-slate-300">Notes (Optional)</label><textarea id="cfNotes" rows="2" class="inp-3d mt-1">${esc(c ? c.notes : "")}</textarea></div>
          </div>
          <button onclick="CoachingsMod.saveCoachingForm('${esc(c ? c.id : "")}')" class="btn-3d b-green w-full py-3 text-sm">💾 Save Coaching to MongoDB</button>
        </div>`;
    }
  });

  // ==================== SLIDE 3: SINGLE COACHING WORKSPACE ====================
  window.SlideRouter.register("coaching_detail", {
    title(p) {
      const c = findCoaching(p.coachingId);
      return c ? `${c.icon || "🏫"} ${c.name}` : "Coaching Workspace";
    },
    subtitle: "Full-Screen Single Coaching Command Center",
    headerRight(p) {
      return `
        <button onclick="CoachingsMod.pingCoaching('${esc(p.coachingId)}')" class="btn-3d b-amber py-1.5 px-2.5 text-xs" title="Live Ping">⚡</button>
        <button onclick="SlideRouter.open('coaching_form', { editId: '${esc(p.coachingId)}' })" class="btn-3d b-blue py-1.5 px-2.5 text-xs" title="Edit">✏️</button>
      `;
    },
    render(p) {
      if (needsOwnerKey) return renderOwnerKeyPrompt();
      const c = findCoaching(p.coachingId);
      if (!c) return `<div class="card-3d text-center py-10 text-rose-400 font-bold">Coaching nahi mili.</div>`;

      const courses = Array.isArray(c.courses) ? c.courses : [];
      const sw = c.switches || {};
      const isMaint = c.status === "maintenance";

      let tabBody = "";
      if (detailTab === "courses") {
        tabBody = `
          <div class="card-3d space-y-3 border-indigo-500/40 text-xs">
            <div class="font-black text-sm text-indigo-300">➕ Add Course / Batch to ${esc(c.name)}</div>
            <div class="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input id="ncTitle" type="text" placeholder="Course Title *" class="inp-3d sm:col-span-2">
              <input id="ncId" type="text" placeholder="Batch ID (Optional)" class="inp-3d font-mono">
              <select id="ncMode" class="inp-3d">
                <option value="demo">🎁 Demo + Paid</option>
                <option value="free">🆓 Free</option>
                <option value="paid">🔒 Full Paid</option>
              </select>
            </div>
            <div class="flex gap-2">
              <input id="ncPrice" type="number" value="499" placeholder="Price ₹" class="inp-3d w-36">
              <button onclick="CoachingsMod.addQuickCourse('${esc(c.id)}')" class="btn-3d b-green flex-1 py-2.5">➕ Add Course to MongoDB</button>
            </div>
          </div>

          <div class="space-y-2.5">
            ${courses.length ? courses.map(cr => `
              <div onclick="SlideRouter.open('coaching_course_detail', { coachingId: '${esc(c.id)}', courseId: '${esc(cr.id)}' })" class="row-3d cursor-pointer flex items-center justify-between gap-3 hover:border-sky-400 transition">
                <div class="min-w-0 flex-1 space-y-1">
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="font-black text-sm text-white truncate">${esc(cr.title)}</span>
                    <span class="px-2 py-0.5 rounded-full text-[9.5px] font-black ${cr.mode === "free" ? "bg-emerald-500/20 text-emerald-300" : (cr.mode === "demo" ? "bg-amber-400/20 text-amber-300" : "bg-rose-500/20 text-rose-300")}">
                      ${esc(String(cr.mode).toUpperCase())} ${cr.price > 0 ? `• ₹${cr.price}` : ""}
                    </span>
                  </div>
                  <div class="text-[11px] text-slate-400 font-bold">
                    ID: <span class="font-mono text-sky-300">#${esc(cr.id)}</span> • 📚 ${(cr.subjects || []).length} Subjects • 🎁 ${(cr.subjects || []).filter(s => s.demo).length} Demo Active
                  </div>
                </div>
                <span class="btn-3d b-blue py-1.5 px-3 text-[11px] shrink-0">Demo / Edit →</span>
              </div>`).join("") : `<div class="card-3d text-center py-8 text-xs text-slate-400 font-bold">Abhi is coaching mein koi course nahi hai — upar se pehla batch add karein.</div>`}
          </div>`;
      } else if (detailTab === "links") {
        tabBody = `
          <div class="card-3d space-y-3 border-cyan-500/40 text-xs">
            <div class="font-black text-sm text-cyan-300">🔗 Portal URLs, Vault & Direct App Share Links</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div><label class="font-bold text-emerald-300">Portal URL (HTTPS)</label><input id="cdPortalUrl" type="text" value="${esc(c.portalUrl || "")}" class="inp-3d mt-1 font-mono"></div>
              <div><label class="font-bold text-sky-300">API / Health URL (HTTPS)</label><input id="cdApiUrl" type="text" value="${esc(c.apiUrl || "")}" class="inp-3d mt-1 font-mono"></div>
              <div><label class="font-bold text-amber-300">Cloudflare Vault URL</label><input id="cdVaultUrl" type="text" value="${esc(c.vaultUrl || "")}" class="inp-3d mt-1 font-mono"></div>
              <div><label class="font-bold text-cyan-300">Direct Share / Refer URL</label><input id="cdShareUrl" type="text" value="${esc(c.shareUrl || "")}" class="inp-3d mt-1 font-mono"></div>
              <div><label class="font-bold text-sky-300">Telegram Channel URL</label><input id="cdTgUrl" type="text" value="${esc(c.telegramUrl || "")}" class="inp-3d mt-1 font-mono"></div>
              <div><label class="font-bold text-emerald-300">WhatsApp Channel URL</label><input id="cdWaUrl" type="text" value="${esc(c.whatsappUrl || "")}" class="inp-3d mt-1 font-mono"></div>
              <div class="sm:col-span-2"><label class="font-bold text-slate-300">Admin Notes</label><textarea id="cdNotes" rows="2" class="inp-3d mt-1">${esc(c.notes || "")}</textarea></div>
            </div>
            <div class="flex flex-wrap gap-2">
              <button onclick="CoachingsMod.savePortalLinks('${esc(c.id)}')" class="btn-3d b-green flex-1 py-2.5 text-xs">💾 Save Links to MongoDB</button>
              ${c.portalUrl ? `<a href="${esc(c.portalUrl)}" target="_blank" rel="noopener" class="btn-3d b-blue no-underline py-2.5 px-4 text-xs">🚀 Open Portal</a>` : ""}
            </div>
          </div>`;
      } else {
        tabBody = `
          <div class="card-3d space-y-3 border-purple-500/40 text-xs">
            <div class="font-black text-sm text-purple-300">🎛️ Coaching OS 3D Switches (MongoDB Persisted)</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              ${SWITCH_DEFS.map(s => {
                const isOn = Boolean(sw[s.key]);
                return `
                  <div class="row-3d flex items-center justify-between gap-2.5">
                    <div class="min-w-0">
                      <div class="font-black text-white">${esc(s.label)}</div>
                      <div class="text-[10px] text-slate-400">${esc(s.sub)}</div>
                    </div>
                    <div onclick="CoachingsMod.toggleSwitch('${esc(c.id)}','${esc(s.key)}','${esc(s.label)}',${s.danger ? "true" : "false"})" class="sw-3d ${isOn ? "on" : ""}" style="${isOn && s.danger ? "background:linear-gradient(180deg,#f43f5e,#be123c);border-color:#fda4af;" : ""}"></div>
                  </div>`;
              }).join("")}
            </div>
            <div class="pt-3 border-t border-slate-800 flex justify-end">
              <button onclick="CoachingsMod.deleteCoaching('${esc(c.id)}')" class="btn-3d b-rose py-2 px-4 text-xs">🗑 Delete Coaching</button>
            </div>
          </div>`;
      }

      return `
        <!-- HERO STATUS HEADER -->
        <div class="card-3d flex flex-wrap items-center justify-between gap-3 ${isMaint ? "border-rose-500/50" : "border-emerald-500/40"} text-xs">
          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="px-2.5 py-0.5 rounded-full text-[10px] font-black ${isMaint ? "bg-rose-600 text-white" : "bg-emerald-500/20 text-emerald-300"}">${isMaint ? "🚧 MAINTENANCE" : "🟢 LIVE"}</span>
              <span class="font-mono text-sky-300 font-bold">/${esc(c.slug)}</span>
              ${c.lastPing ? `<span class="text-slate-300">• Ping: <b class="${c.lastPing.ok ? "text-emerald-400" : "text-rose-400"}">${c.lastPing.ok ? `${c.lastPing.ms}ms` : "Fail"}</b></span>` : ""}
            </div>
            <div class="text-[11px] text-slate-400 font-semibold mt-1 truncate">${esc(c.portalUrl || "Portal URL set nahi hai")}</div>
          </div>
          <button onclick="CoachingsMod.toggleSwitch('${esc(c.id)}','maintenance','Maintenance Mode',true)" class="btn-3d ${isMaint ? "b-green" : "b-rose"} py-2 px-3.5 text-xs shrink-0">
            ${isMaint ? "🟢 Go Live Now" : "🚧 Maintenance"}
          </button>
        </div>

        <div class="flex gap-2 overflow-x-auto pb-1">
          <button onclick="CoachingsMod.setDetailTab('courses')" class="chip-3d ${detailTab === "courses" ? "active" : ""}">🎓 Courses & Demo (${courses.length})</button>
          <button onclick="CoachingsMod.setDetailTab('links')" class="chip-3d ${detailTab === "links" ? "active" : ""}">🔗 URLs & Share</button>
          <button onclick="CoachingsMod.setDetailTab('switches')" class="chip-3d ${detailTab === "switches" ? "active" : ""}">🎛️ Switches (8)</button>
        </div>

        ${tabBody}
      `;
    }
  });

  // ==================== SLIDE 4: FULL-SCREEN COURSE & SUBJECT-WISE DEMO EDITOR ====================
  window.SlideRouter.register("coaching_course_detail", {
    title(p) {
      const c = findCoaching(p.coachingId);
      const cr = c && (c.courses || []).find(x => String(x.id) === String(p.courseId));
      return cr ? cr.title : "Course Editor";
    },
    subtitle: "Full-Screen Course & Subject-Wise Demo Control",
    render(p) {
      const c = findCoaching(p.coachingId);
      const cr = c && (c.courses || []).find(x => String(x.id) === String(p.courseId));
      if (!c || !cr) return `<div class="card-3d text-center py-10 text-rose-400 font-bold">Course nahi mila.</div>`;

      const subs = Array.isArray(cr.subjects) ? cr.subjects : [];
      return `
        <div class="card-3d space-y-3 border-indigo-500/40 text-xs">
          <div class="font-black text-sm text-indigo-300">⚙️ Course Pricing & Demo Rules (Batch #${esc(cr.id)})</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div class="sm:col-span-2"><label class="font-bold text-slate-300">Course Title</label><input id="edCrsTitle" type="text" value="${esc(cr.title)}" class="inp-3d mt-1"></div>
            <div><label class="font-bold text-slate-300">Server Tag</label><input id="edCrsServer" type="text" value="${esc(cr.server || c.name)}" class="inp-3d mt-1"></div>
            <div>
              <label class="font-bold text-amber-300">Access Mode</label>
              <select id="edCrsMode" class="inp-3d mt-1">
                <option value="free" ${cr.mode === "free" ? "selected" : ""}>🆓 Free</option>
                <option value="demo" ${cr.mode === "demo" ? "selected" : ""}>🎁 Demo + Paid</option>
                <option value="paid" ${cr.mode === "paid" ? "selected" : ""}>🔒 Full Paid</option>
              </select>
            </div>
            <div><label class="font-bold text-emerald-300">Price (₹)</label><input id="edCrsPrice" type="number" value="${Number(cr.price || 0)}" class="inp-3d mt-1"></div>
            <div><label class="font-bold text-slate-300">Validity (Days)</label><input id="edCrsVal" type="number" value="${Number(cr.validityDays || 365)}" class="inp-3d mt-1"></div>
            <div><label class="font-bold text-sky-300">Default Demo Classes</label><input id="edCrsDemoCnt" type="number" value="${Number(cr.demoCount || 3)}" class="inp-3d mt-1"></div>
            <div>
              <label class="font-bold text-amber-300">Demo Scope</label>
              <select id="edCrsDemoScope" class="inp-3d mt-1">
                <option value="specific_subjects" ${cr.demoScope === "specific_subjects" ? "selected" : ""}>Specific Subjects Only</option>
                <option value="all_subjects" ${cr.demoScope === "all_subjects" ? "selected" : ""}>All Subjects</option>
              </select>
            </div>
          </div>
          <div class="flex gap-2">
            <button onclick="CoachingsMod.saveCourseDetail('${esc(c.id)}','${esc(cr.id)}')" class="btn-3d b-green flex-1 py-2.5 text-xs">💾 Save Course to MongoDB</button>
            <button onclick="CoachingsMod.deleteCourse('${esc(c.id)}','${esc(cr.id)}','${esc(cr.title)}')" class="btn-3d b-rose py-2.5 px-4 text-xs">🗑 Delete</button>
          </div>
        </div>

        <!-- SUBJECT-WISE DEMO MANAGER -->
        <div class="card-3d space-y-3 border-amber-500/40 text-xs">
          <div class="font-black text-sm text-amber-300">📚 Subject-Wise Demo Control (${subs.length} Subjects)</div>
          <div class="grid grid-cols-2 sm:grid-cols-5 gap-2">
            <input id="newSubName" type="text" placeholder="Subject Name *" class="inp-3d col-span-2">
            <input id="newSubVid" type="number" placeholder="Videos" value="20" class="inp-3d">
            <input id="newSubPdf" type="number" placeholder="PDFs" value="20" class="inp-3d">
            <input id="newSubDemo" type="number" placeholder="Demo #" value="2" class="inp-3d">
          </div>
          <button onclick="CoachingsMod.addSubject('${esc(c.id)}','${esc(cr.id)}')" class="btn-3d b-blue w-full py-2.5">➕ Add Subject</button>

          <div class="space-y-2 pt-1">
            ${subs.length ? subs.map(s => `
              <div class="row-3d flex items-center justify-between gap-2.5">
                <div class="min-w-0">
                  <div class="font-black text-white truncate">${esc(s.name)}</div>
                  <div class="text-[10.5px] text-slate-400">🎬 ${s.videos} Vid • 📄 ${s.pdfs} PDF • ${s.demo ? `<b class="text-emerald-400">🎁 ${s.demoCount} Demo Free</b>` : `<b class="text-slate-500">🔒 Locked</b>`}</div>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                  <div onclick="CoachingsMod.toggleSubjectDemo('${esc(c.id)}','${esc(cr.id)}','${esc(s.id)}')" class="sw-3d ${s.demo ? "on" : ""}"></div>
                  <button onclick="CoachingsMod.deleteSubject('${esc(c.id)}','${esc(cr.id)}','${esc(s.id)}')" class="btn-3d b-rose py-1 px-2 text-[10px]">🗑</button>
                </div>
              </div>`).join("") : `<div class="text-center py-4 text-slate-400">Abhi koi subject add nahi hua hai.</div>`}
          </div>
        </div>
      `;
    }
  });

  // ==================== AUTO-REGISTER 3D/4D FOLDER ON DASHBOARD ====================
  window.OwnerOS.registerFolder({
    id: "all_coachings",
    name: "All Coachings",
    subtitle: "Portals, Courses & Demo",
    icon: "🏫",
    color: "blue",
    order: 1,
    badge: () => (summaryCount !== null ? `${summaryCount} Saved` : null),
    open: () => window.SlideRouter.open("coachings_list")
  });

  // Fetch live count badge from MongoDB right after folder registers!
  fetchSummaryBadge();
})();
