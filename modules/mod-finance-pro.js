// =========================================================================
// MODULE #7: FINANCIAL MANAGEMENT (modules/mod-finance-pro.js)
// Auto-Spawns: 💰 Financial Management 3D/4D Folder
// Full-Screen Slides: finance_hub + utr_detail (clickable UTR inspector!)
// =========================================================================
(function registerFinanceProModule() {
  const esc = window.OwnerUI.esc;
  let finData = null;
  let finTab = "utrs"; // utrs | upi | coupons | codes | ledger
  let utrFilter = "ALL";
  let loaded = false;
  let needKey = false;
  let pendingBadge = null;

  async function fetchSummary() {
    const base = window.OwnerAPI.getNodes().ownerCore;
    if (!base) return;
    try {
      const r = await fetch(`${base}/api/pf/summary?_t=${Date.now()}`, { cache: "no-store" });
      if (r.ok) {
        const d = await r.json();
        if (d && d.ok) {
          pendingBadge = Number(d.utrs_pending || 0);
          window.DesktopHome?.renderFoldersGrid?.();
        }
      }
    } catch {}
  }

  async function loadFinance() {
    if (!window.OwnerAPI.getOwnerKey()) {
      needKey = true; loaded = true; window.SlideRouter.refresh(); return;
    }
    const r = await window.OwnerAPI.coreApi("/api/finance/overview", "GET");
    loaded = true;
    if (!r.ok) {
      if (r.status === 401) needKey = true;
      window.SlideRouter.refresh();
      return;
    }
    needKey = false;
    finData = r.data;
    pendingBadge = finData.revenue ? finData.revenue.pending_count : 0;
    window.DesktopHome?.renderFoldersGrid?.();
    window.SlideRouter.refresh();
  }

  window.FinMod = {
    async reload() { await loadFinance(); window.OwnerAPI.fetchLiveStats(); },
    setTab(t) { finTab = t; window.SlideRouter.refresh(); },
    setUtrFilter(f) { utrFilter = f; window.SlideRouter.refresh(); },

    async addUtrRecord() {
      const utr = (document.getElementById("fnUtrNo")?.value || "").trim();
      const amount = Number(document.getElementById("fnUtrAmt")?.value || 0);
      const userName = (document.getElementById("fnUtrUser")?.value || "Student").trim();
      const phone = (document.getElementById("fnUtrPhone")?.value || "").trim();
      const itemTitle = (document.getElementById("fnUtrItem")?.value || "Batch").trim();
      if (!utr || amount <= 0) return window.OwnerUI.toast("UTR Number aur valid ₹ Amount daalein!", "warning");

      const r = await window.OwnerAPI.coreApi("/api/finance/utrs", "POST", { utr, amount, userName, phone, itemTitle });
      if (!r.ok) return window.OwnerUI.toast(`❌ ${(r.data && r.data.message) || "Failed"}`, "error");
      await loadFinance();
      window.OwnerAPI.fetchLiveStats();
      window.OwnerUI.toast(`💳 UTR ${utr} Saved to MongoDB!`, "success");
    },

    decideUtr(utrId, action) {
      window.OwnerUI.confirmAction({
        title: action === "approve" ? `Approve UTR ${utrId}?` : `Reject UTR ${utrId}?`,
        message: action === "approve" ? "Approve karte hi revenue mein add hoga aur MongoDB mein Approved mark hoga." : "UTR Rejected mark ho jayega.",
        confirmLabel: action === "approve" ? "✅ Yes, Approve" : "❌ Yes, Reject",
        danger: action !== "approve",
        onConfirm: async () => {
          const r = await window.OwnerAPI.coreApi(`/api/finance/utrs/${encodeURIComponent(utrId)}/decide`, "POST", { action });
          if (!r.ok) return window.OwnerUI.toast("❌ Action failed", "error");
          await loadFinance();
          window.OwnerAPI.fetchLiveStats();
          window.OwnerUI.toast(action === "approve" ? "✅ UTR Approved!" : "❌ UTR Rejected", action === "approve" ? "success" : "warning");
        }
      });
    },

    async saveUpiConfig() {
      const payload = {
        upi1: (document.getElementById("fnUpi1")?.value || "").trim(),
        upi2: (document.getElementById("fnUpi2")?.value || "").trim(),
        mode: document.getElementById("fnUpiMode")?.value || "rotate",
        qrLink: (document.getElementById("fnQrLink")?.value || "").trim(),
        merchantName: (document.getElementById("fnMerch")?.value || "").trim(),
        instructions: (document.getElementById("fnInst")?.value || "").trim()
      };
      const r = await window.OwnerAPI.coreApi("/api/finance/config", "POST", payload);
      if (r.ok) {
        await loadFinance();
        window.OwnerUI.toast("🏦 Dual UPI & QR Saved to MongoDB!", "success");
      }
    },

    async addCoupon() {
      const code = (document.getElementById("fnCpCode")?.value || "").trim().toUpperCase();
      const discount = (document.getElementById("fnCpDis")?.value || "").trim();
      const target = (document.getElementById("fnCpTgt")?.value || "ALL").trim();
      if (!code || !discount) return window.OwnerUI.toast("Code aur Discount daalein!", "warning");
      const r = await window.OwnerAPI.coreApi("/api/finance/coupons", "POST", { code, discount, target });
      if (r.ok) { await loadFinance(); window.OwnerUI.toast(`🎟️ Coupon ${code} Saved!`, "success"); }
    },

    async delCoupon(code) {
      const r = await window.OwnerAPI.coreApi(`/api/finance/coupons/${encodeURIComponent(code)}`, "DELETE");
      if (r.ok) await loadFinance();
    },

    genRandomCode() {
      const p = () => Math.random().toString(36).substring(2, 6).toUpperCase();
      const el = document.getElementById("fnAcCode");
      if (el) el.value = `${p()}-${p()}-${p()}-${p()}`;
    },

    async addCode() {
      const code = (document.getElementById("fnAcCode")?.value || "").trim().toUpperCase();
      const itemTitle = (document.getElementById("fnAcItem")?.value || "Batch Access").trim();
      const paidAmt = Number(document.getElementById("fnAcAmt")?.value || 0);
      if (!code) return window.OwnerUI.toast("Pehle Code generate karein!", "warning");
      const r = await window.OwnerAPI.coreApi("/api/finance/codes", "POST", { code, itemTitle, paidAmt });
      if (r.ok) { await loadFinance(); window.OwnerUI.toast(`🔑 Code ${code} Saved!`, "success"); }
    },

    async delCode(code) {
      const r = await window.OwnerAPI.coreApi(`/api/finance/codes/${encodeURIComponent(code)}`, "DELETE");
      if (r.ok) await loadFinance();
    },

    deductRevenue() {
      const amt = Number(document.getElementById("fnDedAmt")?.value || 0);
      const note = (document.getElementById("fnDedNote")?.value || "Refund / Expense").trim();
      if (amt <= 0) return window.OwnerUI.toast("Valid ₹ amount daalein!", "warning");
      window.OwnerUI.confirmAction({
        title: `Deduct ₹${amt} from Revenue?`,
        message: `Reason: "${note}"`,
        confirmLabel: `Yes, Minus ₹${amt}`,
        danger: true,
        onConfirm: async () => {
          const r = await window.OwnerAPI.coreApi("/api/finance/config", "POST", { deductAmount: amt, deductNote: note });
          if (r.ok) { await loadFinance(); window.OwnerUI.toast(`📉 ₹${amt} Minus Saved!`, "success"); }
        }
      });
    }
  };

  window.SlideRouter.register("finance_hub", {
    title: "💰 Financial Management",
    subtitle: "Module #7 • UTR Approvals, Dual UPI, Coupons, Codes & Revenue Ledger",
    headerRight() { return `<button onclick="FinMod.reload()" class="btn-3d b-slate py-1.5 px-2.5 text-xs">🔄</button>`; },
    render() {
      if (needKey) return window.OwnerModAuth.renderKeyCard("FinMod.reload()");
      const rev = (finData && finData.revenue) || { gross: 0, deducted: 0, net: 0, pending_count: 0, approved_count: 0 };
      const cfg = (finData && finData.config) || {};
      const utrs = (finData && finData.utrs) || [];
      const coupons = (finData && finData.coupons) || [];
      const codes = (finData && finData.codes) || [];

      let tabBody = "";
      if (finTab === "utrs") {
        const list = utrs.filter(u => utrFilter === "ALL" || String(u.status).toLowerCase() === utrFilter.toLowerCase());
        tabBody = `
          <div class="card-3d space-y-2.5 border-amber-500/40 text-xs">
            <div class="font-black text-sm text-amber-300">➕ Log / Add UTR Payment</div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input id="fnUtrNo" type="text" placeholder="12-Digit UTR *" class="inp-3d font-mono">
              <input id="fnUtrAmt" type="number" placeholder="Amount ₹ *" class="inp-3d">
              <input id="fnUtrUser" type="text" placeholder="Student Name" class="inp-3d">
              <input id="fnUtrPhone" type="text" placeholder="Phone / UID" class="inp-3d">
              <input id="fnUtrItem" type="text" placeholder="Course / Test Name" class="inp-3d">
              <button onclick="FinMod.addUtrRecord()" class="btn-3d b-green py-2">💾 Save UTR</button>
            </div>
          </div>

          <div class="flex gap-2 overflow-x-auto pb-1">
            ${["ALL", "Pending", "Approved", "Rejected"].map(f => `<button onclick="FinMod.setUtrFilter('${f}')" class="chip-3d ${utrFilter === f ? "active" : ""}">${f}</button>`).join("")}
          </div>

          <div class="space-y-2">
            ${list.length ? list.map(u => `
              <div onclick="SlideRouter.open('finance_utr_detail', { utr: '${esc(u.utr)}' })" class="row-3d cursor-pointer flex items-center justify-between gap-3 hover:border-amber-400 transition text-xs">
                <div class="min-w-0 flex-1">
                  <div class="font-mono font-black text-sky-300">💳 ${esc(u.utr)} <span class="ml-1.5 px-2 py-0.5 rounded-full text-[9.5px] ${u.status === "Approved" ? "bg-emerald-500/20 text-emerald-300" : (u.status === "Rejected" ? "bg-rose-500/20 text-rose-300" : "bg-amber-500/20 text-amber-300")}">${esc(u.status)}</span></div>
                  <div class="text-white font-bold truncate mt-0.5">👤 ${esc(u.userName)} • ${esc(u.itemTitle)}</div>
                </div>
                <div class="text-right shrink-0">
                  <div class="font-black text-emerald-400 text-sm">₹${u.amount}</div>
                  <div class="text-[10px] text-sky-300 font-bold">Inspect →</div>
                </div>
              </div>`).join("") : `<div class="card-3d text-center py-8 text-xs text-slate-400 font-bold">Is filter mein koi UTR nahi hai.</div>`}
          </div>`;
      } else if (finTab === "upi") {
        tabBody = `
          <div class="card-3d space-y-3 border-emerald-500/40 text-xs">
            <div class="font-black text-sm text-emerald-300">🏦 Dual UPI Auto-Rotation & Custom QR</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div><label class="font-bold text-emerald-300">UPI ID 1</label><input id="fnUpi1" type="text" value="${esc(cfg.upi1 || "")}" class="inp-3d mt-1"></div>
              <div><label class="font-bold text-sky-300">UPI ID 2</label><input id="fnUpi2" type="text" value="${esc(cfg.upi2 || "")}" class="inp-3d mt-1"></div>
              <div>
                <label class="font-bold text-slate-300">Rotation Mode</label>
                <select id="fnUpiMode" class="inp-3d mt-1">
                  <option value="rotate" ${cfg.mode === "rotate" ? "selected" : ""}>Auto Rotate (UPI 1 ↔ UPI 2)</option>
                  <option value="upi1" ${cfg.mode === "upi1" ? "selected" : ""}>Always UPI 1</option>
                  <option value="upi2" ${cfg.mode === "upi2" ? "selected" : ""}>Always UPI 2</option>
                </select>
              </div>
              <div><label class="font-bold text-amber-300">Custom QR Image URL</label><input id="fnQrLink" type="text" value="${esc(cfg.qrLink || "")}" class="inp-3d mt-1"></div>
              <div class="sm:col-span-2"><label class="font-bold text-slate-300">Merchant Name</label><input id="fnMerch" type="text" value="${esc(cfg.merchantName || "")}" class="inp-3d mt-1"></div>
              <div class="sm:col-span-2"><label class="font-bold text-slate-300">Payment Instructions</label><textarea id="fnInst" rows="2" class="inp-3d mt-1">${esc(cfg.instructions || "")}</textarea></div>
            </div>
            <button onclick="FinMod.saveUpiConfig()" class="btn-3d b-green w-full py-2.5 text-sm">💾 Save Dual UPI Config</button>
          </div>`;
      } else if (finTab === "coupons") {
        tabBody = `
          <div class="card-3d space-y-2.5 border-amber-500/40 text-xs">
            <div class="font-black text-sm text-amber-300">🎟️ Create Discount Coupon</div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input id="fnCpCode" type="text" placeholder="Code e.g. SAVE100" class="inp-3d uppercase">
              <input id="fnCpDis" type="text" placeholder="Discount: 100 or 20%" class="inp-3d">
              <input id="fnCpTgt" type="text" value="ALL" placeholder="Target Batch or ALL" class="inp-3d">
            </div>
            <button onclick="FinMod.addCoupon()" class="btn-3d b-amber w-full py-2.5">➕ Save Coupon</button>
          </div>
          <div class="space-y-2">
            ${coupons.map(c => `
              <div class="row-3d flex items-center justify-between gap-2 text-xs">
                <div><b class="font-mono text-amber-300">${esc(c.code)}</b> • Off: <b class="text-emerald-400">${esc(c.discount)}</b> • For: ${esc(c.target)}</div>
                <button onclick="FinMod.delCoupon('${esc(c.code)}')" class="btn-3d b-rose py-1 px-2.5 text-[10px]">🗑</button>
              </div>`).join("")}
          </div>`;
      } else if (finTab === "codes") {
        tabBody = `
          <div class="card-3d space-y-2.5 border-purple-500/40 text-xs">
            <div class="font-black text-sm text-purple-300">🔑 Activation Codes Generator</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input id="fnAcItem" type="text" placeholder="Course / Test Title" class="inp-3d">
              <input id="fnAcAmt" type="number" value="499" placeholder="Paid ₹" class="inp-3d">
            </div>
            <div class="flex gap-2">
              <input id="fnAcCode" type="text" placeholder="Click Gen..." class="inp-3d font-mono text-center text-sky-300 flex-1">
              <button onclick="FinMod.genRandomCode()" class="btn-3d b-amber px-4">⚡ Gen</button>
              <button onclick="FinMod.addCode()" class="btn-3d b-green px-4">💾 Save</button>
            </div>
          </div>
          <div class="space-y-2">
            ${codes.map(c => `
              <div class="row-3d flex items-center justify-between gap-2 text-xs">
                <div><b class="font-mono text-sky-300">${esc(c.code)}</b> • ${esc(c.itemTitle)} • ₹${c.paidAmt}</div>
                <button onclick="FinMod.delCode('${esc(c.code)}')" class="btn-3d b-rose py-1 px-2.5 text-[10px]">🗑</button>
              </div>`).join("")}
          </div>`;
      } else {
        tabBody = `
          <div class="card-3d space-y-2.5 border-rose-500/40 text-xs">
            <div class="font-black text-sm text-rose-400">📉 Manual Revenue Adjustment / Refund / Server Expense</div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input id="fnDedAmt" type="number" placeholder="Amount ₹ to minus" class="inp-3d">
              <input id="fnDedNote" type="text" placeholder="Reason (Refund / Expense)" class="inp-3d">
              <button onclick="FinMod.deductRevenue()" class="btn-3d b-rose py-2">Minus (-)</button>
            </div>
          </div>
          <div class="space-y-2">
            ${(cfg.ledgerNotes || []).map(l => `
              <div class="row-3d flex justify-between text-xs">
                <div><b class="text-rose-400">- ₹${l.amount}</b> • ${esc(l.note)}</div>
                <span class="text-slate-400 text-[10px]">${esc(l.at)}</span>
              </div>`).join("")}
          </div>`;
      }

      return `
        <div class="grid grid-cols-3 gap-2.5 text-center text-xs">
          <div class="card-3d py-3 border-emerald-500/40"><div class="text-[10px] text-emerald-300 font-black">NET REVENUE</div><div class="text-lg font-black text-emerald-400">₹${rev.net.toLocaleString("en-IN")}</div></div>
          <div class="card-3d py-3 border-amber-500/40"><div class="text-[10px] text-amber-300 font-black">PENDING UTRs</div><div class="text-lg font-black text-amber-400">${rev.pending_count}</div></div>
          <div class="card-3d py-3 border-rose-500/40"><div class="text-[10px] text-rose-300 font-black">DEDUCTED</div><div class="text-lg font-black text-rose-400">₹${rev.deducted.toLocaleString("en-IN")}</div></div>
        </div>

        <div class="flex gap-2 overflow-x-auto pb-1">
          <button onclick="FinMod.setTab('utrs')" class="chip-3d ${finTab === "utrs" ? "active" : ""}">💳 UTRs (${utrs.length})</button>
          <button onclick="FinMod.setTab('upi')" class="chip-3d ${finTab === "upi" ? "active" : ""}">🏦 Dual UPI</button>
          <button onclick="FinMod.setTab('coupons')" class="chip-3d ${finTab === "coupons" ? "active" : ""}">🎟️ Coupons (${coupons.length})</button>
          <button onclick="FinMod.setTab('codes')" class="chip-3d ${finTab === "codes" ? "active" : ""}">🔑 Codes (${codes.length})</button>
          <button onclick="FinMod.setTab('ledger')" class="chip-3d ${finTab === "ledger" ? "active" : ""}">📊 Ledger</button>
        </div>
        ${tabBody}
      `;
    },
    onMount() { if (!loaded) loadFinance(); }
  });

  // FULL-SCREEN UTR DETAIL INSPECTOR SLIDE
  window.SlideRouter.register("finance_utr_detail", {
    title(p) { return `💳 UTR #${p.utr || ""}`; },
    subtitle: "Full-Screen Payment Verification Slide",
    render(p) {
      const utrs = (finData && finData.utrs) || [];
      const u = utrs.find(x => String(x.utr) === String(p.utr));
      if (!u) return `<div class="card-3d text-center py-10 text-rose-400 font-bold">UTR record nahi mila.</div>`;
      return `
        <div class="card-3d space-y-4 border-amber-500/40 text-xs">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="font-mono font-black text-xl text-sky-300">${esc(u.utr)}</div>
            <span class="px-3 py-1 rounded-full font-black text-xs ${u.status === "Approved" ? "bg-emerald-500 text-white" : (u.status === "Rejected" ? "bg-rose-600 text-white" : "bg-amber-400 text-slate-950")}">${esc(u.status.toUpperCase())}</span>
          </div>
          <div class="row-3d space-y-2">
            <div class="flex justify-between"><span class="text-slate-400">Amount:</span><b class="text-emerald-400 text-base">₹${u.amount}</b></div>
            <div class="flex justify-between"><span class="text-slate-400">Student:</span><b>${esc(u.userName)} (${esc(u.phone || "--")})</b></div>
            <div class="flex justify-between"><span class="text-slate-400">Item:</span><b>${esc(u.itemTitle)}</b></div>
            <div class="flex justify-between"><span class="text-slate-400">Created:</span><b>${esc(u.created_at || "--")}</b></div>
          </div>
          ${u.status === "Pending" ? `
            <div class="grid grid-cols-2 gap-3">
              <button onclick="FinMod.decideUtr('${esc(u.utr)}','approve')" class="btn-3d b-green py-3 text-sm">✅ Approve</button>
              <button onclick="FinMod.decideUtr('${esc(u.utr)}','reject')" class="btn-3d b-rose py-3 text-sm">❌ Reject</button>
            </div>` : ""}
        </div>`;
    }
  });

  window.OwnerOS.registerFolder({
    id: "financial_mgmt",
    name: "Financial Manager",
    subtitle: "UTR, Dual UPI & Ledger",
    icon: "💰",
    color: "green",
    order: 8,
    badge: () => (pendingBadge !== null && pendingBadge > 0 ? `${pendingBadge} Pending` : null),
    open: () => window.SlideRouter.open("finance_hub")
  });

  fetchSummary();
})();
