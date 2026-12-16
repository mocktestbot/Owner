// =========================================================================
// DESKTOP HOME RENDERER (core/desktop-home.js)
// - Pure 4D Live IST Date & Time
// - Direct Connected Live Backend & MongoDB Stats Strip (MB / 512 MB, Docs, Collections)
// - Clean Auto-Generated 3D/4D Folders Canvas
// =========================================================================
window.DesktopHome = (function () {
  const esc = window.OwnerUI.esc;
  let clockInterval = null;
  let statsInterval = null;

  function renderDesktopShell() {
    const host = document.getElementById("osDesktopHost");
    if (!host) return;

    host.innerHTML = `
      <div class="os-desktop-stage">
        <div class="os-shell-width">

          <!-- 1. PURE 4D LIVE DATE & TIME WIDGET -->
          <div class="clock-4d-wrap" style="margin-bottom: 16px;">
            <div id="clock4dCard" class="clock-4d-card">
              <div class="clock-4d-inner">
                <div class="flex flex-col items-center md:items-start gap-2">
                  <div class="flex items-baseline gap-2.5">
                    <span id="osClockHM" class="clock-time-digits">00:00</span>
                    <span id="osClockAmPm" class="clock-sec-pill">--</span>
                  </div>
                  <div class="clock-meta-sub">
                    <span id="osCloudDot" class="pulse-dot"></span>
                    <span id="osClockSecLine">Connecting to Render + MongoDB...</span>
                  </div>
                </div>

                <!-- PC Only: 4D Glowing Orbital Seconds Ring -->
                <div class="clock-orbital-ring" aria-hidden="true">
                  <svg viewBox="0 0 82 82">
                    <circle cx="41" cy="41" r="35" fill="none" stroke="rgba(148,163,184,0.18)" stroke-width="5"/>
                    <circle id="osOrbitalArc" cx="41" cy="41" r="35" fill="none" stroke="url(#orbGrad)" stroke-width="5" stroke-linecap="round" stroke-dasharray="220" stroke-dashoffset="220"/>
                    <defs>
                      <linearGradient id="orbGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stop-color="#38bdf8"/>
                        <stop offset="100%" stop-color="#818cf8"/>
                      </linearGradient>
                    </defs>
                  </svg>
                  <span id="osOrbitalSec" class="ring-sec-num">00</span>
                </div>

                <div class="clock-date-block">
                  <span id="osClockDay" class="clock-day-badge">Loading...</span>
                  <div id="osClockDate" class="clock-date-main">-- --- ----</div>
                  <div id="osLayoutHint" class="clock-meta-sub">Spatial 4D OS</div>
                </div>
              </div>
            </div>
          </div>

          <!-- 2. LIVE BACKEND & MONGODB TELEMETRY STRIP (DIRECT CONNECTED) -->
          <div id="osLiveStatsStrip" class="mb-6"></div>

          <!-- 3. AUTO-GENERATED 3D/4D FOLDERS CANVAS -->
          <div id="autoFoldersCanvas"></div>

        </div>
      </div>

      <!-- FLOATING 3D GLASS DOCK (PC) / COMPACT THUMB CAPSULE (MOBILE) -->
      <div class="dock-4d-wrap">
        <div class="dock-4d">
          <button onclick="SlideRouter.open('module_manager')" class="dock-item-btn b-blue">
            <span>⊕</span>
            <span>Modules</span>
          </button>
          <button id="dockBackendBtn" onclick="SlideRouter.open('nodes_settings')" class="dock-item-btn b-green">
            <span id="dockBackendIco">🔌</span>
            <span id="dockBackendLbl" class="dock-lbl-pc-only">Backend</span>
          </button>
          <button id="dockMode4dBtn" onclick="OwnerUI.toggle4DMode()" class="dock-item-btn b-purple">
            <span>🧊</span>
            <span id="dockMode4dLbl" class="dock-lbl-pc-only">4D Ultra</span>
          </button>
          <button onclick="OwnerUI.lockScreen()" class="dock-item-btn b-slate">
            <span>🔒</span>
            <span class="dock-lbl-pc-only">Lock</span>
          </button>
        </div>
      </div>
    `;

    startIstClock();
    bindPc4dTiltPhysics();
    refreshDockLabels();
    renderLiveStatsStrip();
    refreshCloudBadge();
    renderFoldersGrid();
    startAutoStatsPolling();
  }

  function startAutoStatsPolling() {
    if (statsInterval) clearInterval(statsInterval);
    const ms = (window.RAJ_OS_CONFIG && window.RAJ_OS_CONFIG.AUTO_STATS_REFRESH_MS) || 30000;
    statsInterval = setInterval(() => {
      if (document.visibilityState === "visible") {
        window.OwnerAPI.fetchLiveStats();
      }
    }, Math.max(10000, ms));
  }

  function renderLiveStatsStrip() {
    const box = document.getElementById("osLiveStatsStrip");
    if (!box) return;
    const st = window.OwnerAPI.getStatus();
    const m = st.mongo;

    const usedMb = m ? Number(m.used_mb || 0) : 0;
    const limitMb = m ? Number(m.limit_mb || 512) : 512;
    const pct = m ? Math.min(100, Number(m.used_pct || 0)) : 0;
    const barGrad = pct >= 80 ? "from-rose-500 to-amber-500" : (pct >= 60 ? "from-amber-400 to-yellow-500" : "from-emerald-400 to-cyan-400");
    const colCnt = m ? Number(m.collections_count || 0) : 0;
    const docsCnt = m ? Number(m.total_docs || 0) : 0;
    const dbName = m ? (m.db_name || "raj_owner_os") : (st.storage || "connecting");
    const dbPing = m && m.ping_ms !== undefined ? `${m.ping_ms}ms` : "--";
    const foldersCnt = m ? Number(m.folders_count || 0) : window.OwnerOS.getVisibleFolders().length;

    const statusBadge = st.connected
      ? `<span class="text-emerald-400">🟢 LIVE (${st.latencyMs}ms)</span>`
      : `<span class="text-amber-300">🟡 ${esc(st.message)}</span>`;

    box.innerHTML = `
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <!-- Card 1: Render Backend Status -->
        <div onclick="SlideRouter.open('nodes_settings')" class="card-3d cursor-pointer py-3 px-3.5 border-sky-500/40 hover:border-sky-400 transition">
          <div class="flex items-center justify-between gap-1 text-[10px] font-black text-sky-300 uppercase">
            <span>⚡ Render Backend</span>
            <span onclick="event.stopPropagation(); OwnerAPI.fetchLiveStats().then(() => OwnerUI.toast('🔄 Live Stats Refreshed','info'));" class="px-1.5 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 cursor-pointer" title="Refresh Now">🔄</span>
          </div>
          <div class="text-xs sm:text-sm font-black mt-1.5 truncate">${statusBadge}</div>
          <div class="text-[10px] text-slate-400 font-bold mt-1 truncate">
            Modules: <b class="text-white">${st.modulesLoaded}</b> • Auth: <b class="${st.authSynced ? "text-emerald-400" : "text-amber-300"}">${st.authSynced ? "Synced ✅" : "Tap Key"}</b>
          </div>
        </div>

        <!-- Card 2: MongoDB Atlas Storage Guard -->
        <div onclick="SlideRouter.open('mongo_live_inspector')" class="card-3d cursor-pointer py-3 px-3.5 ${pct >= 80 ? "border-rose-500/50" : "border-emerald-500/40"} hover:border-emerald-400 transition">
          <div class="flex items-center justify-between text-[10px] font-black text-emerald-300 uppercase">
            <span>🍃 MongoDB Storage</span>
            <span class="text-slate-400">${esc(dbPing)}</span>
          </div>
          <div class="text-xs sm:text-sm font-black text-white mt-1.5">${usedMb} <span class="text-slate-400 font-bold">/ ${limitMb} MB</span></div>
          <div class="w-full h-2 bg-[#060d1f] rounded-full overflow-hidden border border-slate-700/80 mt-1.5">
            <div class="h-full bg-gradient-to-r ${barGrad}" style="width:${Math.max(pct, st.connected ? 3 : 0)}%"></div>
          </div>
        </div>

        <!-- Card 3: MongoDB Collections & Saved Docs -->
        <div onclick="SlideRouter.open('mongo_live_inspector')" class="card-3d cursor-pointer py-3 px-3.5 border-indigo-500/40 hover:border-indigo-400 transition">
          <div class="text-[10px] font-black text-indigo-300 uppercase">🗄️ Saved in MongoDB</div>
          <div class="text-sm sm:text-base font-black text-white mt-1">${docsCnt.toLocaleString("en-IN")} <span class="text-[11px] text-indigo-300 font-bold">Docs</span></div>
          <div class="text-[10px] text-slate-400 font-bold mt-0.5 truncate">
            Collections: <b class="text-sky-300">${colCnt}</b> • DB: <b>${esc(dbName)}</b>
          </div>
        </div>

        <!-- Card 4: OS Folders, Vault & Sync -->
        <div onclick="SlideRouter.open('module_manager')" class="card-3d cursor-pointer py-3 px-3.5 border-purple-500/40 hover:border-purple-400 transition">
          <div class="text-[10px] font-black text-purple-300 uppercase">📁 Cloud OS State</div>
          <div class="text-sm sm:text-base font-black text-white mt-1">${foldersCnt} <span class="text-[11px] text-purple-300 font-bold">Folders</span></div>
          <div class="text-[10px] text-slate-400 font-bold mt-0.5 truncate">
            Vault: <b class="text-emerald-400">${m ? m.vault_refs_count : 0}</b> • Audit: <b class="text-amber-300">${m ? m.audit_count : 0}</b>
          </div>
        </div>
      </div>`;
  }

  function refreshCloudBadge() {
    const st = window.OwnerAPI.getStatus();
    const dot = document.getElementById("osCloudDot");
    const line = document.getElementById("osClockSecLine");
    const dockIco = document.getElementById("dockBackendIco");
    const dockLbl = document.getElementById("dockBackendLbl");

    if (st.connected) {
      if (dot) dot.style.background = "#34d399";
      if (line) line.textContent = `IST • Direct Connected (${st.storage.toUpperCase()} • ${st.latencyMs}ms)`;
      if (dockIco) dockIco.textContent = "🟢";
      if (dockLbl) dockLbl.textContent = st.authSynced ? "Synced" : "Live";
    } else {
      if (dot) dot.style.background = "#fbbf24";
      if (line) line.textContent = `IST • ${st.message}`;
      if (dockIco) dockIco.textContent = "🟡";
      if (dockLbl) dockLbl.textContent = "Backend";
    }
  }

  function updateClockNow() {
    const now = new Date();
    const parts = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
      weekday: "long",
      day: "2-digit",
      month: "long",
      year: "numeric"
    }).formatToParts(now);

    const get = (t) => (parts.find(p => p.type === t) || {}).value || "";
    const hh = get("hour");
    const mm = get("minute");
    const ss = get("second");
    const ampm = get("dayPeriod").toUpperCase();
    const weekday = get("weekday");
    const day = get("day");
    const month = get("month");
    const year = get("year");

    const hmEl = document.getElementById("osClockHM");
    const apEl = document.getElementById("osClockAmPm");
    const dayEl = document.getElementById("osClockDay");
    const dateEl = document.getElementById("osClockDate");
    const orbSec = document.getElementById("osOrbitalSec");
    const orbArc = document.getElementById("osOrbitalArc");
    const layoutEl = document.getElementById("osLayoutHint");

    if (hmEl) hmEl.textContent = `${hh}:${mm}`;
    if (apEl) apEl.textContent = `${ss} ${ampm}`;
    if (dayEl) dayEl.textContent = weekday;
    if (dateEl) dateEl.textContent = `${day} ${month} ${year}`;
    if (orbSec) orbSec.textContent = ss;
    if (orbArc) {
      const secNum = parseInt(ss, 10) || 0;
      const offset = 220 - (220 * (secNum / 60));
      orbArc.setAttribute("stroke-dashoffset", offset.toFixed(1));
    }
    if (layoutEl) {
      const isPc = window.innerWidth >= 900;
      const cnt = window.OwnerOS.getVisibleFolders().length;
      layoutEl.textContent = `${isPc ? "🖥️ PC Spatial Layout" : "📱 Mobile Launcher"} • ${cnt} ${cnt === 1 ? "Folder" : "Folders"}`;
    }
  }

  function startIstClock() {
    updateClockNow();
    if (clockInterval) clearInterval(clockInterval);
    clockInterval = setInterval(updateClockNow, 1000);
  }

  function renderFoldersGrid() {
    const canvas = document.getElementById("autoFoldersCanvas");
    if (!canvas) return;
    const folders = window.OwnerOS.getVisibleFolders();

    if (!folders.length) {
      canvas.innerHTML = `
        <div class="empty-os-canvas">
          <div class="text-4xl opacity-80">📁</div>
          <div class="font-black text-sm text-sky-200">Clean OS Workspace — Koi Module Folder Active Nahi Hai</div>
          <div class="text-xs text-slate-400 font-semibold max-w-md leading-relaxed">
            Aage jo bhi module add karoge, wo yahan automatically <b>3D / 4D Folder</b> ban kar aayega aur poora data seedha aapke <b>MongoDB</b> mein save hoga.
          </div>
          <button onclick="SlideRouter.open('module_manager')" class="btn-3d b-blue py-2.5 px-5 text-xs mt-1">⊕ Add Your First Folder</button>
        </div>`;
      updateClockNow();
      return;
    }

    canvas.innerHTML = `
      <div class="folders-grid-4d">
        ${folders.map(f => {
          const badgeVal = typeof f.badge === "function" ? f.badge() : f.badge;
          const grad = `g-${f.color || "blue"}`;
          return `
            <div class="folder-4d" data-tilt-card="1" onclick="OwnerOS.openFolderById('${esc(f.id)}')">
              ${badgeVal ? `<span class="folder-badge-4d">${esc(badgeVal)}</span>` : ""}
              <div class="ico-4d ${esc(grad)}">${esc(f.icon)}</div>
              <div class="font-black text-sm text-white leading-tight mt-0.5 truncate w-full">${esc(f.name)}</div>
              <div class="text-[10.5px] text-slate-400 font-bold truncate w-full">${esc(f.subtitle)}</div>
            </div>`;
        }).join("")}
      </div>`;

    updateClockNow();
  }

  function refreshDockLabels() {
    const is2D = document.body.classList.contains("mode-2d");
    const btn = document.getElementById("dockMode4dBtn");
    const lbl = document.getElementById("dockMode4dLbl");
    if (btn) btn.firstElementChild.textContent = is2D ? "⚡" : "🧊";
    if (lbl) lbl.textContent = is2D ? "2D Lite" : "4D Ultra";
  }

  function bindPc4dTiltPhysics() {
    const clock = document.getElementById("clock4dCard");
    if (clock) {
      clock.addEventListener("pointermove", (e) => {
        if (window.innerWidth < 900 || document.body.classList.contains("mode-2d")) return;
        const r = clock.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        const rx = (0.5 - y) * 7;
        const ry = (x - 0.5) * 9;
        clock.style.setProperty("--mx", `${Math.round(x * 100)}%`);
        clock.style.setProperty("--my", `${Math.round(y * 100)}%`);
        clock.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      });
      clock.addEventListener("pointerleave", () => {
        clock.style.transform = "rotateX(0deg) rotateY(0deg)";
      });
    }

    document.addEventListener("pointermove", (e) => {
      if (window.innerWidth < 900 || document.body.classList.contains("mode-2d")) return;
      const card = e.target?.closest?.(".folder-4d");
      if (!card || card.classList.contains("pressed-3d")) return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      const rx = (0.5 - y) * 12;
      const ry = (x - 0.5) * 14;
      card.style.transform = `perspective(700px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-3px)`;
    }, { passive: true });

    document.addEventListener("pointerout", (e) => {
      const card = e.target?.closest?.(".folder-4d");
      if (card && !card.contains(e.relatedTarget)) {
        card.style.transform = "";
      }
    });

    window.addEventListener("resize", updateClockNow);
  }

  return { renderDesktopShell, renderLiveStatsStrip, renderFoldersGrid, refreshDockLabels, refreshCloudBadge };
})();
