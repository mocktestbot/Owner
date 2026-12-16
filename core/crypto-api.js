// =========================================================================
// CORE CRYPTO & MULTI-NODE API CLIENT (core/crypto-api.js)
// Shared by all future drop-in modules (Sky Edge, HP11, Course Vault, Test Vault)
// =========================================================================
window.OwnerAPI = (function () {
  const NODES_KEY = "raj_os_nodes_v1";
  const AES_SECRET = "RWA_E2E_AES256_TUNNEL_2026_KEY_22";
  const HMAC_SECRET = "RWA_HMAC_SHIELD_2026_ULTRA_KEY_22";

  const DEFAULT_NODES = {
    skyEdge: "https://rwa.godarark224.workers.dev/edge",
    skySlug: "rwa",
    hp11: "https://rwaweb-hp11.onrender.com",
    courseVault: "https://rwa-vault-api.uploder122.workers.dev",
    testVault: "https://pdfsownlaoder.onrender.com",
    ownerCore: ""
  };

  function getNodes() {
    try {
      return { ...DEFAULT_NODES, ...(JSON.parse(localStorage.getItem(NODES_KEY)) || {}) };
    } catch {
      return { ...DEFAULT_NODES };
    }
  }

  function saveNodes(upd) {
    const merged = { ...getNodes(), ...(upd || {}) };
    localStorage.setItem(NODES_KEY, JSON.stringify(merged));
    return merged;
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

  async function signedGet(fullUrl) {
    try {
      const u = new URL(fullUrl);
      const ts = String(Math.floor(Date.now() / 1000));
      const sig = typeof CryptoJS !== "undefined"
        ? CryptoJS.HmacSHA256(`GET:${u.pathname}:${ts}:`, HMAC_SECRET).toString(CryptoJS.enc.Hex).toLowerCase()
        : "";
      const t0 = performance.now();
      const r = await fetch(fullUrl, {
        headers: { "X-RWA-Ts": ts, "X-RWA-Sign": sig, "X-RWA-Enc": "1", "X-RWA-Device": "raj_owner_os" },
        cache: "no-store"
      });
      const raw = await r.json().catch(() => null);
      return { ok: r.ok, status: r.status, ms: Math.round(performance.now() - t0), data: decryptEnvelope(raw) };
    } catch (e) {
      return { ok: false, status: 0, ms: 0, data: null, error: String(e) };
    }
  }

  async function skyAdmin(path, method = "GET", body = null) {
    const base = getNodes().skyEdge.replace(/\/+$/, "");
    const sep = path.includes("?") ? "&" : "?";
    const fullUrl = `${base}${path}${sep}_e=1`;
    const headers = { "X-Raj-Admin-Key": getAdminKey(), Accept: "application/json" };
    const opts = { method, headers, cache: "no-store" };
    if (body !== null && method !== "GET") {
      headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(encryptEnvelope(body));
    }
    try {
      const r = await fetch(fullUrl, opts);
      const raw = await r.json().catch(() => ({ ok: false, message: `HTTP ${r.status}` }));
      const data = decryptEnvelope(raw);
      return { ok: r.ok && data && data.ok !== false, status: r.status, data };
    } catch (e) {
      return { ok: false, status: 0, data: { ok: false, message: String(e) } };
    }
  }

  return { getNodes, saveNodes, getAdminKey, setAdminKey, decryptEnvelope, encryptEnvelope, signedGet, skyAdmin };
})();
