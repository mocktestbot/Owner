// =========================================================================
// DESKTOP HOME RENDERER (core/desktop-home.js)
// Rule: ONLY Live IST Date & Time by default + Auto-Generated 3D/4D Folders
// =========================================================================
window.DesktopHome = (function () {
  const esc = window.OwnerUI.esc;
  let clockInterval = null;

  function renderDesktopShell() {
    const host = document.getElementById("osDesktopHost");
    if (!host) return;

    host.innerHTML = `
      <div class="os-desktop-stage">
        <div class="os-shell-width">

          <!-- PURE 4D LIVE DATE & TIME WIDGET -->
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

          <!-- AUTO-GENERATED 3D/4D FOLDERS CANVAS -->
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
            <span id="dockBackendLbl" class="dock-lbl-pc-only">Backends</span>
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
    refreshCloudBadge();
    renderFoldersGrid();
  }

  function refreshCloudBadge() {
    const st = window.OwnerAPI.getStatus();
    const dot = document.getElementById("osCloudDot");
    const line = document.getElementById("osClockSecLine");
    const dockIco = document.getElementById("dockBackendIco");
    const dockLbl = document.getElementById("dockBackendLbl");

    if (st.connected) {
      if (dot) dot.style.background = "#34d399";
      if (line) line.textContent = `IST • Cloud Live (${st.storage.toUpperCase()} • ${st.latencyMs}ms)`;
      if (dockIco) dockIco.textContent = "🟢";
      if (dockLbl) dockLbl.textContent = "Synced";
    } else if (window.OwnerAPI.getNodes().ownerCore) {
      if (dot) dot.style.background = "#fbbf24";
      if (line) line.textContent = "IST • Backend Waking / Check Key";
      if (dockIco) dockIco.textContent = "🟡";
      if (dockLbl) dockLbl.textContent = "Connect";
    } else {
      if (dot) dot.style.background = "#38bdf8";
      if (line) line.textContent = "IST • India Standard Time";
      if (dockIco) dockIco.textContent = "🔌";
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
      const hasBackend = Boolean(window.OwnerAPI.getNodes().ownerCore);
      canvas.innerHTML = `
        <div class="empty-os-canvas">
          <div class="text-4xl opacity-80">📁</div>
          <div class="font-black text-sm text-sky-200">Clean OS Workspace — Koi Module Active Nahi Hai</div>
          <div class="text-xs text-slate-400 font-semibold max-w-md leading-relaxed">
            Jab bhi aap koi module add karoge, wo yahan automatically <b>3D / 4D Folder</b> ban kar aa jayega aur MongoDB par live sync hoga.
          </div>
          <div class="flex flex-wrap justify-center gap-2.5 mt-1">
            <button onclick="SlideRouter.open('module_manager')" class="btn-3d b-blue py-2.5 px-4 text-xs">⊕ Add Module</button>
            ${!hasBackend ? `<button onclick="SlideRouter.open('nodes_settings')" class="btn-3d b-green py-2.5 px-4 text-xs">🔌 Connect Render Backend</button>` : ""}
          </div>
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

  return { renderDesktopShell, renderFoldersGrid, refreshDockLabels, refreshCloudBadge };
})();
