// =========================================================================
// REUSABLE 3D/4D UI KIT, CONFIRM GATE, LOCK & HAPTICS (core/ui-kit.js)
// =========================================================================
window.OwnerUI = (function () {
  let _confirmFn = null;

  function esc(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function toast(msg, type = "info") {
    const stack = document.getElementById("osToastStack");
    if (!stack) return;
    const cols = {
      success: "bg-emerald-600 border-emerald-300/40 text-white",
      error: "bg-rose-600 border-rose-300/40 text-white",
      warning: "bg-amber-400 border-amber-200/70 text-slate-950",
      info: "bg-blue-600 border-sky-300/40 text-white"
    };
    const el = document.createElement("div");
    el.className = `pointer-events-auto px-3.5 py-2.5 rounded-2xl border font-black text-xs shadow-2xl ${cols[type] || cols.info}`;
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.22s";
      setTimeout(() => el.remove(), 240);
    }, 2600);
  }

  function confirmAction({ title, message, confirmLabel = "Yes, Confirm", danger = true, onConfirm }) {
    _confirmFn = onConfirm;
    document.getElementById("cfTitle").textContent = title || "Confirm Action";
    document.getElementById("cfMsg").textContent = message || "Kya aap aage badhna chahte hain?";
    const btn = document.getElementById("cfOkBtn");
    btn.textContent = confirmLabel;
    btn.className = `btn-3d flex-1 py-2.5 ${danger ? "b-rose" : "b-green"}`;
    document.getElementById("osConfirmGate").classList.add("show");
  }

  function closeConfirm() {
    _confirmFn = null;
    document.getElementById("osConfirmGate")?.classList.remove("show");
  }

  function execConfirm() {
    const fn = _confirmFn;
    closeConfirm();
    if (typeof fn === "function") fn();
  }

  function toggle4DMode() {
    const is2D = document.body.classList.toggle("mode-2d");
    localStorage.setItem("raj_os_2d_mode", is2D ? "1" : "0");
    toast(is2D ? "⚡ 2D Lite Mode ON (Ultra Fast)" : "🧊 4D Spatial Depth ON", "info");
    window.DesktopHome?.refreshDockLabels?.();
  }

  function lockScreen() {
    const gate = document.getElementById("osLockGate");
    if (!gate) return;
    const savedPin = localStorage.getItem("raj_os_lock_pin") || "";
    const hint = document.getElementById("lockPinHint");
    const inp = document.getElementById("lockPinInp");
    if (inp) inp.value = "";
    if (hint) {
      hint.textContent = savedPin
        ? "Apna Owner PIN daal kar unlock karein."
        : "Koi PIN set nahi hai — seedha Unlock dabayein (ya Module Manager mein PIN set karein).";
    }
    gate.classList.add("show");
  }

  function unlockScreen() {
    const savedPin = localStorage.getItem("raj_os_lock_pin") || "";
    const entered = (document.getElementById("lockPinInp")?.value || "").trim();
    if (savedPin && entered !== savedPin) {
      return toast("❌ Galat Owner PIN!", "error");
    }
    document.getElementById("osLockGate")?.classList.remove("show");
    toast("🔓 Owner OS Unlocked", "success");
  }

  // Tactile 3D Press Physics + 10ms Haptic Vibrate on Mobile
  (function initTactilePhysics() {
    if (localStorage.getItem("raj_os_2d_mode") === "1") {
      document.body.classList.add("mode-2d");
    }
    const SEL = ".folder-4d, .btn-3d, .dock-item-btn";
    let activeEl = null, downTs = 0, timer = null;
    const release = () => {
      if (timer) clearTimeout(timer);
      if (activeEl) { activeEl.classList.remove("pressed-3d"); activeEl = null; }
    };
    document.addEventListener("pointerdown", (e) => {
      const t = e.target?.closest?.(SEL);
      if (!t || t.disabled) return;
      release();
      activeEl = t;
      downTs = Date.now();
      t.classList.add("pressed-3d");
      try { if (navigator.vibrate) navigator.vibrate(10); } catch {}
    }, { passive: true });
    document.addEventListener("pointerup", () => {
      if (!activeEl) return;
      const dt = Date.now() - downTs;
      if (dt < 100) {
        const ref = activeEl;
        timer = setTimeout(() => { ref.classList.remove("pressed-3d"); if (activeEl === ref) activeEl = null; }, 100 - dt);
      } else release();
    }, { passive: true });
    document.addEventListener("pointercancel", release, { passive: true });
  })();

  return { esc, toast, confirmAction, closeConfirm, execConfirm, toggle4DMode, lockScreen, unlockScreen };
})();
