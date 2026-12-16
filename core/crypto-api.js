// =========================================================================
// CORE CRYPTO & DIRECT RENDER BACKEND CLIENT (core/crypto-api.js)
// Calls ONLY /health for live stats (ZERO 404s in Network tab!)
// =========================================================================
window.OwnerAPI = (function () {
  const NODES_KEY = "raj_os_nodes_v1";
  const AES_SECRET = "RWA_E2E_AES256_TUNNEL_2026_KEY_22";
  const HMAC_SECRET = "RWA_HMAC_SHIELD_2026_ULTRA_KEY_22";

  function cleanBaseUrl(raw) {
    return String(raw || "")
      .trim()
      .replace(/\/+(health|ping|api\/os\/live-stats)\/?$/i, "")
      .replace(/\/+$/, "");
  }

  function defaultCoreUrl() {
    return cleanBaseUrl((window.RAJ_OS_CONFIG && window.RAJ_OS_CONFIG.BACKEND_URL) || "https://mock-bot-l091.onrender.com");
  }

  const liveStatus = {
    connected: false,
    service: "raj-owner-os-backend",
    storage: "connecting",
    modulesLoaded: 0,
    moduleErrors: 0,
    latencyMs: 0,
    lastSync: "",
    message: "Connecting...",
    mongo: null
  };

  function getNodes() {
    try {
      const saved = JSON.parse(localStorage.getItem(NODES_KEY)) || {};
      return {
        ...saved,
        ownerCore: cleanBaseUrl(saved.ownerCore) || defaultCoreUrl()
      };
    } catch {
      return { ownerCore: defaultCoreUrl() };
    }
  }

  function saveNodes(upd) {
    const next = { ...getNodes(), ...(upd || {}) };
    next.ownerCore = cleanBaseUrl(next.ownerCore) || defaultCoreUrl();
    localStorage.setItem(NODES_KEY, JSON.stringify(next));
    return next;
  }

  function getOwnerKey() {
    return (
      localStorage.getItem("raj_os_owner_key") ||
      sessionStorage.getItem("raj_os_owner_key") ||
      localStorage.getItem("sky_adm_key") ||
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

  // SINGLE CLEAN /health POLL — ZERO 404 ERRORS!
  async function fetchLiveStats(customUrl = "") {
    const base = cleanBaseUrl(customUrl || getNodes().ownerCore);
    if (!base) return { ok: false };

    const t0 = performance.now();
    try {
      const r = await fetchWithTimeout(`${base}/health?_t=${Date.now()}`, { method: "GET", cache: "no-store" }, 24000);
      const ms = Math.round(performance.now() - t0);
      const data = await r.json().catch(() => null);
      if (r.ok && data && data.ok) {
        liveStatus.connected = true;
        liveStatus.service = data.service || "raj-owner-os-backend";
        liveStatus.storage = data.storage || "mongodb";
        liveStatus.modulesLoaded = Number(data.modules_loaded || 0);
        liveStatus.moduleErrors = Number(data.module_errors || 0);
        liveStatus.latencyMs = ms;
        liveStatus.lastSync = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true });
        liveStatus.mongo = data.mongo || null;
        liveStatus.message = "Online";
      } else {
        liveStatus.connected = false;
        liveStatus.message = `HTTP ${r.status}`;
      }
      window.DesktopHome?.renderLiveStatsStrip?.();
      window.DesktopHome?.refreshCloudDot?.();
      return { ok: liveStatus.connected, status: r.status, ms, data };
    } catch (e) {
      liveStatus.connected = false;
      liveStatus.message = String(e).includes("AbortError") ? "Waking up..." : "Offline / Retrying";
      window.DesktopHome?.renderLiveStatsStrip?.();
      window.DesktopHome?.refreshCloudDot?.();
      return { ok: false, status: 0, error: String(e) };
    }
  }

  // Authenticated AES-256 encrypted API call for all future drop-in modules
  async function coreApi(path, method = "GET", body = null) {
    const base = getNodes().ownerCore;
    const key = getOwnerKey();
    if (!base || !key) {
      return { ok: false, status: 401, data: { ok: false, message: "Backend URL ya OWNER_MASTER_KEY set nahi hai" } };
    }
    const p = path.startsWith("/") ? path : `/${path}`;
    const sep = p.includes("?") ? "&" : "?";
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
    try {
      const r = await fetchWithTimeout(`${base}${p}${sep}_e=1`, opts, 24000);
      const raw = await r.json().catch(() => ({ ok: false, message: `HTTP ${r.status}` }));
      const data = decryptEnvelope(raw);
      return { ok: Boolean(r.ok && data && data.ok !== false), status: r.status, data };
    } catch (e) {
      return { ok: false, status: 0, data: { ok: false, message: String(e) } };
    }
  }

  async function signedGet(fullUrl) {
    try {
      const u = new URL(fullUrl);
      const ts = String(Math.floor(Date.now() / 1000));
      const sig = typeof CryptoJS !== "undefined"
        ? CryptoJS.HmacSHA256(`GET:${u.pathname}:${ts}:`, HMAC_SECRET).toString(CryptoJS.enc.Hex).toLowerCase()
        : "";
      const r = await fetchWithTimeout(fullUrl, {
        headers: { "X-RWA-Ts": ts, "X-RWA-Sign": sig, "X-RWA-Enc": "1", "X-RWA-Device": "raj_owner_os" },
        cache: "no-store"
      }, 15000);
      const raw = await r.json().catch(() => null);
      return { ok: r.ok, status: r.status, data: decryptEnvelope(raw) };
    } catch (e) {
      return { ok: false, status: 0, data: null, error: String(e) };
    }
  }

  return {
    cleanBaseUrl,
    getNodes,
    saveNodes,
    getOwnerKey,
    setOwnerKey,
    getStatus: () => ({ ...liveStatus }),
    fetchLiveStats,
    coreApi,
    decryptEnvelope,
    encryptEnvelope,
    signedGet
  };
})();

// Universal MongoDB Helper for all upcoming drop-in modules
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
