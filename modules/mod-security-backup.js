// =========================================================================
// MODULES #9, #10 & #14: SECURITY, BACKUP & RECOVERY, ADVANCED SECURITY
// Auto-Spawns 3 Dedicated 3D/4D Folders on Dashboard
// =========================================================================
(function registerSecBackupModules() {
  const esc = window.OwnerUI.esc;
  let secData = null;
  let vaultRefs = [];
  let auditEvents = [];
  let backups = [];
  let needKey = false;
  let loadedSec = false;
  let loadedBkp = false;
  let bkpBadge = null;

  async function fetchSummary() {
    const base = window.OwnerAPI.getNodes().ownerCore;
    if (!base) return;
    try {
      const r = await fetch(`${base}/api/ops/summary?_t=${Date.now()}`, { cache: "no-store" });
      if (r.ok) {
        const d = await r.json();
        if (d && d.ok) {
          bkpBadge = Number(d.backups_total || 0);
          window.DesktopHome?.renderFoldersGrid?.();
        }
      }
    } catch {}
  }

  async function loadSecurity() {
    if (!window.OwnerAPI.getOwnerKey()) {
      needKey = true; loadedSec = true; window.SlideRouter.refresh(); return;
    }
    const r = await window.OwnerAPI.coreApi("/api/ops/security", "GET");
    loadedSec = true;
    if (!r.ok) {
      if (r.status === 401) needKey = true;
      window.SlideRouter.refresh();
      return;
    }
    needKey = false;
    secData = r.data.security || {};
    vaultRefs = r.data.vault_refs || [];
    auditEvents = r.data.audit || [];
    window.SlideRouter.refresh();
  }

  async function loadBackups() {
    if (!window.OwnerAPI.getOwnerKey()) {
      needKey = true; loadedBkp = true; window.SlideRouter.refresh(); return;
    }
    const r = await window.OwnerAPI.coreApi("/api/ops/backups", "GET");
    loadedBkp = true;
    if (!r.ok) {
      if (r.status === 401) needKey = true;
      window.SlideRouter.refresh();
      return;
    }
    needKey = false;
    backups = r.data.backups || [];
    bkpBadge = backups.length;
    window.DesktopHome?.renderFoldersGrid?.();
    window.SlideRouter.refresh();
  }

  window.SecBkpMod = {
    async reloadSec() { await loadSecurity(); },
    async reloadBkp() { await loadBackups(); window.OwnerAPI.fetchLiveStats(); },

    async toggleSecBool(key, label) {
      if (!secData) return;
      const nextVal = !Boolean(secData[key]);
      const r = await window.OwnerAPI.coreApi("/api/ops/security", "POST", { [key]: nextVal });
      if (r.ok) {
        secData = r.data.security;
        window.OwnerUI.toast(`🛡️ ${label}: ${nextVal ? "ON" : "OFF"}`, "success");
        window.SlideRouter.refresh();
      }
    },

    async saveSecLimits() {
      const sessionTimeoutMins = Number(document.getElementById("secSessMin")?.value || 60);
      const rateLimitRpm = Number(document.getElementById("secRpm")?.value || 120);
      const r = await window.OwnerAPI.coreApi("/api/ops/security", "POST", { sessionTimeoutMins, rateLimitRpm });
      if (r.ok) { secData = r.data.security; window.OwnerUI.toast("💾 Security Limits Saved!", "success"); }
    },

    async addVaultSecret() {
      const ref = (document.getElementById("secVltRef")?.value || "").trim();
      const secret = (document.getElementById("secVltVal")?.value || "").trim();
      if (!ref || !secret) return window.OwnerUI.toast("Secret Ref aur Value dono daalein!", "warning");
      const r = await window.OwnerAPI.coreApi("/api/os/vault", "POST", { secret_ref: ref, secret });
      if (r.ok) {
        await loadSecurity();
        window.OwnerUI.toast(`🔐 Encrypted & Stored: ${ref}`, "success");
      }
    },

    revokeVault(ref) {
      window.OwnerUI.confirmAction({
        title: `Revoke Vault Secret?`,
        message: `"${ref}" permanently MongoDB Vault se delete ho jayega.`,
        confirmLabel: "🗑 Revoke",
        danger: true,
        onConfirm: async () => {
          const r = await window.OwnerAPI.coreApi("/api/os/vault", "DELETE", { secret_ref: ref });
          if (r.ok) { await loadSecurity(); window.OwnerUI.toast("🗑 Secret Revoked", "info"); }
        }
      });
    },

    async addAllowIp() {
      const ip = (document.getElementById("advNewIp")?.value || "").trim();
      if (!ip) return window.OwnerUI.toast("IP / CIDR daalein!", "warning");
      const list = [...((secData && secData.ipAllowlist) || []), ip];
      const r = await window.OwnerAPI.coreApi("/api/ops/security", "POST", { ipAllowlist: list });
      if (r.ok) { secData = r.data.security; window.OwnerUI.toast("✅ IP Added to Allowlist", "success"); window.SlideRouter.refresh(); }
    },

    async removeAllowIp(idx) {
      const list = [...((secData && secData.ipAllowlist) || [])];
      list.splice(idx, 1);
      const r = await window.OwnerAPI.coreApi("/api/ops/security", "POST", { ipAllowlist: list });
      if (r.ok) { secData = r.data.security; window.SlideRouter.refresh(); }
    },

    rotateRecoveryCodes() {
      window.OwnerUI.confirmAction({
        title: "Rotate Owner Recovery Codes?",
        message: "Purane break-glass codes invalidate ho jayenge aur 4 naye codes generate honge.",
        confirmLabel: "🔑 Generate New Codes",
        danger: true,
        onConfirm: async () => {
          const r = await window.OwnerAPI.coreApi("/api/ops/security", "POST", { rotateRecoveryCodes: true });
          if (r.ok) { secData = r.data.security; window.OwnerUI.toast("🔑 4 Fresh Recovery Codes Generated!", "success"); window.SlideRouter.refresh(); }
        }
      });
    },

    async createBackupNow() {
      const scope = document.getElementById("bkpScope")?.value || "Full OS + All MongoDB Collections (Secret-Free)";
      window.OwnerUI.toast("💾 Creating SHA-256 Verified MongoDB Snapshot...", "info");
      const r = await window.OwnerAPI.coreApi("/api/ops/backups", "POST", { scope });
      if (!r.ok) return window.OwnerUI.toast("❌ Backup failed", "error");
      await loadBackups();
      window.OwnerAPI.fetchLiveStats();
      window.OwnerUI.toast(`✅ Snapshot ${r.data.backup.id} Verified & Saved!`, "success");
    },

    async verifyBackup(id) {
      const r = await window.OwnerAPI.coreApi(`/api/ops/backups/${encodeURIComponent(id)}/verify`, "POST", {});
      if (r.ok && r.data.matched) {
        window.OwnerUI.toast(`✅ SHA-256 Match Verified (${r.data.records} records intact)!`, "success");
      } else {
        window.OwnerUI.toast("❌ Verification failed!", "error");
      }
    },

    async downloadBackup(id) {
      const r = await window.OwnerAPI.coreApi(`/api/ops/backups/${encodeURIComponent(id)}/download`, "GET");
      if (!r.ok) return window.OwnerUI.toast("❌ Download failed", "error");
      const blob = new Blob([JSON.stringify(r.data, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${id}_verified_backup.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      window.OwnerUI.toast(`📥 Downloaded ${id}`, "success");
    },

    deleteBackup(id) {
      window.OwnerUI.confirmAction({
        title: `Delete Backup ${id}?`,
        message: "Yeh snapshot MongoDB se permanently delete ho jayega.",
        confirmLabel: "🗑 Delete",
        danger: true,
        onConfirm: async () => {
          const r = await window.OwnerAPI.coreApi(`/api/ops/backups/${encodeURIComponent(id)}`, "DELETE");
          if (r.ok) { await loadBackups(); window.OwnerAPI.fetchLiveStats(); }
        }
      });
    }
  };

  // SLIDE 1: SECURITY MANAGEMENT
  window.SlideRouter.register("security_mgmt_hub", {
    title: "🛡️ Security Management",
    subtitle: "Module #9 • Zero-Trust Policies, Encrypted Vault & Immutable Audit",
    headerRight() { return `<button onclick="SecBkpMod.reloadSec()" class="btn-3d b-slate py-1.5 px-2.5 text-xs">🔄</button>`; },
    render() {
      if (needKey) return window.OwnerModAuth.renderKeyCard("SecBkpMod.reloadSec()");
      const s = secData || {};
      return `
        <div class="card-3d space-y-3 border-emerald-500/40 text-xs">
          <div class="font-black text-sm text-emerald-300">🔐 Core Security Policies (MongoDB Saved)</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div class="row-3d flex items-center justify-between"><b>2FA / MFA Required</b><div onclick="SecBkpMod.toggleSecBool('mfaRequired','2FA / MFA')" class="sw-3d ${s.mfaRequired ? "on" : ""}"></div></div>
            <div class="row-3d flex items-center justify-between"><b>Strict HTTPS Only</b><div onclick="SecBkpMod.toggleSecBool('strictHttpsOnly','Strict HTTPS')" class="sw-3d ${s.strictHttpsOnly ? "on" : ""}"></div></div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div><label class="font-bold text-slate-300">Session Timeout (Mins)</label><input id="secSessMin" type="number" value="${s.sessionTimeoutMins || 60}" class="inp-3d mt-1"></div>
            <div><label class="font-bold text-slate-300">API Rate Limit (RPM)</label><input id="secRpm" type="number" value="${s.rateLimitRpm || 120}" class="inp-3d mt-1"></div>
            <div class="flex items-end"><button onclick="SecBkpMod.saveSecLimits()" class="btn-3d b-green w-full py-2.5">💾 Save Limits</button></div>
          </div>
        </div>

        <div class="card-3d space-y-2.5 border-sky-500/40 text-xs">
          <div class="font-black text-sm text-sky-300">🔑 Write-Only Encrypted MongoDB Secret Vault (${vaultRefs.length})</div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input id="secVltRef" type="text" placeholder="vault://service/key" class="inp-3d font-mono">
            <input id="secVltVal" type="password" placeholder="Secret Value (Never shown back)" class="inp-3d">
            <button onclick="SecBkpMod.addVaultSecret()" class="btn-3d b-blue py-2">🔐 Encrypt & Save</button>
          </div>
          <div class="space-y-1.5">
            ${vaultRefs.map(r => `
              <div class="row-3d flex items-center justify-between gap-2">
                <span class="font-mono font-bold text-emerald-300">${esc(r.secret_ref)}</span>
                <button onclick="SecBkpMod.revokeVault('${esc(r.secret_ref)}')" class="btn-3d b-rose py-1 px-2.5 text-[10px]">🗑 Revoke</button>
              </div>`).join("")}
          </div>
        </div>

        <div class="card-3d space-y-2 border-indigo-500/40 text-xs">
          <div class="font-black text-sm text-indigo-300">📜 Immutable Redacted Audit Trail (${auditEvents.length})</div>
          <div class="space-y-1.5 max-h-72 overflow-y-auto">
            ${auditEvents.slice(0, 25).map(ev => `
              <div class="row-3d py-2 flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <span class="px-1.5 py-0.5 rounded bg-indigo-500/25 text-indigo-300 font-black text-[9.5px]">${esc(ev.action)}</span>
                  <b class="text-white ml-1">${esc(ev.resource)}</b>
                  <div class="text-[10px] text-slate-400 truncate">${esc(JSON.stringify(ev.details || {}))}</div>
                </div>
                <span class="text-[9.5px] text-slate-500 shrink-0">${esc(ev.at)}</span>
              </div>`).join("")}
          </div>
        </div>`;
    },
    onMount() { if (!loadedSec) loadSecurity(); }
  });

  // SLIDE 2: BACKUP & RECOVERY
  window.SlideRouter.register("backup_recovery_hub", {
    title: "💾 Backup & Recovery",
    subtitle: "Module #10 • Real MongoDB SHA-256 Verified Snapshots & JSON Export",
    headerRight() { return `<button onclick="SecBkpMod.reloadBkp()" class="btn-3d b-slate py-1.5 px-2.5 text-xs">🔄</button>`; },
    render() {
      if (needKey) return window.OwnerModAuth.renderKeyCard("SecBkpMod.reloadBkp()");
      return `
        <div class="card-3d space-y-3 border-cyan-500/40 text-xs">
          <div class="font-black text-sm text-cyan-300">💾 Create Real Verified MongoDB Backup Snapshot</div>
          <div class="flex flex-wrap gap-2">
            <select id="bkpScope" class="inp-3d flex-1 min-w-[200px]">
              <option>Full OS + All MongoDB Collections (Secret-Free)</option>
              <option>Coachings, Platforms & Finance Snapshot</option>
              <option>Infrastructure & Config Snapshot</option>
            </select>
            <button onclick="SecBkpMod.createBackupNow()" class="btn-3d b-green px-5 py-2.5">💾 Backup Now</button>
          </div>
        </div>

        <div class="space-y-2.5">
          ${backups.length ? backups.map(b => `
            <div class="card-3d space-y-2 border-emerald-500/40 text-xs">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <b class="font-mono text-sky-300 text-sm">${esc(b.id)}</b>
                  <span class="ml-1.5 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[9.5px] font-black">✅ SHA-256 VERIFIED</span>
                  <div class="text-white font-semibold mt-0.5">${esc(b.scope)} • ${b.sizeKb} KB • ${b.recordsCount} records</div>
                  <div class="text-[10px] font-mono text-slate-400 break-all">SHA-256: ${esc(b.sha256)} • ${esc(b.created_at)}</div>
                </div>
              </div>
              <div class="flex flex-wrap gap-2">
                <button onclick="SecBkpMod.verifyBackup('${esc(b.id)}')" class="btn-3d b-cyan py-1.5 px-3 text-[11px]">🔍 Verify Hash</button>
                <button onclick="SecBkpMod.downloadBackup('${esc(b.id)}')" class="btn-3d b-blue py-1.5 px-3 text-[11px]">📥 Download JSON</button>
                <button onclick="SecBkpMod.deleteBackup('${esc(b.id)}')" class="btn-3d b-rose py-1.5 px-3 text-[11px]">🗑 Delete</button>
              </div>
            </div>`).join("") : `<div class="card-3d text-center py-8 text-xs text-slate-400 font-bold">Abhi koi backup snapshot nahi bana hai — "💾 Backup Now" dabayein.</div>`}
        </div>`;
    },
    onMount() { if (!loadedBkp) loadBackups(); }
  });

  // SLIDE 3: ADVANCED SECURITY
  window.SlideRouter.register("adv_security_hub", {
    title: "🔐 Advanced Security Shield",
    subtitle: "Module #14 • SSRF Guard, IP Allowlist & Break-Glass Recovery Codes",
    headerRight() { return `<button onclick="SecBkpMod.reloadSec()" class="btn-3d b-slate py-1.5 px-2.5 text-xs">🔄</button>`; },
    render() {
      if (needKey) return window.OwnerModAuth.renderKeyCard("SecBkpMod.reloadSec()");
      const s = secData || {};
      const ips = s.ipAllowlist || [];
      const codes = s.recoveryCodes || [];

      return `
        <div class="card-3d space-y-2.5 border-rose-500/40 text-xs">
          <div class="font-black text-sm text-rose-300">🛡️ Active Threat & Perimeter Defenses</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div class="row-3d flex items-center justify-between"><div><b>SSRF Private-IP Shield</b><div class="text-[10px] text-slate-400">Blocks localhost/127.x/10.x/169.254</div></div><div onclick="SecBkpMod.toggleSecBool('ssrfShield','SSRF Shield')" class="sw-3d ${s.ssrfShield ? "on" : ""}"></div></div>
            <div class="row-3d flex items-center justify-between"><div><b>Brute-Force Auto-Block</b><div class="text-[10px] text-slate-400">Lock repeated invalid Master Keys</div></div><div onclick="SecBkpMod.toggleSecBool('autoBlockBruteForce','Brute-Force Guard')" class="sw-3d ${s.autoBlockBruteForce ? "on" : ""}"></div></div>
          </div>
        </div>

        <div class="card-3d space-y-2.5 border-sky-500/40 text-xs">
          <div class="font-black text-sm text-sky-300">🌐 Owner IP Allowlist (${ips.length})</div>
          <div class="flex gap-2">
            <input id="advNewIp" type="text" placeholder="e.g. 103.21.58.10 (Office / Home)" class="inp-3d flex-1 font-mono">
            <button onclick="SecBkpMod.addAllowIp()" class="btn-3d b-blue px-4">➕ Add IP</button>
          </div>
          <div class="space-y-1.5">
            ${ips.length ? ips.map((ip, i) => `
              <div class="row-3d py-2 flex items-center justify-between">
                <span class="font-mono text-sky-300 font-bold">${esc(ip)}</span>
                <button onclick="SecBkpMod.removeAllowIp(${i})" class="btn-3d b-rose py-1 px-2 text-[10px]">🗑</button>
              </div>`).join("") : `<div class="text-slate-400 text-center py-2">Allowlist empty (All Owner IPs allowed with Master Key).</div>`}
          </div>
        </div>

        <div class="card-3d space-y-2.5 border-amber-500/40 text-xs">
          <div class="flex items-center justify-between gap-2">
            <div class="font-black text-sm text-amber-300">🔑 Independent Break-Glass Recovery Codes</div>
            <button onclick="SecBkpMod.rotateRecoveryCodes()" class="btn-3d b-amber py-1.5 px-3 text-[11px]">🔄 Generate / Rotate</button>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
            ${codes.length ? codes.map(c => `<div class="row-3d text-center font-mono font-black text-amber-300 py-2">${esc(c)}</div>`).join("") : `<div class="col-span-full text-center text-slate-400 py-3">Click "Generate / Rotate" to create 4 offline break-glass recovery codes.</div>`}
          </div>
        </div>`;
    },
    onMount() { if (!loadedSec) loadSecurity(); }
  });

  window.OwnerOS.registerFolder({
    id: "security_mgmt", name: "Security Manager", subtitle: "Vault, 2FA & Audit", icon: "🛡️", color: "teal", order: 10,
    open: () => window.SlideRouter.open("security_mgmt_hub")
  });
  window.OwnerOS.registerFolder({
    id: "backup_recovery", name: "Backup & Recovery", subtitle: "SHA-256 Snapshots", icon: "💾", color: "cyan", order: 11,
    badge: () => (bkpBadge !== null ? `${bkpBadge} Snaps` : null),
    open: () => window.SlideRouter.open("backup_recovery_hub")
  });
  window.OwnerOS.registerFolder({
    id: "adv_security", name: "Advanced Security", subtitle: "IP Guard & Recovery", icon: "🔐", color: "rose", order: 15,
    open: () => window.SlideRouter.open("adv_security_hub")
  });

  fetchSummary();
})();
