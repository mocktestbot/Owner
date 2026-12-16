// =========================================================================
// SMOOTH 60 FPS 4D DESKTOP HOME (core/desktop-home.js)
// - Pure 4D Live IST Date & Time
// - ONLY 2 Live Stats Cards: Render Backend Stats + MongoDB Storage
// - Low Render Dependency: Auto-polls only every 3 min (tap card to refresh)
// - Auto-Folder 3D Grid (spawns modules automatically)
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

          <!-- 1. PURE 4D LIVE IST DATE & TIME HERO -->
          <div class="clock-4d-wrap">
            <div id="clock4dCard" class="clock-4d-card">
              <div class="clock-4d-inner">
                <div class="flex flex-col items-center md:items-start gap-2">
                  <div class="flex items-baseline gap-2.5">
                    <span id="osClockHM" class="clock-time-digits">00:00</span>
                    <span id="osClockAmPm" class="clock-sec-pill">--</span>
                  </div>
                  <div class="clock-meta-sub">
                    <span id="osCloudDot" class="pulse-dot"></span>
                    <span id="osClockSecLine">IST • India Standard Time</span>
                  </div>
                </div>

                <!-- PC Only: Lightweight Orbital Seconds Ring -->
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
                  <div id="osLayoutHint" class="clock-meta-sub">4D Spatial OS</div>
                </div>
              </div>
            </div>
          </div>

          <!-- 2. ONLY 2 LIVE STATS CARDS: RENDER BACKEND + MONGODB STORAGE -->
          <div id="osLiveStatsStrip" class="mb-6"></div>

          <!-- 3. AUTO-FOLDER 3D GRID -->
          <div id="autoFoldersCanvas"></div>

        </div>
      </div>
    `;

    startIstClock();
    bindPcLightweightTilt();
    renderLiveStatsStrip();
    refreshCloudDot();
    renderFoldersGrid();
    startAutoStatsPolling();
  }

  function startAutoStatsPolling() {
    if (statsInterval) clearInterval(statsInterval);
    const ms = (window.RAJ_OS_CONFIG && window.RAJ_OS_CONFIG.AUTO_REFRESH_MS) || 180000;
    statsInterval = setInterval(() => {
      if (document.visibilityState === "visible") {
        window.OwnerAPI.fetchLiveStats();
      }
    }, Math.max(60000, ms));
  }

  function renderLiveStatsStrip() {
    const box = document.getElementById("osLiveStatsStrip");
    if (!box) return;
    const st = window.OwnerAPI.getStatus();
    const m = st.mongo;

    const isMongo = st.storage === "mongodb" || Boolean(m && m.connected);
    const usedMb = m ? Number(m.used_mb || 0) : 0;
    const limitMb = m ? Number(m.limit_mb || 512) : 512;
    const pct = m ? Math.min(100, Number(m.used_pct || 0)) : 0;
    const barGrad = pct >= 80 ? "from-rose-500 to-amber-500" : (pct >= 60 ? "from-amber-400 to-yellow-500" : "from-emerald-400 to-cyan-400");
    const dbName = (m && m.db_name) || (isMongo ? "raj_owner_os" : "memory");
    const dbPing = m && m.ping_ms !== undefined ? `${m.ping_ms} ms` : `${st.latencyMs || 0} ms`;
    const docsCnt = m && m.total_docs !== undefined ? `${m.total_docs} Docs • ${m.collections_count || 0} Cols` : (isMongo ? "MongoDB Connected" : "Tap to Refresh");

    box.innerHTML = `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <!-- CARD 1: RENDER BACKEND STATS (Tap to Refresh On-Demand) -->
        <div onclick="OwnerAPI.fetchLiveStats().then(() => OwnerUI.toast('🔄 Render & MongoDB Stats Refreshed','info'))" class="card-3d cursor-pointer py-3.5 px-4 border-sky-500/40 flex flex-col justify-between gap-2">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-black uppercase tracking-wider text-sky-300">⚡ Render Backend Stats</span>
            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-black ${st.connected ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"}">
              ${st.connected ? "ONLINE" : esc(st.message.toUpperCase())}
            </span>
          </div>
          <div class="flex items-baseline justify-between gap-2">
            <div class="text-xl sm:text-2xl font-black text-white">
              ${st.connected ? `${st.latencyMs} <span class="text-xs font-bold text-sky-400">ms</span>` : "--"}
            </div>
            <div class="text-xs font-bold text-slate-300">
              Modules: <b class="text-sky-300">${st.modulesLoaded}</b> • Errors: <b class="${st.moduleErrors ? "text-rose-400" : "text-emerald-400"}">${st.moduleErrors}</b>
            </div>
          </div>
          <div class="flex items-center justify-between text-[10.5px] text-slate-400 font-semibold pt-1 border-t border-slate-800/80">
            <span class="truncate">${esc(st.service)}</span>
            <span class="shrink-0">${st.lastSync ? `Synced ${esc(st.lastSync)} • 🔄` : "Tap to Refresh"}</span>
          </div>
        </div>

        <!-- CARD 2: MONGODB STORAGE -->
        <div onclick="OwnerAPI.fetchLiveStats().then(() => OwnerUI.toast('🍃 MongoDB Stats Refreshed','info'))" class="card-3d cursor-pointer py-3.5 px-4 ${pct >= 80 ? "border-rose-500/50" : "border-emerald-500/40"} flex flex-col justify-between gap-2">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-black uppercase tracking-wider text-emerald-300">🍃 MongoDB Storage</span>
            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-black ${isMongo ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"}">
              ${isMongo ? `CONNECTED • ${esc(dbPing)}` : esc(String(st.storage).toUpperCase())}
            </span>
          </div>
          <div class="space-y-1.5">
            <div class="flex items-baseline justify-between gap-2">
              <div class="text-xl sm:text-2xl font-black text-white">
                ${m ? `${usedMb} <span class="text-xs font-bold text-slate-400">/ ${limitMb} MB</span>` : (isMongo ? `<span class="text-emerald-400 text-sm">Connected</span>` : "--")}
              </div>
              <span class="text-xs font-black text-emerald-400">${m ? `${pct}%` : ""}</span>
            </div>
            <div class="w-full h-2.5 bg-[#060d1f] rounded-full overflow-hidden border border-slate-700/80">
              <div class="h-full bg-gradient-to-r ${barGrad}" style="width:${m ? Math.max(pct, 2) : (isMongo ? 4 : 0)}%"></div>
            </div>
          </div>
          <div class="flex items-center justify-between text-[10.5px] text-slate-400 font-semibold pt-1 border-t border-slate-800/80">
            <span class="truncate">DB: <b class="text-slate-200">${esc(dbName)}</b></span>
            <span class="shrink-0">${esc(docsCnt)}</span>
          </div>
        </div>
      </div>`;
  }

  function refreshCloudDot() {
    const st = window.OwnerAPI.getStatus();
    const dot = document.getElementById("osCloudDot");
    const line = document.getElementById("osClockSecLine");
    if (dot) dot.style.background = st.connected ? "#34d399" : "#fbbf24";
    if (line) {
      line.textContent = st.connected
        ? `IST • Connected (${String(st.storage).toUpperCase()})`
        : `IST • ${st.message}`;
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

    const hmEl = document.getElementById("osClockHM");
    const apEl = document.getElementById("osClockAmPm");
    const dayEl = document.getElementById("osClockDay");
    const dateEl = document.getElementById("osClockDate");
    const orbSec = document.getElementById("osOrbitalSec");
    const orbArc = document.getElementById("osOrbitalArc");
    const layoutEl = document.getElementById("osLayoutHint");

    if (hmEl) hmEl.textContent = `${hh}:${mm}`;
    if (apEl) apEl.textContent = `${ss} ${ampm}`;
    if (dayEl) dayEl.textContent = get("weekday");
    if (dateEl) dateEl.textContent = `${get("day")} ${get("month")} ${get("year")}`;
    if (orbSec) orbSec.textContent = ss;
    if (orbArc) {
      const secNum = parseInt(ss, 10) || 0;
      orbArc.setAttribute("stroke-dashoffset", (220 - (220 * (secNum / 60))).toFixed(1));
    }
    if (layoutEl) {
      const cnt = window.OwnerOS.getVisibleFolders().length;
      layoutEl.textContent = `${window.innerWidth >= 900 ? "PC Mode" : "Mobile Mode"}${cnt ? ` • ${cnt} Folders` : ""}`;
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
      canvas.innerHTML = "";
      updateClockNow();
      return;
    }

    canvas.innerHTML = `
      <div class="folders-grid-4d">
        ${folders.map(f => {
          const badgeVal = typeof f.badge === "function" ? f.badge() : f.badge;
          const grad = `g-${f.color || "blue"}`;
          return `
            <div class="folder-4d" onclick="OwnerOS.openFolderById('${esc(f.id)}')">
              ${badgeVal ? `<span class="folder-badge-4d">${esc(badgeVal)}</span>` : ""}
              <div class="ico-4d ${esc(grad)}">${esc(f.icon)}</div>
              <div class="font-black text-sm text-white leading-tight mt-0.5 truncate w-full">${esc(f.name)}</div>
              <div class="text-[10.5px] text-slate-400 font-bold truncate w-full">${esc(f.subtitle)}</div>
            </div>`;
        }).join("")}
      </div>`;

    updateClockNow();
  }

  // Ultra-lightweight PC-only clock tilt (rAF throttled, zero mobile cost!)
  function bindPcLightweightTilt() {
    const clock = document.getElementById("clock4dCard");
    if (!clock) return;
    let rafId = 0;
    clock.addEventListener("pointermove", (e) => {
      if (window.innerWidth < 900 || document.body.classList.contains("mode-2d") || rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        const r = clock.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        clock.style.transform = `perspective(900px) rotateX(${((0.5 - y) * 5).toFixed(2)}deg) rotateY(${((x - 0.5) * 6).toFixed(2)}deg)`;
      });
    }, { passive: true });
    clock.addEventListener("pointerleave", () => { clock.style.transform = ""; });
    window.addEventListener("resize", updateClockNow);
  }

  return { renderDesktopShell, renderLiveStatsStrip, renderFoldersGrid, refreshCloudDot };
})();
