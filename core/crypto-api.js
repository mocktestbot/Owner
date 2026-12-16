// =========================================================================
// CORE CRYPTO, DIRECT RENDER CONNECT & UNIVERSAL MONGODB CLIENT
// =========================================================================
window.OwnerAPI = (function () {
  const NODES_KEY = "raj_os_nodes_v1";
  const AES_SECRET = "RWA_E2E_AES256_TUNNEL_2026_KEY_22";
  const HMAC_SECRET = "RWA_HMAC_SHIELD_2026_ULTRA_KEY_22";

  function defaultCoreUrl() {
    return cleanBaseUrl((window.RAJ_OS_CONFIG && window.RAJ_OS_CONFIG.BACKEND_URL) || "https://raj-owner-os-backend.onrender.com");
  }

  const DEFAULT_NODES = {
    skyEdge: "https://rwa.godarark224.workers.dev/edge",
    skySlug: "rwa",
    hp11: "https://rwaweb-hp11.onrender.com",
    courseVault: "https://rwa-vault-api.uploder122.workers.dev",
    testVault: "https://pdfsownlaoder.onrender.com",
    ownerCore: ""
  };

  const liveStatus = {
    connected: false,
    authSynced: false,
    storage: "connecting",
    modulesLoaded: 0,
    moduleErrors: 0,
    lastSync: "",
    latencyMs: 0,
    message: "Connecting directly to Render + MongoDB...",
    mongo: null
  };

  function cleanBaseUrl(raw) {
    return String(raw || "")
      .trim()
      .replace(/\/+(health|ping|api\/os\/live-stats)\/?$/i, "")
      .replace(/\/+$/, "");
  }

  function getNodes() {
    try {
      const saved = JSON.parse(localStorage.getItem(NODES_KEY)) || {};
      const merged = { ...DEFAULT_NODES, ...saved };
      merged.ownerCore = cleanBaseUrl(merged.ownerCore) || defaultCoreUrl();
      return merged;
    } catch {
      return { ...DEFAULT_NODES, ownerCore: defaultCoreUrl() };
    }
  }

  function saveNodes(upd) {
    const next = { ...getNodes(), ...(upd || {}) };
    next.ownerCore = cleanBaseUrl(next.ownerCore) || defaultCoreUrl();
    if (next.skyEdge) next.skyEdge = cleanBaseUrl(next.skyEdge);
    if (next.hp11) next.hp11 = cleanBaseUrl(next.hp11);
    if (next.courseVault) next.courseVault = cleanBaseUrl(next.courseVault);
    if (next.testVault) next.testVault = cleanBaseUrl(next.testVault);
    localStorage.setItem(NODES_KEY, JSON.stringify(next));
    return next;
  }

  function getAdminKey() {
    return sessionStorage.getItem("raj_os_admin_key") || localStorage.getItem("sky_adm_key") || "";
  }

  function setAdminKey(k) {
    if (k && k.trim()) {
      sessionStorage.setItem("raj_os_admin_key", k.trim());
      localStorage.setItem("sky_adm_key", k.trim());
    } else {
      sessionStorage.removeItem("raj_os_admin_key");
      localStorage.removeItem("sky_adm_key");
    }
  }

  function getOwnerKey() {
    return (
      localStorage.getItem("raj_os_owner_key") ||
      sessionStorage.getItem("raj_os_owner_key") ||
      getAdminKey() ||
      ""
    );
  }

  function setOwnerKey(k) {
    const clean = String(k || "").trim();
    if (clean) {
      localStorage.setItem("raj_os_owner_key", clean);
      sessionStorage.setItem("raj_os_owner_key", clean);
    } else {
      localStorage.removeItem("raj_os_owner_key");
      sessionStorage.removeItem("raj_os_owner_key");
    }
  }

  function decryptEnvelope(json) {
    if (!json || typeof json !== "object" || typeof json.enc !== "string" || typeof CryptoJS === "undefined") {
      return json;
    }
    try {
      const parts = json.enc.split(":");
      if (parts.length < 2) return json;
      const iv = CryptoJS.enc.Base64.parse(parts[0]);
      const ct = CryptoJS.enc.Base64.parse(parts.slice(1).join(":"));
      const key = CryptoJS.SHA256(AES_SECRET);
      const dec = CryptoJS.AES.decrypt({ ciphertext: ct }, key, {
        iv, mode: CryptoJS.mode.CBC, padding: CryptoJS.pad.Pkcs7
      });
      return JSON.parse(dec.toString(CryptoJS.enc.Utf8));
    } catch {
      return json;
    }
  }

  function encryptEnvelope(obj) {
    if (typeof CryptoJS === "undefined") return obj;
    const iv = CryptoJS.lib.WordArray.random(16);
    const key = CryptoJS.SHA256(AES_SECRET);
    const enc = CryptoJS.AES.encrypt(JSON.stringify(obj || {}), key, {
      iv, mode: CryptoJS.mode.CBC, padding: CryptoJS.pad.Pkcs7
    });
    return {
      enc: `${CryptoJS.enc.Base64.stringify(iv)}:${CryptoJS.enc.Base64.stringify(enc.ciphertext)}`,
      v: 1
    };
  }

  async function fetchWithTimeout(url, opts = {}, timeoutMs = 24000) {
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    try {
      return await fetch(url, ctrl ? { ...opts, signal: ctrl.signal } : opts);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function applyMongoTelemetry(data, ms) {
    if (!data || typeof data !== "object") return;
    liveStatus.connected = true;
    liveStatus.latencyMs = ms;
    liveStatus.lastSync = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true });
    if (typeof data.modules_loaded === "number") liveStatus.modulesLoaded = data.modules_loaded;
    if (Array.isArray(data.loaded_modules)) liveStatus.modulesLoaded = data.loaded_modules.length;
    if (typeof data.module_errors === "number") liveStatus.moduleErrors = data.module_errors;
    if (data.mongo && typeof data.mongo === "object") {
      liveStatus.mongo = data.mongo;
      liveStatus.storage = data.mongo.storage || "mongodb";
    } else if (data.storage) {
      liveStatus.storage = data.storage;
    }
    liveStatus.message = `Live (${liveStatus.storage.toUpperCase()} • ${ms}ms)`;
  }

  // DIRECT AUTO-CONNECT LIVE STATS (Works immediately on page load, zero clicks!)
  async function fetchLiveStats(customUrl = "") {
    const base = cleanBaseUrl(customUrl || getNodes().ownerCore);
    if (!base) {
      liveStatus.connected = false;
      liveStatus.message = "Backend URL missing";
      return { ok: false, status: 0, ms: 0, data: null };
    }

    const t0 = performance.now();
    try {
      let r = await fetchWithTimeout(`${base}/api/os/live-stats?_t=${Date.now()}`, { method: "GET", cache: "no-store" }, 24000);
      let ms = Math.round(performance.now() - t0);
      if (r.ok) {
        const data = await r.json().catch(() => null);
        if (data && data.ok) {
          applyMongoTelemetry(data, ms);
          window.DesktopHome?.renderLiveStatsStrip?.();
          window.DesktopHome?.refreshCloudBadge?.();
          return { ok: true, status: r.status, ms, data };
        }
      }

      // Graceful fallback to /health if backend hasn't been updated to v1.2 yet
      r = await fetchWithTimeout(`${base}/health?_t=${Date.now()}`, { method: "GET", cache: "no-store" }, 24000);
      ms = Math.round(performance.now() - t0);
      const h = await r.json().catch(() => null);
      if (r.ok && h && h.ok) {
        applyMongoTelemetry(h, ms);
        window.DesktopHome?.renderLiveStatsStrip?.();
        window.DesktopHome?.refreshCloudBadge?.();
        return { ok: true, status: r.status, ms, data: h, legacyHealth: true };
      }
      liveStatus.connected = false;
      liveStatus.message = `HTTP ${r.status}`;
      window.DesktopHome?.renderLiveStatsStrip?.();
      window.DesktopHome?.refreshCloudBadge?.();
      return { ok: false, status: r.status, ms, data: h };
    } catch (e) {
      const ms = Math.round(performance.now() - t0);
      liveStatus.connected = false;
      liveStatus.message = String(e).includes("AbortError") ? "Render waking up (Tap Refresh)" : "Backend unreachable / Check URL";
      window.DesktopHome?.renderLiveStatsStrip?.();
      window.DesktopHome?.refreshCloudBadge?.();
      return { ok: false, status: 0, ms, data: { message: liveStatus.message } };
    }
  }

  async function checkCoreHealth(customUrl = "") {
    return fetchLiveStats(customUrl);
  }

  async function coreApi(path, method = "GET", body = null, overrides = {}) {
    const base = cleanBaseUrl(overrides.baseUrl || getNodes().ownerCore);
    const key = String(overrides.ownerKey ?? getOwnerKey()).trim();
    if (!base) {
      return { ok: false, status: 0, ms: 0, data: { ok: false, message: "Owner Backend URL set nahi hai" } };
    }
    if (!key) {
      return { ok: false, status: 401, ms: 0, data: { ok: false, message: "OWNER_MASTER_KEY enter karein" } };
    }

    const p = path.startsWith("/") ? path : `/${path}`;
    const sep = p.includes("?") ? "&" : "?";
    const fullUrl = `${base}${p}${sep}_e=1`;
    const headers = {
      "X-Owner-Key": key,
      "X-Raj-Admin-Key": key,
      "X-RWA-Enc": "1",
      Accept: "application/json"
    };
    const opts = { method, headers, cache: "no-store" };
    if (body !== null && method !== "GET" && method !== "HEAD") {
      headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(encryptEnvelope(body));
    }

    const t0 = performance.now();
    try {
      const r = await fetchWithTimeout(fullUrl, opts, 24000);
      const raw = await r.json().catch(() => ({ ok: false, message: `HTTP ${r.status}` }));
      const data = decryptEnvelope(raw);
      const ms = Math.round(performance.now() - t0);
      const ok = Boolean(r.ok && data && data.ok !== false);
      if (ok) {
        liveStatus.authSynced = true;
        applyMongoTelemetry(data, ms);
        window.DesktopHome?.renderLiveStatsStrip?.();
        window.DesktopHome?.refreshCloudBadge?.();
      } else if (r.status === 401) {
        liveStatus.authSynced = false;
      }
      return { ok, status: r.status, ms, data };
    } catch (e) {
      return { ok: false, status: 0, ms: Math.round(performance.now() - t0), data: { ok: false, message: String(e) } };
    }
  }

  async function signedGet(fullUrl) {
    try {
      const u = new URL(fullUrl);
      const ts = String(Math.floor(Date.now() / 1000));
      const sig = typeof CryptoJS !== "undefined"
        ? CryptoJS.HmacSHA256(`GET:${u.pathname}:${ts}:`, HMAC_SECRET).toString(CryptoJS.enc.Hex).toLowerCase()
        : "";
      const t0 = performance.now();
      const r = await fetchWithTimeout(fullUrl, {
        headers: { "X-RWA-Ts": ts, "X-RWA-Sign": sig, "X-RWA-Enc": "1", "X-RWA-Device": "raj_owner_os" },
        cache: "no-store"
      }, 15000);
      const raw = await r.json().catch(() => null);
      return { ok: r.ok, status: r.status, ms: Math.round(performance.now() - t0), data: decryptEnvelope(raw) };
    } catch (e) {
      return { ok: false, status: 0, ms: 0, data: null, error: String(e) };
    }
  }

  async function skyAdmin(path, method = "GET", body = null) {
    const base = cleanBaseUrl(getNodes().skyEdge);
    const sep = path.includes("?") ? "&" : "?";
    const fullUrl = `${base}${path}${sep}_e=1`;
    const headers = { "X-Raj-Admin-Key": getAdminKey(), Accept: "application/json" };
    const opts = { method, headers, cache: "no-store" };
    if (body !== null && method !== "GET") {
      headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(encryptEnvelope(body));
    }
    try {
      const r = await fetchWithTimeout(fullUrl, opts, 20000);
      const raw = await r.json().catch(() => ({ ok: false, message: `HTTP ${r.status}` }));
      const data = decryptEnvelope(raw);
      return { ok: r.ok && data && data.ok !== false, status: r.status, data };
    } catch (e) {
      return { ok: false, status: 0, data: { ok: false, message: String(e) } };
    }
  }

  return {
    cleanBaseUrl,
    getNodes,
    saveNodes,
    getAdminKey,
    setAdminKey,
    getOwnerKey,
    setOwnerKey,
    getStatus: () => ({ ...liveStatus }),
    fetchLiveStats,
    checkCoreHealth,
    coreApi,
    decryptEnvelope,
    encryptEnvelope,
    signedGet,
    skyAdmin
  };
})();

// =========================================================================
// UNIVERSAL MONGODB HELPER FOR ALL FUTURE DROP-IN MODULES (window.OwnerDB)
// Example: await OwnerDB.save("coachings", { id: "rwa", name: "RWA Sky" })
// =========================================================================
window.OwnerDB = {
  async list(collection, limit = 300) {
    const r = await window.OwnerAPI.coreApi(`/api/os/store/${encodeURIComponent(collection)}?limit=${limit}`, "GET");
    return r.ok && r.data && Array.isArray(r.data.items) ? r.data.items : [];
  },
  async save(collection, item) {
    return window.OwnerAPI.coreApi(`/api/os/store/${encodeURIComponent(collection)}`, "POST", item);
  },
  async remove(collection, id) {
    return window.OwnerAPI.coreApi(`/api/os/store/${encodeURIComponent(collection)}/${encodeURIComponent(id)}`, "DELETE");
  }
};
