// =========================================================================
// UNIVERSAL SERVER STUDIO v3 (modules/mod-server-studio.js)
// - Folder-Based 3D Workspace (9 Clean Sub-Folders inside every Server)
// - 0ms Local-First Instant Auto-Save + Debounced Background MongoDB Sync
// - Zero-Render Testing via Cloudflare Edge Proxy / Direct Browser Fetch
// - Manual Add, Inline Edit, Toggle ON/OFF, Delete + Single Link Check
// - Built-in Hinglish Explanation for EVERY Folder & EVERY API Endpoint
// =========================================================================
(function registerServerStudioV3() {
  const esc = window.OwnerUI.esc;
  const LS_SERVERS = "raj_studio_v3_servers";
  const LS_LOGS = "raj_studio_v3_logs";
  const LS_SYNC_META = "raj_studio_v3_sync_meta";

  const ROLE_EXPLANATIONS = {
    auth_login: "Login / Token Capture API: User login ya handshake karke naya Authorization Token aur Session Cookies laati hai (401 aane par auto-refresh ke kaam aati hai).",
    courses_list: "Courses List API: Portal ke saare Free aur Paid batches/courses ki list (ID, Title, Price, Thumbnail) laati hai.",
    subjects_list: "Subjects List API: Selected course ({{course_id}}) ke andar jitne subjects hain unki list nikal kar deti hai.",
    content_list: "Videos & PDFs API: Selected subject ({{subject_id}}) ke andar ki live/recorded classes, video URLs aur PDF notes laati hai.",
    test_series: "Test Series / CBT API: Mock tests list, attempt.json, terms.json aur questions JSON fetch karti hai.",
    user_profile: "User Profile & Tokens API (e.g. HP11): Student ki profile, enrolled batches, phone aur active JWT tokens check karti hai.",
    health: "Health / Status Check API: Server online hai ya nahi aur kitne ms mein respond kar raha hai — yeh check karti hai.",
    custom: "Custom API Endpoint: Is link par custom request bhej kar response inspect aur map kar sakte hain."
  };

  let servers = readJson(LS_SERVERS, []);
  let logs = readJson(LS_LOGS, []);
  let syncMeta = readJson(LS_SYNC_META, { dirtyIds: [], lastCloudSync: "" });

  let activeServerId = "";
  let selectedEpId = "";
  let editEpId = "";
  let editHdrIdx = -1;
  let editCkIdx = -1;
  let execMode = "cf_edge"; // cf_edge | direct | render
  let lastTestBundle = null;
  let batchResults = {}; // epId -> { ok, status_code, latency_ms, at }
  let listFilter = "all";
  let listSearch = "";
  let syncTimer = null;
  let pulledOnce = false;

  function readJson(key, fallback) {
    try {
      const v = JSON.parse(localStorage.getItem(key));
      return v !== null && v !== undefined ? v : fallback;
    } catch { return fallback; }
  }

  function persistLocal(dirtyServerId = "") {
    try {
      localStorage.setItem(LS_SERVERS, JSON.stringify(servers));
      localStorage.setItem(LS_LOGS, JSON.stringify(logs.slice(0, 200)));
      if (dirtyServerId && !syncMeta.dirtyIds.includes(dirtyServerId)) {
        syncMeta.dirtyIds.push(dirtyServerId);
      }
      localStorage.setItem(LS_SYNC_META, JSON.stringify(syncMeta));
    } catch {}
    spawnPublishedFolders();
    window.DesktopHome?.renderFoldersGrid?.();
  }

  function makeBlankServer(name = "New Platform Server") {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "custom_srv";
    const defaultProxy = (window.RAJ_OS_CONFIG && window.RAJ_OS_CONFIG.CF_STUDIO_PROXY) || "https://apna.tmock730.workers.dev/proxy";
    return {
      schema: "raj_server_studio_v2",
      id: `${slug}_${Date.now().toString(36).slice(-4)}`,
      identity: {
        name,
        slug,
        category: "Coaching / Web App",
        type: "coaching_website",
        icon: "🌐",
        color: "cyan",
        portalUrl: "",
        shareUrl: ""
      },
      server: {
        baseUrl: "",
        apiPrefix: "",
        proxyWorkerUrl: defaultProxy,
        useProxyByDefault: true,
        timeoutMs: 10000,
        decryptMode: "none"
      },
      headers: [
        { key: "User-Agent", value: "Mozilla/5.0 (Android 14; Mobile)", enabled: true },
        { key: "Accept", value: "application/json, text/plain, */*", enabled: true }
      ],
      cookies: [],
      variables: {
        uid: "",
        user_token: "",
        course_id: ""
      },
      captureAuth: {
        enabled: true,
        loginEndpointId: "",
        extractTokenPath: "$.data.token",
        saveToVar: "user_token",
        autoCaptureCookies: true,
        autoRetryOn401: true
      },
      endpoints: [
        {
          id: "ep_health",
          name: "Health / Status Check",
          role: "health",
          explanation: ROLE_EXPLANATIONS.health,
          method: "GET",
          path: "/health",
          body: null,
          responseMap: { type: "single", rootPath: "$", fields: {} },
          onClickOpenEndpoint: "",
          passParam: {}
        }
      ],
      publish: {
        published: false,
        env: "draft",
        spawnFolder: true
      },
      updated_at: nowIst()
    };
  }

  function nowIst() {
    try {
      return new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true });
    } catch { return new Date().toLocaleTimeString(); }
  }

  function findServer(sid) {
    return servers.find(s => String(s.id) === String(sid)) || null;
  }

  function resolveVars(str, varsMap) {
    let out = String(str || "");
    Object.entries(varsMap || {}).forEach(([k, v]) => {
      out = out.split(`{{${k}}}`).join(String(v ?? ""));
    });
    return out;
  }

  function buildFinalUrl(s, ep, extraVars = {}) {
    const vars = { ...(s.variables || {}), ...(extraVars || {}) };
    const base = resolveVars((s.server && s.server.baseUrl) || "", vars).trim().replace(/\/+$/, "");
    const prefix = resolveVars((s.server && s.server.apiPrefix) || "", vars).trim();
    let path = resolveVars((ep && ep.path) || "/", vars).trim();
    if (!path.startsWith("/")) path = "/" + path;
    if (/^https?:\/\//i.test(path.slice(1))) return path.slice(1);
    return `${base}${prefix}${path}`;
  }

  function extractJsonPath(obj, pathExpr) {
    if (obj === null || obj === undefined) return null;
    let clean = String(pathExpr || "").trim();
    if (!clean || clean === "$" || clean === "$.") return obj;
    if (clean.startsWith("$")) clean = clean.slice(1);
    clean = clean.replace(/^\.+/, "");
    if (!clean) return obj;
    let cur = obj;
    for (const part of clean.split(".")) {
      if (cur && typeof cur === "object" && part in cur) cur = cur[part];
      else if (Array.isArray(cur) && /^\d+$/.test(part) && Number(part) < cur.length) cur = cur[Number(part)];
      else return null;
    }
    return cur;
  }

  function mapResponseBody(parsedBody, respMap) {
    const rm = respMap || {};
    const type = String(rm.type || "auto").toLowerCase();
    const rootPath = String(rm.rootPath || "$").trim();
    const fields = rm.fields && typeof rm.fields === "object" ? rm.fields : {};
    const target = extractJsonPath(parsedBody, rootPath);
    if (target === null || target === undefined) return { matched: false, items: [], record: null };

    if (type === "list" || (type === "auto" && Array.isArray(target))) {
      const arr = Array.isArray(target) ? target : [target];
      const items = arr.slice(0, 60).map((row, idx) => {
        if (!row || typeof row !== "object") return { _index: idx, value: row };
        const out = { _raw: row };
        const fkeys = Object.keys(fields);
        if (fkeys.length) {
          fkeys.forEach(k => { out[k] = extractJsonPath(row, fields[k]); });
        } else {
          Object.keys(row).slice(0, 8).forEach(k => { out[k] = row[k]; });
        }
        return out;
      });
      return { matched: true, type: "list", count: arr.length, items };
    }
    if (typeof target === "object") {
      const rec = { _raw: target };
      const fkeys = Object.keys(fields);
      if (fkeys.length) fkeys.forEach(k => { rec[k] = extractJsonPath(target, fields[k]); });
      else Object.assign(rec, target);
      return { matched: true, type: "single", record: rec, items: [] };
    }
    return { matched: true, type: "scalar", value: target, items: [] };
  }

  function diagnoseError(status, errMsg, via) {
    if (status === 401) return "401 Unauthorized: Token ya Login Session expire ho gaya hai. Folder 5 (Get Header & Cookies) mein login endpoint run karke naya token capture karein.";
    if (status === 403) return "403 Forbidden: Target server ne request block ki hai. Cloudflare Proxy ON karein ya Folder 2 (Headers: Referer/User-Agent/Auth-Key) aur Folder 4 (Cookies) check karein.";
    if (status === 404) return "404 Not Found: Base URL + API Prefix + Endpoint Path mil kar galat URL bana rahe hain. Live Final URL check karein.";
    if (status >= 500) return `HTTP ${status} Server Error: Target server side crash ya overload hua hai. Thodi der baad retry karein ya body format check karein.`;
    if (status === 0 && via === "direct_browser") return "CORS / Network Block: Direct browser fetch ko target site ne block kiya hai. Execution Mode ko '☁️ CF Edge Proxy' par switch karein!";
    if (status === 0) return `Network / Timeout Error: ${errMsg || "Server reachable nahi hai"}. URL HTTPS se start hona chahiye aur Proxy Worker online hona chahiye.`;
    return errMsg || `HTTP ${status} Error`;
  }

  function logLocalError(s, ep, bundle) {
    const entry = {
      id: "LOG-" + Date.now().toString(36).slice(-5).toUpperCase(),
      serverId: s.id,
      serverName: (s.identity && s.identity.name) || s.id,
      endpointId: ep.id,
      endpointName: ep.name,
      method: bundle.method,
      url: bundle.url,
      status: bundle.status_code,
      latencyMs: bundle.latency_ms,
      via: bundle.via,
      errorMessage: bundle.error_message || `HTTP ${bundle.status_code}`,
      diagnosis: diagnoseError(bundle.status_code, bundle.error_message, bundle.via),
      sentHeaders: bundle.sent_headers || {},
      responseHeaders: bundle.response_headers || {},
      responsePreview: String(bundle.raw_body || "").slice(0, 1200),
      at: nowIst()
    };
    logs.unshift(entry);
    logs = logs.slice(0, 200);
    persistLocal();
  }

  function spawnPublishedFolders() {
    servers.forEach(s => {
      const pub = s.publish || {};
      if (!pub.published || pub.spawnFolder === false) return;
      const ident = s.identity || {};
      window.OwnerOS.registerFolder({
        id: `pub_srv_${s.id}`,
        name: ident.name || s.id,
        subtitle: ident.category || "Published Server",
        icon: ident.icon || "🌐",
        color: ident.color || "indigo",
        order: 30,
        badge: () => (pub.env ? pub.env.toUpperCase() : "LIVE"),
        open: () => {
          activeServerId = s.id;
          selectedEpId = ((s.endpoints || [])[0] || {}).id || "";
          window.SlideRouter.open("studio_f_test", { serverId: s.id });
        }
      });
    });
  }

  // Background debounced cloud sync (NEVER blocks UI, keeps Render load ultra-low!)
  function scheduleQuietCloudSync(sid) {
    persistLocal(sid);
    if (!window.OwnerAPI.getOwnerKey()) return;
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(async () => {
      const target = findServer(sid);
      if (!target) return;
      const r = await window.OwnerAPI.coreApi("/api/studio/servers", "POST", target);
      if (r.ok) {
        syncMeta.dirtyIds = syncMeta.dirtyIds.filter(x => x !== sid);
        syncMeta.lastCloudSync = nowIst();
        persistLocal();
      }
    }, 4500);
  }

  async function pullFromCloudOnce() {
    if (pulledOnce || !window.OwnerAPI.getOwnerKey()) return;
    pulledOnce = true;
    const r = await window.OwnerAPI.coreApi("/api/studio/servers", "GET");
    if (r.ok && r.data && Array.isArray(r.data.servers)) {
      const localMap = new Map(servers.map(s => [s.id, s]));
      r.data.servers.forEach(cs => {
        if (!syncMeta.dirtyIds.includes(cs.id)) {
          localMap.set(cs.id, cs);
        }
      });
      servers = Array.from(localMap.values());
      syncMeta.lastCloudSync = nowIst();
      persistLocal();
      window.SlideRouter.refresh();
    }
  }

  function triggerDownload(filename, obj) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  // ==================== 3-MODE LIVE EXECUTOR (0% RENDER BY DEFAULT!) ====================
  async function runSingleEndpointTest(s, ep, runtimeVars = {}, mode = execMode, autoSaveCaptured = false) {
    const vars = { ...(s.variables || {}), ...(runtimeVars || {}) };
    const finalUrl = buildFinalUrl(s, ep, runtimeVars);
    const method = String(ep.method || "GET").toUpperCase();

    if (!/^https:\/\//i.test(finalUrl)) {
      return {
        ok: false, status_code: 400, latency_ms: 0, size_bytes: 0, method, url: finalUrl,
        via: mode, error_message: "Valid HTTPS Base URL + Path required hai (e.g. https://api.example.com/health)",
        sent_headers: {}, response_headers: {}, captured_cookies: [], raw_body: "", mapped: { matched: false, items: [] }
      };
    }

    // Build headers & cookie header
    const sentHeaders = {};
    (s.headers || []).forEach(h => {
      if (h && h.enabled !== false && h.key) {
        sentHeaders[resolveVars(h.key, vars).trim()] = resolveVars(h.value || "", vars).trim();
      }
    });
    const ckPairs = (s.cookies || [])
      .filter(c => c && c.enabled !== false && c.name)
      .map(c => `${resolveVars(c.name, vars).trim()}=${resolveVars(c.value || "", vars).trim()}`);
    if (ckPairs.length && !sentHeaders.Cookie && !sentHeaders.cookie) {
      sentHeaders.Cookie = ckPairs.join("; ");
    }

    let reqBody = null;
    if (method !== "GET" && ep.body !== null && ep.body !== undefined && ep.body !== "") {
      const rawStr = typeof ep.body === "string" ? resolveVars(ep.body, vars) : resolveVars(JSON.stringify(ep.body), vars);
      try { reqBody = JSON.parse(rawStr); } catch { reqBody = rawStr; }
    }

    const t0 = performance.now();
    let bundle = null;

    // MODE 1: CLOUDFLARE EDGE PROXY (0% RENDER DEPENDENCY!)
    if (mode === "cf_edge") {
      const proxyBase = resolveVars((s.server && s.server.proxyWorkerUrl) || (window.RAJ_OS_CONFIG && window.RAJ_OS_CONFIG.CF_STUDIO_PROXY) || "", vars).trim().replace(/\/+$/, "");
      if (!proxyBase) {
        return runSingleEndpointTest(s, ep, runtimeVars, "direct", autoSaveCaptured);
      }
      // Try upgraded /studio-exec POST first (supports full custom headers, cookies & Set-Cookie!)
      const execUrl = proxyBase.replace(/\/proxy$/i, "") + "/studio-exec";
      try {
        const r = await fetch(execUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ method, url: finalUrl, headers: sentHeaders, body: reqBody, timeoutMs: (s.server && s.server.timeoutMs) || 10000 })
        });
        const j = await r.json().catch(() => null);
        if (r.ok && j && typeof j.status_code === "number") {
          bundle = { ...j, via: "cloudflare_edge", sent_headers: sentHeaders, method, url: finalUrl };
        }
      } catch {}

      // Fallback to simple ?url= proxy if user hasn't deployed /studio-exec worker yet
      if (!bundle) {
        try {
          const sep = proxyBase.includes("?") ? "&" : "?";
          const r2 = await fetch(`${proxyBase}${sep}url=${encodeURIComponent(finalUrl)}`, { method: method === "GET" ? "GET" : method, cache: "no-store" });
          const txt = await r2.text();
          const ms = Math.round(performance.now() - t0);
          const rh = {};
          r2.headers.forEach((v, k) => { rh[k] = v; });
          bundle = {
            ok: r2.ok, status_code: r2.status, latency_ms: ms, size_bytes: txt.length,
            method, url: finalUrl, via: "cloudflare_proxy_simple",
            sent_headers: sentHeaders, response_headers: rh, captured_cookies: [],
            raw_body: txt.slice(0, 120000), error_message: r2.ok ? "" : `HTTP ${r2.status}`
          };
        } catch (e) {
          bundle = {
            ok: false, status_code: 0, latency_ms: Math.round(performance.now() - t0), size_bytes: 0,
            method, url: finalUrl, via: "cloudflare_edge",
            sent_headers: sentHeaders, response_headers: {}, captured_cookies: [],
            raw_body: "", error_message: `CF Proxy Error: ${e.message}`
          };
        }
      }
    }

    // MODE 2: DIRECT BROWSER FETCH (0% RENDER DEPENDENCY!)
    else if (mode === "direct") {
      try {
        const safeHdrs = {};
        Object.entries(sentHeaders).forEach(([k, v]) => {
          if (!["cookie", "user-agent", "referer", "origin", "host"].includes(k.toLowerCase())) safeHdrs[k] = v;
        });
        const opts = { method, headers: safeHdrs, cache: "no-store" };
        if (reqBody !== null && method !== "GET") {
          opts.body = typeof reqBody === "string" ? reqBody : JSON.stringify(reqBody);
          if (!safeHdrs["Content-Type"]) safeHdrs["Content-Type"] = "application/json";
        }
        const r = await fetch(finalUrl, opts);
        const txt = await r.text();
        const ms = Math.round(performance.now() - t0);
        const rh = {};
        r.headers.forEach((v, k) => { rh[k] = v; });
        bundle = {
          ok: r.ok, status_code: r.status, latency_ms: ms, size_bytes: txt.length,
          method, url: finalUrl, via: "direct_browser",
          sent_headers: safeHdrs, response_headers: rh, captured_cookies: [],
          raw_body: txt.slice(0, 120000), error_message: r.ok ? "" : `HTTP ${r.status}`
        };
      } catch (e) {
        bundle = {
          ok: false, status_code: 0, latency_ms: Math.round(performance.now() - t0), size_bytes: 0,
          method, url: finalUrl, via: "direct_browser",
          sent_headers: sentHeaders, response_headers: {}, captured_cookies: [],
          raw_body: "", error_message: String(e)
        };
      }
    }

    // MODE 3: RENDER BACKEND (Optional — for Vault Secrets & 401 Server-Side Healing)
    else {
      // Sync latest server config to Render before testing
      await window.OwnerAPI.coreApi("/api/studio/servers", "POST", s);
      const r = await window.OwnerAPI.coreApi(`/api/studio/servers/${encodeURIComponent(s.id)}/test`, "POST", {
        endpointId: ep.id, variables: runtimeVars, autoSaveCaptured
      });
      if (r.ok && r.data && r.data.result) {
        bundle = { ...r.data.result, via: "render_backend" };
      } else {
        bundle = {
          ok: false, status_code: r.status || 0, latency_ms: Math.round(performance.now() - t0), size_bytes: 0,
          method, url: finalUrl, via: "render_backend",
          sent_headers: sentHeaders, response_headers: {}, captured_cookies: [],
          raw_body: "", error_message: (r.data && r.data.message) || `Render HTTP ${r.status}`
        };
      }
    }

    // Parse JSON + Run Response Mapper + Capture Token/Cookies!
    let parsedJson = null;
    try {
      let txt = String(bundle.raw_body || "");
      if ((s.server && s.server.decryptMode) === "base64_json") {
        txt = atob(txt.trim());
      }
      parsedJson = JSON.parse(txt);
      bundle.raw_body = JSON.stringify(parsedJson, null, 2);
      bundle.is_json = true;
    } catch {
      bundle.is_json = false;
    }

    bundle.mapped = parsedJson ? mapResponseBody(parsedJson, ep.responseMap) : { matched: false, items: [] };
    bundle.diagnosis = bundle.ok ? "" : diagnoseError(bundle.status_code, bundle.error_message, bundle.via);
    bundle.endpointId = ep.id;
    bundle.endpointName = ep.name;
    bundle.endpointExplanation = ep.explanation || ROLE_EXPLANATIONS[ep.role] || "";
    bundle.timestamp_ist = nowIst();

    // Auto-save captured cookies / token if enabled
    if (autoSaveCaptured && bundle.ok) {
      let changed = false;
      if (Array.isArray(bundle.captured_cookies) && bundle.captured_cookies.length) {
        const map = new Map((s.cookies || []).map(c => [c.name, c]));
        bundle.captured_cookies.forEach(cc => map.set(cc.name, { name: cc.name, value: cc.value, domain: cc.domain || "", enabled: true }));
        s.cookies = Array.from(map.values());
        changed = true;
      }
      if (parsedJson && s.captureAuth && s.captureAuth.extractTokenPath) {
        const tok = extractJsonPath(parsedJson, s.captureAuth.extractTokenPath);
        if (tok) {
          s.variables = { ...(s.variables || {}), [s.captureAuth.saveToVar || "user_token"]: String(tok) };
          changed = true;
        }
      }
      if (changed) scheduleQuietCloudSync(s.id);
    }

    batchResults[ep.id] = { ok: bundle.ok, status_code: bundle.status_code, latency_ms: bundle.latency_ms, at: bundle.timestamp_ist };
    if (!bundle.ok) logLocalError(s, ep, bundle);
    return bundle;
  }

  // ==================== PUBLIC CONTROLLER (window.StudioV3) ====================
  window.StudioV3 = {
    setFilter(f) { listFilter = f; window.SlideRouter.refresh(); },
    setSearch(q) { listSearch = String(q || "").trim().toLowerCase(); window.SlideRouter.refresh(); },
    setExecMode(m) { execMode = m; window.SlideRouter.refresh(); },
    selectEndpoint(eid) { selectedEpId = eid; window.SlideRouter.refresh(); },

    createNewServer() {
      const s = makeBlankServer("New Platform Server");
      servers.unshift(s);
      activeServerId = s.id;
      selectedEpId = s.endpoints[0].id;
      scheduleQuietCloudSync(s.id);
      window.OwnerUI.toast("➕ New Server Created Instantly (0ms Local)!", "success");
      window.SlideRouter.open("server_studio_hub", { serverId: s.id });
    },

    openServerHub(sid) {
      const s = findServer(sid);
      if (!s) return;
      activeServerId = s.id;
      selectedEpId = ((s.endpoints || [])[0] || {}).id || "";
      window.SlideRouter.open("server_studio_hub", { serverId: s.id });
    },

    // ---- SYNC TO MONGODB ON DEMAND (LOW RENDER DEPENDENCY!) ----
    async syncAllToCloud() {
      if (!window.OwnerAPI.getOwnerKey()) {
        const k = prompt("Render wala OWNER_MASTER_KEY daalein (1-time save):");
        if (!k || !k.trim()) return;
        window.OwnerAPI.setOwnerKey(k.trim());
      }
      window.OwnerUI.toast("☁️ Syncing servers with MongoDB...", "info");
      let okCnt = 0;
      for (const s of servers) {
        const r = await window.OwnerAPI.coreApi("/api/studio/servers", "POST", s);
        if (r.ok) okCnt++;
      }
      syncMeta.dirtyIds = [];
      syncMeta.lastCloudSync = nowIst();
      persistLocal();
      window.OwnerAPI.fetchLiveStats();
      window.OwnerUI.toast(`🟢 ${okCnt}/${servers.length} Servers Synced to MongoDB!`, "success");
      window.SlideRouter.refresh();
    },

    async pullFromCloud() {
      if (!window.OwnerAPI.getOwnerKey()) {
        const k = prompt("Render wala OWNER_MASTER_KEY daalein:");
        if (!k || !k.trim()) return;
        window.OwnerAPI.setOwnerKey(k.trim());
      }
      pulledOnce = false;
      window.OwnerUI.toast("⬇️ Fetching servers from MongoDB...", "info");
      await pullFromCloudOnce();
      window.OwnerUI.toast(`✅ Loaded ${servers.length} Servers`, "success");
    },

    // ---- LIVE AUTO-SET FOR BASE URL, IDENTITY & PROXY (0ms Instant!) ----
    autoUpdateBase(sid) {
      const s = findServer(sid);
      if (!s) return;
      s.identity = {
        ...(s.identity || {}),
        name: (document.getElementById("bName")?.value || "").trim() || "Untitled Server",
        slug: (document.getElementById("bSlug")?.value || "").trim().toLowerCase(),
        category: (document.getElementById("bCat")?.value || "Coaching / App").trim(),
        icon: (document.getElementById("bIcon")?.value || "🌐").trim() || "🌐",
        color: document.getElementById("bColor")?.value || "cyan",
        portalUrl: (document.getElementById("bPortal")?.value || "").trim(),
        shareUrl: (document.getElementById("bShare")?.value || "").trim()
      };
      s.server = {
        ...(s.server || {}),
        baseUrl: (document.getElementById("bBaseUrl")?.value || "").trim(),
        apiPrefix: (document.getElementById("bPrefix")?.value || "").trim(),
        proxyWorkerUrl: (document.getElementById("bProxy")?.value || "").trim(),
        timeoutMs: Math.max(1500, Number(document.getElementById("bTimeout")?.value || 10000)),
        decryptMode: document.getElementById("bDecode")?.value || "none",
        useProxyByDefault: Boolean(document.getElementById("bUseProxy")?.checked)
      };
      s.updated_at = nowIst();
      scheduleQuietCloudSync(sid);
      const prevEl = document.getElementById("bLivePreviewUrl");
      if (prevEl) prevEl.textContent = buildFinalUrl(s, (s.endpoints || [])[0] || { path: "/health" });
    },

    addVariable(sid) {
      const s = findServer(sid);
      if (!s) return;
      const k = (document.getElementById("newVarKey")?.value || "").trim();
      const v = (document.getElementById("newVarVal")?.value || "").trim();
      if (!k) return window.OwnerUI.toast("Variable Key daalein (e.g. uid ya user_token)", "warning");
      s.variables = { ...(s.variables || {}), [k]: v };
      scheduleQuietCloudSync(sid);
      window.OwnerUI.toast(`✅ {{${k}}} Added!`, "success");
      window.SlideRouter.refresh();
    },

    updateVariableInline(sid, key, val) {
      const s = findServer(sid);
      if (!s) return;
      s.variables = { ...(s.variables || {}), [key]: val };
      scheduleQuietCloudSync(sid);
    },

    deleteVariable(sid, key) {
      const s = findServer(sid);
      if (!s || !s.variables) return;
      delete s.variables[key];
      scheduleQuietCloudSync(sid);
      window.SlideRouter.refresh();
    },

    // ---- HEADERS (ADD, PRESET, INLINE EDIT, TOGGLE ON/OFF, DELETE) ----
    addHeader(sid, presetKey = "", presetVal = "") {
      const s = findServer(sid);
      if (!s) return;
      const key = (presetKey || document.getElementById("hNewKey")?.value || "").trim();
      const value = (presetVal || document.getElementById("hNewVal")?.value || "").trim();
      if (!key) return window.OwnerUI.toast("Header Key required hai!", "warning");
      s.headers = [...(s.headers || []), { key, value, enabled: true }];
      scheduleQuietCloudSync(sid);
      window.OwnerUI.toast(`🧾 Header "${key}" Added!`, "success");
      window.SlideRouter.refresh();
    },

    startEditHeader(idx) { editHdrIdx = idx; window.SlideRouter.refresh(); },

    saveEditHeader(sid, idx) {
      const s = findServer(sid);
      if (!s || !s.headers || !s.headers[idx]) return;
      const key = (document.getElementById(`hEdKey_${idx}`)?.value || "").trim();
      const value = (document.getElementById(`hEdVal_${idx}`)?.value || "").trim();
      if (!key) return window.OwnerUI.toast("Header Key blank nahi ho sakta", "warning");
      s.headers[idx] = { ...s.headers[idx], key, value };
      editHdrIdx = -1;
      scheduleQuietCloudSync(sid);
      window.OwnerUI.toast("✅ Header Updated!", "success");
      window.SlideRouter.refresh();
    },

    toggleHeader(sid, idx) {
      const s = findServer(sid);
      if (!s || !s.headers || !s.headers[idx]) return;
      s.headers[idx].enabled = s.headers[idx].enabled === false ? true : false;
      scheduleQuietCloudSync(sid);
      window.SlideRouter.refresh();
    },

    deleteHeader(sid, idx) {
      const s = findServer(sid);
      if (!s) return;
      s.headers.splice(idx, 1);
      editHdrIdx = -1;
      scheduleQuietCloudSync(sid);
      window.SlideRouter.refresh();
    },

    // ---- COOKIES (ADD, RAW PASTE SPLIT, INLINE EDIT, TOGGLE, DELETE) ----
    addCookie(sid) {
      const s = findServer(sid);
      if (!s) return;
      const name = (document.getElementById("cNewName")?.value || "").trim();
      const value = (document.getElementById("cNewVal")?.value || "").trim();
      const domain = (document.getElementById("cNewDom")?.value || "").trim();
      if (!name) return window.OwnerUI.toast("Cookie Name required hai!", "warning");
      s.cookies = [...(s.cookies || []), { name, value, domain, enabled: true }];
      scheduleQuietCloudSync(sid);
      window.OwnerUI.toast(`🍪 Cookie "${name}" Added!`, "success");
      window.SlideRouter.refresh();
    },

    importRawCookieString(sid) {
      const s = findServer(sid);
      const raw = (document.getElementById("cRawPaste")?.value || "").trim();
      if (!s || !raw) return window.OwnerUI.toast("Raw cookie string paste karein (e.g. a=1; b=2)", "warning");
      const map = new Map((s.cookies || []).map(c => [c.name, c]));
      let cnt = 0;
      raw.replace(/^Cookie:\s*/i, "").split(";").forEach(pair => {
        const eq = pair.indexOf("=");
        if (eq > 0) {
          const n = pair.slice(0, eq).trim();
          const v = pair.slice(eq + 1).trim();
          if (n) { map.set(n, { name: n, value: v, domain: "", enabled: true }); cnt++; }
        }
      });
      s.cookies = Array.from(map.values());
      scheduleQuietCloudSync(sid);
      window.OwnerUI.toast(`🍪 ${cnt} Cookies Auto-Split & Saved!`, "success");
      window.SlideRouter.refresh();
    },

    startEditCookie(idx) { editCkIdx = idx; window.SlideRouter.refresh(); },

    saveEditCookie(sid, idx) {
      const s = findServer(sid);
      if (!s || !s.cookies || !s.cookies[idx]) return;
      s.cookies[idx] = {
        ...s.cookies[idx],
        name: (document.getElementById(`cEdName_${idx}`)?.value || "").trim(),
        value: (document.getElementById(`cEdVal_${idx}`)?.value || "").trim(),
        domain: (document.getElementById(`cEdDom_${idx}`)?.value || "").trim()
      };
      editCkIdx = -1;
      scheduleQuietCloudSync(sid);
      window.OwnerUI.toast("🍪 Cookie Updated!", "success");
      window.SlideRouter.refresh();
    },

    toggleCookie(sid, idx) {
      const s = findServer(sid);
      if (!s || !s.cookies || !s.cookies[idx]) return;
      s.cookies[idx].enabled = s.cookies[idx].enabled === false ? true : false;
      scheduleQuietCloudSync(sid);
      window.SlideRouter.refresh();
    },

    deleteCookie(sid, idx) {
      const s = findServer(sid);
      if (!s) return;
      s.cookies.splice(idx, 1);
      editCkIdx = -1;
      scheduleQuietCloudSync(sid);
      window.SlideRouter.refresh();
    },

    // ---- ENDPOINTS (ADD, INLINE EDIT, DELETE, 1-TAP CHECK LINK, EXPLANATION) ----
    fillDefaultRoleExp() {
      const role = document.getElementById("epNewRole")?.value || "custom";
      const box = document.getElementById("epNewExp");
      if (box) box.value = ROLE_EXPLANATIONS[role] || ROLE_EXPLANATIONS.custom;
    },

    addOrUpdateEndpoint(sid, existingId = "") {
      const s = findServer(sid);
      if (!s) return;
      const pfx = existingId ? `epEd_` : `epNew`;
      const name = (document.getElementById(existingId ? `${pfx}Name` : "epNewName")?.value || "").trim();
      const method = document.getElementById(existingId ? `${pfx}Method` : "epNewMethod")?.value || "GET";
      const path = (document.getElementById(existingId ? `${pfx}Path` : "epNewPath")?.value || "").trim();
      const role = document.getElementById(existingId ? `${pfx}Role` : "epNewRole")?.value || "custom";
      const explanation = (document.getElementById(existingId ? `${pfx}Exp` : "epNewExp")?.value || ROLE_EXPLANATIONS[role] || "").trim();
      const bodyRaw = (document.getElementById(existingId ? `${pfx}Body` : "epNewBody")?.value || "").trim();
      const nextEp = (document.getElementById(existingId ? `${pfx}Next` : "epNewNext")?.value || "").trim();
      const passKey = (document.getElementById(existingId ? `${pfx}PKey` : "epNewPKey")?.value || "").trim();
      const passSrc = (document.getElementById(existingId ? `${pfx}PSrc` : "epNewPSrc")?.value || "id").trim();

      if (!name || !path) return window.OwnerUI.toast("Endpoint Name aur Path required hai!", "warning");

      let bodyObj = null;
      if (bodyRaw) { try { bodyObj = JSON.parse(bodyRaw); } catch { bodyObj = bodyRaw; } }

      const epObj = {
        id: existingId || ("ep_" + Date.now().toString(36).slice(-5)),
        name, method, path: path.startsWith("/") || /^https?:\/\//i.test(path) ? path : `/${path}`,
        role, explanation, body: bodyObj,
        onClickOpenEndpoint: nextEp,
        passParam: passKey ? { [passKey]: passSrc } : {},
        responseMap: existingId
          ? ((s.endpoints.find(x => x.id === existingId) || {}).responseMap || { type: "list", rootPath: "$", fields: {} })
          : { type: "list", rootPath: "$.data", fields: { id: "id", title: "title" } }
      };

      if (existingId) {
        s.endpoints = (s.endpoints || []).map(x => x.id === existingId ? epObj : x);
        editEpId = "";
        window.OwnerUI.toast(`✅ Endpoint "${name}" Updated!`, "success");
      } else {
        s.endpoints = [...(s.endpoints || []), epObj];
        selectedEpId = epObj.id;
        window.OwnerUI.toast(`🔗 Endpoint "${name}" Added!`, "success");
      }
      scheduleQuietCloudSync(sid);
      window.SlideRouter.refresh();
    },

    startEditEndpoint(epId) { editEpId = epId; window.SlideRouter.refresh(); },
    cancelEditEndpoint() { editEpId = ""; window.SlideRouter.refresh(); },

    deleteEndpoint(sid, epId) {
      const s = findServer(sid);
      if (!s) return;
      s.endpoints = (s.endpoints || []).filter(x => x.id !== epId);
      if (selectedEpId === epId) selectedEpId = (s.endpoints[0] || {}).id || "";
      editEpId = "";
      scheduleQuietCloudSync(sid);
      window.SlideRouter.refresh();
    },

    // 1-TAP SINGLE LINK CHECK FROM ENDPOINTS FOLDER!
    async checkSingleLinkNow(sid, epId) {
      selectedEpId = epId;
      window.SlideRouter.open("studio_f_test", { serverId: sid });
      await this.runLiveTest(sid);
    },

    // BATCH CHECK ALL LINKS ONE BY ONE!
    async checkAllLinks(sid) {
      const s = findServer(sid);
      if (!s || !(s.endpoints || []).length) return window.OwnerUI.toast("Koi endpoint nahi hai!", "warning");
      window.OwnerUI.toast(`⚡ Checking all ${s.endpoints.length} links (${execMode})...`, "info");
      let okCnt = 0;
      for (const ep of s.endpoints) {
        const res = await runSingleEndpointTest(s, ep, {}, execMode, false);
        if (res.ok) okCnt++;
      }
      window.OwnerUI.toast(`✅ Link Check Done: ${okCnt}/${s.endpoints.length} Working!`, okCnt === s.endpoints.length ? "success" : "warning");
      window.SlideRouter.refresh();
    },

    // ---- CAPTURE HEADERS & COOKIES ----
    saveCaptureConfig(sid) {
      const s = findServer(sid);
      if (!s) return;
      s.captureAuth = {
        enabled: true,
        loginEndpointId: document.getElementById("capEpSel")?.value || "",
        extractTokenPath: (document.getElementById("capTokPath")?.value || "$.data.token").trim(),
        saveToVar: (document.getElementById("capSaveVar")?.value || "user_token").trim(),
        autoCaptureCookies: Boolean(document.getElementById("capAutoCk")?.checked),
        autoRetryOn401: Boolean(document.getElementById("capAuto401")?.checked)
      };
      scheduleQuietCloudSync(sid);
      window.OwnerUI.toast("💾 Capture Rules Auto-Saved!", "success");
    },

    async runCaptureNow(sid) {
      this.saveCaptureConfig(sid);
      const s = findServer(sid);
      const epId = (s && s.captureAuth && s.captureAuth.loginEndpointId) || selectedEpId || ((s.endpoints || [])[0] || {}).id;
      const ep = (s.endpoints || []).find(e => e.id === epId);
      if (!ep) return window.OwnerUI.toast("Pehle Login/Probe endpoint select karein!", "warning");
      window.OwnerUI.toast("🎣 Running Probe to Capture Headers, Cookies & Token...", "info");
      lastTestBundle = await runSingleEndpointTest(s, ep, {}, execMode, true);
      window.OwnerUI.toast(
        lastTestBundle.ok
          ? `🟢 Captured ${(lastTestBundle.captured_cookies || []).length} Cookies & ${Object.keys(lastTestBundle.response_headers || {}).length} Headers!`
          : `🔴 Probe Failed: HTTP ${lastTestBundle.status_code}`,
        lastTestBundle.ok ? "success" : "warning"
      );
      window.SlideRouter.refresh();
    },

    quickSaveCapturedCookie(sid, name, value, domain = "") {
      const s = findServer(sid);
      if (!s) return;
      const map = new Map((s.cookies || []).map(c => [c.name, c]));
      map.set(name, { name, value, domain, enabled: true });
      s.cookies = Array.from(map.values());
      scheduleQuietCloudSync(sid);
      window.OwnerUI.toast(`🍪 Saved "${name}" to Cookies Folder!`, "success");
    },

    quickSaveHeaderToVar(sid, key, value) {
      const s = findServer(sid);
      if (!s) return;
      const vKey = key.toLowerCase().replace(/[^a-z0-9]+/g, "_");
      s.variables = { ...(s.variables || {}), [vKey]: value };
      scheduleQuietCloudSync(sid);
      window.OwnerUI.toast(`✅ Saved as {{${vKey}}} in Variables!`, "success");
    },

    // ---- RESPONSE MAPPER ----
    saveMapper(sid, epId) {
      const s = findServer(sid);
      if (!s) return;
      const type = document.getElementById("rmType")?.value || "list";
      const rootPath = (document.getElementById("rmRoot")?.value || "$").trim();
      let fields = {};
      try { fields = JSON.parse(document.getElementById("rmFields")?.value || "{}"); }
      catch { return window.OwnerUI.toast("Fields JSON invalid hai!", "warning"); }
      s.endpoints = (s.endpoints || []).map(e => e.id === epId ? { ...e, responseMap: { type, rootPath, fields } } : e);
      scheduleQuietCloudSync(sid);
      window.OwnerUI.toast("🗺️ Response Mapper Auto-Saved!", "success");
      window.SlideRouter.refresh();
    },

    // ---- LIVE TESTING RUNNER ----
    async runLiveTest(sid, overrideVars = null) {
      const s = findServer(sid);
      if (!s) return;
      const ep = (s.endpoints || []).find(e => e.id === selectedEpId) || (s.endpoints || [])[0];
      if (!ep) return window.OwnerUI.toast("Pehle Endpoints folder mein koi link add karein!", "warning");

      let rVars = overrideVars || {};
      if (!overrideVars) {
        const raw = (document.getElementById("tRuntimeVars")?.value || "").trim();
        if (raw) {
          try { rVars = JSON.parse(raw); } catch { return window.OwnerUI.toast("Runtime Vars JSON invalid hai!", "warning"); }
        }
      }
      const saveCap = Boolean(document.getElementById("tSaveCap")?.checked);
      window.OwnerUI.toast(`🧪 Testing [${ep.method}] via ${execMode.toUpperCase()}...`, "info");
      lastTestBundle = await runSingleEndpointTest(s, ep, rVars, execMode, saveCap);
      window.SlideRouter.refresh();
    },

    async drillDown(sid, nextEpId, pMapEnc, itemEnc) {
      const pMap = JSON.parse(decodeURIComponent(pMapEnc));
      const item = JSON.parse(decodeURIComponent(itemEnc));
      const nextVars = {};
      Object.entries(pMap || {}).forEach(([k, src]) => {
        nextVars[k] = item[src] ?? item._raw?.[src] ?? "";
      });
      selectedEpId = nextEpId;
      window.SlideRouter.refresh();
      await this.runLiveTest(sid, nextVars);
    },

    copyText(txt, label = "Copied") {
      try { navigator.clipboard.writeText(txt); window.OwnerUI.toast(`📋 ${label}!`, "success"); } catch {}
    },

    // ---- JSON DOWNLOAD, UPLOAD AUTO-FILL, PUBLISH & DELETE ----
    downloadServerFormat(sid = "") {
      const s = sid ? findServer(sid) : makeBlankServer("Example Coaching Portal");
      const slug = (s.identity && s.identity.slug) || "server_studio";
      triggerDownload(`${slug}_studio_format.json`, s);
      window.OwnerUI.toast(`📥 Downloaded ${slug}_studio_format.json`, "success");
    },

    triggerJsonUpload(sid = "") {
      const inp = document.getElementById("ssV3JsonUpload");
      if (!inp) return;
      inp.dataset.targetSid = sid || "";
      inp.value = "";
      inp.click();
    },

    async handleJsonUpload(ev) {
      const file = ev.target?.files?.[0];
      if (!file) return;
      const targetSid = ev.target.dataset.targetSid || "";
      try {
        const parsed = JSON.parse(await file.text());
        if (!parsed || typeof parsed !== "object") throw new Error("Invalid JSON");
        const base = targetSid ? (findServer(targetSid) || makeBlankServer()) : makeBlankServer();
        const ident = { ...(base.identity || {}), ...(parsed.identity || {}) };
        if (!ident.name) ident.name = parsed.name || file.name.replace(/\.json$/i, "");
        if (!ident.slug) ident.slug = ident.name.toLowerCase().replace(/[^a-z0-9]+/g, "_");

        const eps = (Array.isArray(parsed.endpoints) ? parsed.endpoints : base.endpoints).map(e => ({
          ...e,
          explanation: e.explanation || ROLE_EXPLANATIONS[e.role] || ROLE_EXPLANATIONS.custom
        }));

        const merged = {
          ...base, ...parsed,
          id: targetSid || parsed.id || ident.slug,
          identity: ident,
          server: { ...(base.server || {}), ...(parsed.server || {}) },
          headers: Array.isArray(parsed.headers) ? parsed.headers : base.headers,
          cookies: Array.isArray(parsed.cookies) ? parsed.cookies : base.cookies,
          variables: { ...(base.variables || {}), ...(parsed.variables || {}) },
          captureAuth: { ...(base.captureAuth || {}), ...(parsed.captureAuth || {}) },
          endpoints: eps,
          publish: { ...(base.publish || {}), ...(parsed.publish || {}) },
          updated_at: nowIst()
        };

        const idx = servers.findIndex(x => x.id === merged.id);
        if (idx >= 0) servers[idx] = merged;
        else servers.unshift(merged);

        activeServerId = merged.id;
        selectedEpId = (merged.endpoints[0] || {}).id || "";
        scheduleQuietCloudSync(merged.id);
        window.OwnerUI.toast(`✅ Auto-Filled "${ident.name}" (${eps.length} APIs, ${merged.headers.length} Headers)!`, "success");
        window.SlideRouter.replace("server_studio_hub", { serverId: merged.id });
      } catch (err) {
        window.OwnerUI.toast(`❌ JSON Error: ${err.message}`, "error");
      }
    },

    async publishServer(sid, publishFlag = true) {
      const s = findServer(sid);
      if (!s) return;
      const env = document.getElementById("pEnv")?.value || "production";
      const spawnFolder = document.getElementById("pSpawn") ? Boolean(document.getElementById("pSpawn").checked) : true;
      s.publish = { published: publishFlag, env: publishFlag ? env : "draft", spawnFolder, published_at: publishFlag ? nowIst() : "" };
      persistLocal(sid);

      // Push to Render/MongoDB so it automatically appears in All Coachings!
      if (window.OwnerAPI.getOwnerKey()) {
        await window.OwnerAPI.coreApi("/api/studio/servers", "POST", s);
        const r = await window.OwnerAPI.coreApi(`/api/studio/servers/${encodeURIComponent(sid)}/publish`, "POST", { published: publishFlag, env, spawnFolder });
        if (r.ok) {
          syncMeta.dirtyIds = syncMeta.dirtyIds.filter(x => x !== sid);
          syncMeta.lastCloudSync = nowIst();
          persistLocal();
          window.OwnerAPI.fetchLiveStats();
        }
      }
      window.OwnerUI.toast(publishFlag ? `🚀 Published! "${s.identity.name}" ab All Coachings mein live hai!` : "⏸ Unpublished", "success");
      window.SlideRouter.refresh();
    },

    cloneServer(sid) {
      const orig = findServer(sid);
      if (!orig) return;
      const copy = JSON.parse(JSON.stringify(orig));
      copy.id = `${orig.id}_copy_${Date.now().toString(36).slice(-3)}`;
      copy.identity.name = `${orig.identity.name} (Clone)`;
      copy.identity.slug = `${orig.identity.slug}_copy`;
      copy.publish = { published: false, env: "draft", spawnFolder: false };
      servers.unshift(copy);
      scheduleQuietCloudSync(copy.id);
      window.OwnerUI.toast("📋 Server Cloned!", "success");
      window.SlideRouter.replace("server_studio_hub", { serverId: copy.id });
    },

    deleteServer(sid) {
      const s = findServer(sid);
      if (!s) return;
      window.OwnerUI.confirmAction({
        title: `Delete "${s.identity.name}"?`,
        message: "Server local + MongoDB dono se delete ho jayega.",
        confirmLabel: "🗑 Delete",
        danger: true,
        onConfirm: async () => {
          servers = servers.filter(x => x.id !== sid);
          persistLocal();
          if (window.OwnerAPI.getOwnerKey()) {
            await window.OwnerAPI.coreApi(`/api/studio/servers/${encodeURIComponent(sid)}`, "DELETE");
          }
          window.OwnerUI.toast("🗑 Server Deleted", "info");
          window.SlideRouter.back();
        }
      });
    },

    downloadLogsJson(sid = "") {
      const rows = sid ? logs.filter(l => l.serverId === sid) : logs;
      triggerDownload(`${sid || "all_servers"}_error_logs.json`, {
        schema: "raj_server_logs_v2",
        serverId: sid || "all",
        exportedAt: nowIst(),
        total: rows.length,
        logs: rows
      });
      window.OwnerUI.toast(`📥 Downloaded ${rows.length} Error Logs JSON!`, "success");
    },

    clearLogs(sid = "") {
      logs = sid ? logs.filter(l => l.serverId !== sid) : [];
      persistLocal();
      window.OwnerUI.toast("🗑 Logs Cleared", "info");
      window.SlideRouter.refresh();
    }
  };

  // ==================== SLIDE 0: SERVERS LIST (HOME OF SERVER STUDIO) ====================
  window.SlideRouter.register("server_studio_list", {
    title: "🖥️ Server Studio",
    subtitle: "Folder-Based API Engine • 0ms Local-First • Low Render Load",
    headerRight() {
      const dirty = syncMeta.dirtyIds.length;
      return `
        <button onclick="StudioV3.syncAllToCloud()" class="btn-3d ${dirty ? "b-amber" : "b-cyan"} py-1.5 px-2.5 text-xs" title="Sync to MongoDB">☁️${dirty ? ` (${dirty})` : ""}</button>
        <button onclick="StudioV3.createNewServer()" class="btn-3d b-green py-1.5 px-2.5 text-xs">➕ New</button>
      `;
    },
    render() {
      const filtered = servers.filter(s => {
        const pub = Boolean((s.publish || {}).published);
        if (listFilter === "published" && !pub) return false;
        if (listFilter === "draft" && pub) return false;
        const blob = `${s.id} ${(s.identity || {}).name || ""} ${(s.server || {}).baseUrl || ""}`.toLowerCase();
        return !listSearch || blob.includes(listSearch);
      });

      return `
        <input id="ssV3JsonUpload" type="file" accept="application/json,.json" class="hidden" onchange="StudioV3.handleJsonUpload(event)">

        <div class="card-3d space-y-2.5 border-cyan-500/40 text-xs">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="font-black text-sky-300">⚡ Instant Mode (Local-First • 0ms Lag)</div>
            <div class="flex flex-wrap gap-1.5">
              <button onclick="StudioV3.downloadServerFormat('')" class="btn-3d b-cyan py-1.5 px-2.5 text-[11px]">📥 Format JSON</button>
              <button onclick="StudioV3.triggerJsonUpload('')" class="btn-3d b-purple py-1.5 px-2.5 text-[11px]">📤 Upload JSON</button>
              <button onclick="StudioV3.pullFromCloud()" class="btn-3d b-slate py-1.5 px-2.5 text-[11px]">⬇️ Cloud Pull</button>
              <button onclick="StudioV3.downloadLogsJson('')" class="btn-3d b-amber py-1.5 px-2.5 text-[11px]">📥 Logs (${logs.length})</button>
            </div>
          </div>
          <input type="text" value="${esc(listSearch)}" oninput="StudioV3.setSearch(this.value)" placeholder="🔍 Search server name, slug ya URL..." class="inp-3d">
          <div class="flex gap-2 overflow-x-auto pb-1">
            <button onclick="StudioV3.setFilter('all')" class="chip-3d ${listFilter === "all" ? "active" : ""}">All (${servers.length})</button>
            <button onclick="StudioV3.setFilter('published')" class="chip-3d ${listFilter === "published" ? "active" : ""}">🚀 Published</button>
            <button onclick="StudioV3.setFilter('draft')" class="chip-3d ${listFilter === "draft" ? "active" : ""}">📝 Draft</button>
          </div>
        </div>

        <div class="folders-grid-4d">
          ${filtered.length ? filtered.map(s => {
            const ident = s.identity || {};
            const pub = s.publish || {};
            const errCnt = logs.filter(l => l.serverId === s.id).length;
            return `
              <div class="folder-4d" onclick="StudioV3.openServerHub('${esc(s.id)}')">
                <span class="folder-badge-4d ${pub.published ? "ok" : ""}">${pub.published ? "LIVE" : `${(s.endpoints || []).length} APIs`}</span>
                <div class="ico-4d g-${esc(ident.color || "cyan")}">${esc(ident.icon || "🌐")}</div>
                <div class="font-black text-sm text-white leading-tight truncate w-full">${esc(ident.name || s.id)}</div>
                <div class="text-[10px] text-slate-400 font-bold truncate w-full">${errCnt ? `🚨 ${errCnt} Errors` : esc((s.server && s.server.baseUrl) || "Tap to Setup")}</div>
              </div>`;
          }).join("") : `
            <div class="card-3d col-span-full text-center py-10 space-y-3 border-sky-500/30">
              <div class="text-4xl">🖥️</div>
              <div class="font-black text-sm text-white">Koi Server Added Nahi Hai</div>
              <div class="text-xs text-slate-400">Manual naya server banayein ya Format JSON download karke upload karein.</div>
              <div class="flex justify-center gap-2">
                <button onclick="StudioV3.createNewServer()" class="btn-3d b-green text-xs">➕ Create New Server</button>
                <button onclick="StudioV3.triggerJsonUpload('')" class="btn-3d b-purple text-xs">📤 Upload JSON</button>
              </div>
            </div>`}
        </div>`;
    },
    onMount() { pullFromCloudOnce(); }
  });

  // ==================== SLIDE 1: SINGLE SERVER HUB — 9 CLEAN 3D FOLDERS! ====================
  window.SlideRouter.register("server_studio_hub", {
    title(p) {
      const s = findServer(p.serverId || activeServerId);
      return s ? `${(s.identity && s.identity.icon) || "🖥️"} ${(s.identity && s.identity.name) || s.id}` : "Server Hub";
    },
    subtitle: "Har Section Apna 3D Folder Hai • Tap Any Folder to Edit / Test",
    headerRight(p) {
      const sid = p.serverId || activeServerId;
      const isDirty = syncMeta.dirtyIds.includes(sid);
      return `
        <button onclick="StudioV3.downloadServerFormat('${esc(sid)}')" class="btn-3d b-cyan py-1.5 px-2.5 text-xs" title="Download JSON">📥</button>
        <button onclick="StudioV3.triggerJsonUpload('${esc(sid)}')" class="btn-3d b-purple py-1.5 px-2.5 text-xs" title="Upload JSON">📤</button>
        <button onclick="StudioV3.syncAllToCloud()" class="btn-3d ${isDirty ? "b-amber" : "b-green"} py-1.5 px-2.5 text-xs" title="Sync MongoDB">☁️</button>
      `;
    },
    render(p) {
      const s = findServer(p.serverId || activeServerId);
      if (!s) return `<div class="card-3d text-center py-10 text-rose-400 font-bold">Server nahi mila.</div>`;

      const sid = s.id;
      const scfg = s.server || {};
      const errCnt = logs.filter(l => l.serverId === sid).length;
      const pub = s.publish || {};
      const isDirty = syncMeta.dirtyIds.includes(sid);

      const SUB_FOLDERS = [
        { slide: "studio_f_base", icon: "🌐", color: "blue", name: "1. Base URL", sub: scfg.baseUrl ? scfg.baseUrl.replace(/^https?:\/\//, "") : "URL, Proxy & Vars", badge: `${Object.keys(s.variables || {}).length} Vars` },
        { slide: "studio_f_headers", icon: "🧾", color: "indigo", name: "2. Headers", sub: "Auth, UA & Referer", badge: `${(s.headers || []).length} Hdrs` },
        { slide: "studio_f_endpoints", icon: "🔗", color: "purple", name: "3. Endpoints", sub: "Links + API Guides", badge: `${(s.endpoints || []).length} APIs` },
        { slide: "studio_f_cookies", icon: "🍪", color: "amber", name: "4. Cookies", sub: "Session Jar & Split", badge: `${(s.cookies || []).length} Cks` },
        { slide: "studio_f_capture", icon: "🎣", color: "teal", name: "5. Get Hdr/Ck", sub: "Auto Capture & 401", badge: "Auto" },
        { slide: "studio_f_response", icon: "🗺️", color: "cyan", name: "6. Response", sub: "JSONPath Card Map", badge: "Map" },
        { slide: "studio_f_test", icon: "🧪", color: "green", name: "7. Live Testing", sub: "Check Links (0% Render)", badge: "Test", badgeCls: "ok" },
        { slide: "studio_f_publish", icon: "🚀", color: "blue", name: "8. Publish", sub: "Sync to All Coachings", badge: pub.published ? "LIVE" : "Draft", badgeCls: pub.published ? "ok" : "" },
        { slide: "studio_f_errors", icon: "🚨", color: "rose", name: "9. Error Logs", sub: "Debug & Export JSON", badge: errCnt ? `${errCnt} Err` : "Clean", badgeCls: errCnt ? "warn" : "ok" }
      ];

      return `
        <input id="ssV3JsonUpload" type="file" accept="application/json,.json" class="hidden" onchange="StudioV3.handleJsonUpload(event)">

        <div class="card-3d flex flex-wrap items-center justify-between gap-2.5 border-sky-500/40 text-xs">
          <div class="min-w-0">
            <div class="font-mono font-black text-sky-300 truncate">${esc(scfg.baseUrl || "Base URL set karne ke liye Folder 1 kholein")}${esc(scfg.apiPrefix || "")}</div>
            <div class="text-[11px] text-slate-400 font-bold mt-0.5">
              Mode: <b class="text-emerald-400">0ms Local Auto-Save</b> • Cloud: <b class="${isDirty ? "text-amber-300" : "text-emerald-400"}">${isDirty ? "Sync Pending (Tap ☁️)" : "Synced ✅"}</b>
            </div>
          </div>
          <button onclick="StudioV3.checkAllLinks('${esc(sid)}')" class="btn-3d b-green py-2 px-3.5 text-xs shrink-0">⚡ Check All Links</button>
        </div>

        <div class="folders-grid-4d">
          ${SUB_FOLDERS.map(f => `
            <div class="folder-4d" onclick="SlideRouter.open('${f.slide}', { serverId: '${esc(sid)}' })">
              <span class="folder-badge-4d ${f.badgeCls || ""}">${esc(f.badge)}</span>
              <div class="ico-4d g-${f.color}">${f.icon}</div>
              <div class="font-black text-sm text-white leading-tight truncate w-full">${esc(f.name)}</div>
              <div class="text-[10.5px] text-slate-400 font-bold truncate w-full">${esc(f.sub)}</div>
            </div>`).join("")}
        </div>`;
    }
  });

  // ==================== FOLDER 1: BASE URL, PROXY & VARIABLES ====================
  window.SlideRouter.register("studio_f_base", {
    title: "🌐 1. Base URL, Proxy & Vars",
    subtitle: "Jaise-jaise edit karenge, turant automatically save & preview hoga",
    render(p) {
      const s = findServer(p.serverId || activeServerId);
      if (!s) return "";
      const sid = s.id;
      const ident = s.identity || {};
      const scfg = s.server || {};
      const vars = Object.entries(s.variables || {});
      const sampleUrl = buildFinalUrl(s, (s.endpoints || [])[0] || { path: "/health" });

      return `
        <div class="guide-box text-xs space-y-1">
          <div class="font-black text-sky-300">💡 Yeh Kya Karta Hai?</div>
          <div class="text-slate-200 leading-relaxed">Yahan server ka main <b>Base URL</b> (jaise <code>https://rozgarapinew.teachx.in</code>), <b>CF Proxy URL</b> (taaki Render par 0% load pade aur 403 bypass ho), aur <b>Variables</b> (jaise <code>{{uid}}</code>, <code>{{user_token}}</code>) set hote hain. Har edit par automatically save hota hai!</div>
        </div>

        <div class="card-3d space-y-3 border-sky-500/40 text-xs">
          <div class="row-3d border-emerald-500/30">
            <div class="text-[10px] font-black text-emerald-300 uppercase">Live Assembled URL Preview</div>
            <div id="bLivePreviewUrl" class="font-mono text-sky-300 font-bold break-all mt-0.5">${esc(sampleUrl)}</div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div><label class="font-bold text-white">App / Server Name *</label><input id="bName" type="text" value="${esc(ident.name || "")}" oninput="StudioV3.autoUpdateBase('${esc(sid)}')" class="inp-3d mt-1"></div>
            <div><label class="font-bold text-sky-300">Slug (All Coachings ID)</label><input id="bSlug" type="text" value="${esc(ident.slug || "")}" oninput="StudioV3.autoUpdateBase('${esc(sid)}')" class="inp-3d mt-1 font-mono"></div>
            <div class="sm:col-span-2"><label class="font-bold text-emerald-300">Base URL (HTTPS) *</label><input id="bBaseUrl" type="text" value="${esc(scfg.baseUrl || "")}" placeholder="https://api.example.com" oninput="StudioV3.autoUpdateBase('${esc(sid)}')" class="inp-3d mt-1 font-mono"></div>
            <div><label class="font-bold text-slate-300">API Prefix (Optional)</label><input id="bPrefix" type="text" value="${esc(scfg.apiPrefix || "")}" placeholder="/get ya /api/v1" oninput="StudioV3.autoUpdateBase('${esc(sid)}')" class="inp-3d mt-1 font-mono"></div>
            <div><label class="font-bold text-amber-300">CF Edge Proxy URL (0% Render)</label><input id="bProxy" type="text" value="${esc(scfg.proxyWorkerUrl || "")}" oninput="StudioV3.autoUpdateBase('${esc(sid)}')" class="inp-3d mt-1 font-mono"></div>
            <div><label class="font-bold text-slate-300">Category</label><input id="bCat" type="text" value="${esc(ident.category || "")}" oninput="StudioV3.autoUpdateBase('${esc(sid)}')" class="inp-3d mt-1"></div>
            <div><label class="font-bold text-slate-300">Portal Website URL</label><input id="bPortal" type="text" value="${esc(ident.portalUrl || "")}" oninput="StudioV3.autoUpdateBase('${esc(sid)}')" class="inp-3d mt-1 font-mono"></div>
            <div class="grid grid-cols-2 gap-2">
              <div><label class="font-bold text-slate-300">Emoji</label><input id="bIcon" type="text" value="${esc(ident.icon || "🌐")}" oninput="StudioV3.autoUpdateBase('${esc(sid)}')" class="inp-3d mt-1"></div>
              <div>
                <label class="font-bold text-slate-300">3D Color</label>
                <select id="bColor" onchange="StudioV3.autoUpdateBase('${esc(sid)}')" class="inp-3d mt-1">
                  ${["cyan", "blue", "indigo", "green", "amber", "purple", "rose", "teal"].map(c => `<option value="${c}" ${(ident.color || "cyan") === c ? "selected" : ""}>${c.toUpperCase()}</option>`).join("")}
                </select>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div><label class="font-bold text-slate-300">Timeout (ms)</label><input id="bTimeout" type="number" value="${scfg.timeoutMs || 10000}" oninput="StudioV3.autoUpdateBase('${esc(sid)}')" class="inp-3d mt-1"></div>
              <div>
                <label class="font-bold text-purple-300">Decode</label>
                <select id="bDecode" onchange="StudioV3.autoUpdateBase('${esc(sid)}')" class="inp-3d mt-1">
                  <option value="none" ${scfg.decryptMode === "none" ? "selected" : ""}>Plain JSON</option>
                  <option value="base64_json" ${scfg.decryptMode === "base64_json" ? "selected" : ""}>Base64→JSON</option>
                </select>
              </div>
            </div>
          </div>
          <label class="flex items-center gap-2 font-bold text-amber-300 cursor-pointer"><input id="bUseProxy" type="checkbox" ${scfg.useProxyByDefault !== false ? "checked" : ""} onchange="StudioV3.autoUpdateBase('${esc(sid)}')" class="w-4 h-4 accent-amber-500"><span>Use Cloudflare Proxy by default (Render load = 0%)</span></label>
        </div>

        <div class="card-3d space-y-2.5 border-indigo-500/40 text-xs">
          <div class="font-black text-sm text-indigo-300">🧩 Dynamic Variables (Use as {{key}} anywhere)</div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input id="newVarKey" type="text" placeholder="Var Name e.g. uid" class="inp-3d font-mono">
            <input id="newVarVal" type="text" placeholder="Value e.g. 1317922" class="inp-3d font-mono">
            <button onclick="StudioV3.addVariable('${esc(sid)}')" class="btn-3d b-blue py-2">➕ Add Variable</button>
          </div>
          <div class="space-y-2">
            ${vars.map(([k, v]) => `
              <div class="row-3d flex items-center gap-2">
                <span class="font-mono font-black text-sky-300 shrink-0">{{${esc(k)}}}</span>
                <input type="text" value="${esc(v)}" oninput="StudioV3.updateVariableInline('${esc(sid)}','${esc(k)}',this.value)" class="inp-3d flex-1 font-mono py-1.5 text-xs">
                <button onclick="StudioV3.deleteVariable('${esc(sid)}','${esc(k)}')" class="btn-3d b-rose py-1.5 px-2.5 text-[10px]">🗑</button>
              </div>`).join("")}
          </div>
        </div>`;
    }
  });

  // ==================== FOLDER 2: HEADERS (ADD, INLINE EDIT, TOGGLE, DELETE) ====================
  window.SlideRouter.register("studio_f_headers", {
    title: "🧾 2. Request Headers",
    subtitle: "Add, Inline Edit, Toggle ON/OFF ya Delete — Auto-Set in 0ms",
    render(p) {
      const s = findServer(p.serverId || activeServerId);
      if (!s) return "";
      const sid = s.id;
      const hdrs = s.headers || [];
      return `
        <div class="guide-box text-xs space-y-1">
          <div class="font-black text-sky-300">💡 Yeh Kya Karta Hai?</div>
          <div class="text-slate-200 leading-relaxed">Har API call ke saath bheje jaane wale HTTP Headers (jaise <code>Authorization: Bearer {{user_token}}</code>, <code>Client-Service: Appx</code>, <code>Referer</code>). Switch OFF karke bina delete kiye header test kar sakte hain.</div>
        </div>

        <div class="card-3d space-y-2.5 border-indigo-500/40 text-xs">
          <div class="flex flex-wrap gap-1.5">
            <button onclick="StudioV3.addHeader('${esc(sid)}','Authorization','Bearer {{user_token}}')" class="chip-3d">+ Auth Bearer</button>
            <button onclick="StudioV3.addHeader('${esc(sid)}','Client-Service','Appx')" class="chip-3d">+ Appx Client</button>
            <button onclick="StudioV3.addHeader('${esc(sid)}','Auth-Key','appxapi')" class="chip-3d">+ Auth-Key</button>
            <button onclick="StudioV3.addHeader('${esc(sid)}','Referer','https://apnipadhai.org/')" class="chip-3d">+ Referer</button>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input id="hNewKey" type="text" placeholder="Header Key *" class="inp-3d font-mono">
            <input id="hNewVal" type="text" placeholder="Header Value (supports {{var}})" class="inp-3d font-mono">
            <button onclick="StudioV3.addHeader('${esc(sid)}')" class="btn-3d b-green py-2">➕ Add Header</button>
          </div>
        </div>

        <div class="space-y-2">
          ${hdrs.length ? hdrs.map((h, i) => editHdrIdx === i ? `
            <div class="card-3d space-y-2 border-sky-400 text-xs">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input id="hEdKey_${i}" type="text" value="${esc(h.key)}" class="inp-3d font-mono">
                <input id="hEdVal_${i}" type="text" value="${esc(h.value)}" class="inp-3d font-mono">
              </div>
              <div class="flex gap-2">
                <button onclick="StudioV3.saveEditHeader('${esc(sid)}',${i})" class="btn-3d b-green flex-1 py-2">💾 Save</button>
                <button onclick="StudioV3.startEditHeader(-1)" class="btn-3d b-slate py-2 px-4">Cancel</button>
              </div>
            </div>` : `
            <div class="row-3d flex flex-wrap items-center justify-between gap-2 text-xs ${h.enabled === false ? "opacity-50" : ""}">
              <div class="min-w-0 flex-1 font-mono">
                <b class="text-sky-300">${esc(h.key)}:</b> <span class="text-slate-200 break-all">${esc(h.value)}</span>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <div onclick="StudioV3.toggleHeader('${esc(sid)}',${i})" class="sw-3d ${h.enabled !== false ? "on" : ""}"></div>
                <button onclick="StudioV3.startEditHeader(${i})" class="btn-3d b-blue py-1 px-2 text-[10px]">✏️</button>
                <button onclick="StudioV3.deleteHeader('${esc(sid)}',${i})" class="btn-3d b-rose py-1 px-2 text-[10px]">🗑</button>
              </div>
            </div>`).join("") : `<div class="card-3d text-center py-8 text-xs text-slate-400">Abhi koi header nahi hai.</div>`}
        </div>`;
    }
  });

  // ==================== FOLDER 3: ENDPOINTS (WITH EXPLANATION + 1-TAP CHECK LINK!) ====================
  window.SlideRouter.register("studio_f_endpoints", {
    title: "🔗 3. Endpoints & API Guide",
    subtitle: "Har API ka Explanation + Inline Edit + 1-Tap Single Link Check",
    headerRight(p) {
      return `<button onclick="StudioV3.checkAllLinks('${esc(p.serverId || activeServerId)}')" class="btn-3d b-green py-1.5 px-3 text-xs">⚡ Check All</button>`;
    },
    render(p) {
      const s = findServer(p.serverId || activeServerId);
      if (!s) return "";
      const sid = s.id;
      const eps = s.endpoints || [];

      return `
        <div class="guide-box text-xs space-y-1">
          <div class="font-black text-sky-300">💡 Yeh Kya Karta Hai?</div>
          <div class="text-slate-200 leading-relaxed">Har endpoint ek alag API link hota hai (jaise Login, Courses List, Subjects, Videos, Test Series). Har card par <b>Explanation</b> likha hoga taaki aap samajh sakein yeh API kya karti hai, aur <b>⚡ Check Link</b> daba kar ek-ek link turant check kar sakte hain!</div>
        </div>

        <div class="card-3d space-y-2.5 border-purple-500/40 text-xs">
          <div class="font-black text-sm text-purple-300">➕ Add New API Endpoint</div>
          <div class="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input id="epNewName" type="text" placeholder="API Name * e.g. Get Courses" class="inp-3d">
            <select id="epNewMethod" class="inp-3d"><option>GET</option><option>POST</option><option>PUT</option><option>PATCH</option><option>DELETE</option></select>
            <input id="epNewPath" type="text" placeholder="/mycoursev2?userid={{uid}}" class="inp-3d font-mono sm:col-span-2">
            <select id="epNewRole" onchange="StudioV3.fillDefaultRoleExp()" class="inp-3d">
              <option value="courses_list">🎓 Courses List</option>
              <option value="subjects_list">📚 Subjects List</option>
              <option value="content_list">🎬 Videos & PDFs</option>
              <option value="auth_login">🔐 Login / Token</option>
              <option value="test_series">📝 Test Series</option>
              <option value="user_profile">👤 User Profile</option>
              <option value="health">🩺 Health Check</option>
              <option value="custom">⚙️ Custom</option>
            </select>
            <input id="epNewExp" type="text" value="${esc(ROLE_EXPLANATIONS.courses_list)}" placeholder="Yeh API kya kaam karti hai? (Explanation)" class="inp-3d sm:col-span-3">
          </div>
          <textarea id="epNewBody" rows="2" placeholder='Optional POST/PUT Body JSON e.g. {"courseid":"{{course_id}}"}' class="inp-3d font-mono text-[11px]"></textarea>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select id="epNewNext" class="inp-3d">
              <option value="">On Click → Chain Next API (Optional)</option>
              ${eps.map(e => `<option value="${esc(e.id)}">→ ${esc(e.name)}</option>`).join("")}
            </select>
            <input id="epNewPKey" type="text" placeholder="Pass Var e.g. course_id" class="inp-3d font-mono">
            <input id="epNewPSrc" type="text" value="id" placeholder="Item Field e.g. id" class="inp-3d font-mono">
          </div>
          <button onclick="StudioV3.addOrUpdateEndpoint('${esc(sid)}')" class="btn-3d b-green w-full py-2.5">➕ Add Endpoint (0ms Auto-Set)</button>
        </div>

        <div class="space-y-2.5">
          ${eps.map(ep => {
            const fullUrl = buildFinalUrl(s, ep);
            const bRes = batchResults[ep.id];
            if (editEpId === ep.id) {
              return `
                <div class="card-3d space-y-2.5 border-sky-400 text-xs">
                  <div class="font-black text-sky-300">✏️ Editing Endpoint: ${esc(ep.name)}</div>
                  <div class="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <input id="epEd_Name" type="text" value="${esc(ep.name)}" class="inp-3d">
                    <select id="epEd_Method" class="inp-3d">${["GET", "POST", "PUT", "PATCH", "DELETE"].map(m => `<option ${ep.method === m ? "selected" : ""}>${m}</option>`).join("")}</select>
                    <input id="epEd_Path" type="text" value="${esc(ep.path)}" class="inp-3d font-mono sm:col-span-2">
                    <select id="epEd_Role" class="inp-3d">${Object.keys(ROLE_EXPLANATIONS).map(r => `<option value="${r}" ${ep.role === r ? "selected" : ""}>${r}</option>`).join("")}</select>
                    <input id="epEd_Exp" type="text" value="${esc(ep.explanation || ROLE_EXPLANATIONS[ep.role] || "")}" class="inp-3d sm:col-span-3">
                  </div>
                  <textarea id="epEd_Body" rows="2" class="inp-3d font-mono text-[11px]">${esc(ep.body ? (typeof ep.body === "string" ? ep.body : JSON.stringify(ep.body, null, 2)) : "")}</textarea>
                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <select id="epEd_Next" class="inp-3d">
                      <option value="">No Chain</option>
                      ${eps.filter(x => x.id !== ep.id).map(e => `<option value="${esc(e.id)}" ${ep.onClickOpenEndpoint === e.id ? "selected" : ""}>→ ${esc(e.name)}</option>`).join("")}
                    </select>
                    <input id="epEd_PKey" type="text" value="${esc(Object.keys(ep.passParam || {})[0] || "")}" placeholder="Pass Var" class="inp-3d font-mono">
                    <input id="epEd_PSrc" type="text" value="${esc(Object.values(ep.passParam || {})[0] || "id")}" placeholder="Field" class="inp-3d font-mono">
                  </div>
                  <div class="flex gap-2">
                    <button onclick="StudioV3.addOrUpdateEndpoint('${esc(sid)}','${esc(ep.id)}')" class="btn-3d b-green flex-1 py-2">💾 Save Changes</button>
                    <button onclick="StudioV3.cancelEditEndpoint()" class="btn-3d b-slate py-2 px-4">Cancel</button>
                  </div>
                </div>`;
            }
            return `
              <div class="card-3d space-y-2 border-purple-500/35 text-xs">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="min-w-0">
                    <span class="px-2 py-0.5 rounded bg-indigo-500/25 text-indigo-300 font-black text-[10px]">${esc(ep.method)}</span>
                    <b class="text-white text-sm ml-1.5">${esc(ep.name)}</b>
                    ${bRes ? `<span class="ml-1.5 px-2 py-0.5 rounded-full text-[9.5px] font-black ${bRes.ok ? "bg-emerald-500/20 text-emerald-300" : "bg-rose-500/20 text-rose-300"}">${bRes.ok ? `🟢 ${bRes.status_code} (${bRes.latency_ms}ms)` : `🔴 ${bRes.status_code || "ERR"}`}</span>` : ""}
                  </div>
                  <div class="flex gap-1.5 shrink-0">
                    <button onclick="StudioV3.checkSingleLinkNow('${esc(sid)}','${esc(ep.id)}')" class="btn-3d b-green py-1 px-2.5 text-[10.5px]">⚡ Check Link</button>
                    <button onclick="StudioV3.startEditEndpoint('${esc(ep.id)}')" class="btn-3d b-blue py-1 px-2 text-[10.5px]">✏️</button>
                    <button onclick="StudioV3.deleteEndpoint('${esc(sid)}','${esc(ep.id)}')" class="btn-3d b-rose py-1 px-2 text-[10.5px]">🗑</button>
                  </div>
                </div>
                <div class="font-mono text-[11px] text-sky-400 break-all bg-[#071022] px-2.5 py-1.5 rounded-xl border border-slate-800">${esc(fullUrl)}</div>
                <div class="text-[11px] text-slate-300 leading-relaxed">
                  <b class="text-amber-300">ℹ️ Guide:</b> ${esc(ep.explanation || ROLE_EXPLANATIONS[ep.role] || ROLE_EXPLANATIONS.custom)}
                </div>
              </div>`;
          }).join("")}
        </div>`;
    }
  });

  // ==================== FOLDER 4: COOKIES (ADD, RAW PASTE SPLIT, EDIT, TOGGLE, DELETE) ====================
  window.SlideRouter.register("studio_f_cookies", {
    title: "🍪 4. Cookies Jar",
    subtitle: "Manual Add, Raw Cookie Paste Auto-Split, Inline Edit & Toggle",
    render(p) {
      const s = findServer(p.serverId || activeServerId);
      if (!s) return "";
      const sid = s.id;
      const cks = s.cookies || [];

      return `
        <div class="guide-box text-xs space-y-1">
          <div class="font-black text-sky-300">💡 Yeh Kya Karta Hai?</div>
          <div class="text-slate-200 leading-relaxed">Website login ke baad jo session cookies (jaise <code>PHPSESSID</code>, <code>cf_clearance</code>) lagti hain, wo yahan store hoti hain aur har request ke <code>Cookie:</code> header mein automatically jud jati hain.</div>
        </div>

        <div class="card-3d space-y-2.5 border-amber-500/40 text-xs">
          <div class="font-black text-amber-300">⚡ Quick Paste Raw Cookie String (Auto-Split)</div>
          <div class="flex gap-2">
            <input id="cRawPaste" type="text" placeholder="Paste: PHPSESSID=abc123; token=xyz..." class="inp-3d flex-1 font-mono">
            <button onclick="StudioV3.importRawCookieString('${esc(sid)}')" class="btn-3d b-amber px-4">⚡ Split & Add</button>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-800">
            <input id="cNewName" type="text" placeholder="Cookie Name *" class="inp-3d font-mono">
            <input id="cNewVal" type="text" placeholder="Cookie Value" class="inp-3d font-mono">
            <input id="cNewDom" type="text" placeholder="Domain (Optional)" class="inp-3d font-mono">
          </div>
          <button onclick="StudioV3.addCookie('${esc(sid)}')" class="btn-3d b-green w-full py-2">🍪 Add Single Cookie</button>
        </div>

        <div class="space-y-2">
          ${cks.length ? cks.map((c, i) => editCkIdx === i ? `
            <div class="card-3d space-y-2 border-amber-400 text-xs">
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input id="cEdName_${i}" type="text" value="${esc(c.name)}" class="inp-3d font-mono">
                <input id="cEdVal_${i}" type="text" value="${esc(c.value)}" class="inp-3d font-mono">
                <input id="cEdDom_${i}" type="text" value="${esc(c.domain || "")}" class="inp-3d font-mono">
              </div>
              <div class="flex gap-2">
                <button onclick="StudioV3.saveEditCookie('${esc(sid)}',${i})" class="btn-3d b-green flex-1 py-2">💾 Save</button>
                <button onclick="StudioV3.startEditCookie(-1)" class="btn-3d b-slate py-2 px-4">Cancel</button>
              </div>
            </div>` : `
            <div class="row-3d flex flex-wrap items-center justify-between gap-2 text-xs ${c.enabled === false ? "opacity-50" : ""}">
              <div class="min-w-0 flex-1 font-mono"><b class="text-amber-300">${esc(c.name)}</b> = <span class="text-slate-200 break-all">${esc(c.value)}</span></div>
              <div class="flex items-center gap-1.5 shrink-0">
                <div onclick="StudioV3.toggleCookie('${esc(sid)}',${i})" class="sw-3d ${c.enabled !== false ? "on" : ""}"></div>
                <button onclick="StudioV3.startEditCookie(${i})" class="btn-3d b-blue py-1 px-2 text-[10px]">✏️</button>
                <button onclick="StudioV3.deleteCookie('${esc(sid)}',${i})" class="btn-3d b-rose py-1 px-2 text-[10px]">🗑</button>
              </div>
            </div>`).join("") : `<div class="card-3d text-center py-8 text-xs text-slate-400">Abhi koi cookie saved nahi hai.</div>`}
        </div>`;
    }
  });

  // ==================== FOLDER 5: GET HEADER & COOKIES (AUTO-CAPTURE) ====================
  window.SlideRouter.register("studio_f_capture", {
    title: "🎣 5. Get Header & Cookies",
    subtitle: "Login / Probe run karke automatically Token & Set-Cookie capture karein",
    render(p) {
      const s = findServer(p.serverId || activeServerId);
      if (!s) return "";
      const sid = s.id;
      const eps = s.endpoints || [];
      const cap = s.captureAuth || {};
      const b = lastTestBundle;

      return `
        <div class="guide-box text-xs space-y-1">
          <div class="font-black text-sky-300">💡 Yeh Kya Karta Hai?</div>
          <div class="text-slate-200 leading-relaxed">Yahan apna <b>Login ya Handshake Endpoint</b> select karke <b>🎣 Run & Capture</b> dabao — response se milne wale saare <code>Set-Cookie</code> aur JSON Token (e.g. <code>$.data.token</code>) automatically Folder 4 (Cookies) aur Variables mein save ho jayenge!</div>
        </div>

        <div class="card-3d space-y-3 border-teal-500/40 text-xs">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label class="font-bold text-sky-300">Login / Probe Endpoint</label>
              <select id="capEpSel" onchange="StudioV3.saveCaptureConfig('${esc(sid)}')" class="inp-3d mt-1">
                <option value="">-- Select Endpoint --</option>
                ${eps.map(e => `<option value="${esc(e.id)}" ${cap.loginEndpointId === e.id ? "selected" : ""}>[${esc(e.method)}] ${esc(e.name)}</option>`).join("")}
              </select>
            </div>
            <div><label class="font-bold text-amber-300">Extract Token JSON Path</label><input id="capTokPath" type="text" value="${esc(cap.extractTokenPath || "$.data.token")}" oninput="StudioV3.saveCaptureConfig('${esc(sid)}')" class="inp-3d mt-1 font-mono"></div>
            <div><label class="font-bold text-emerald-300">Save Token to Variable</label><input id="capSaveVar" type="text" value="${esc(cap.saveToVar || "user_token")}" oninput="StudioV3.saveCaptureConfig('${esc(sid)}')" class="inp-3d mt-1 font-mono"></div>
            <div class="flex flex-col justify-center gap-2 pt-1">
              <label class="flex items-center gap-2 font-bold text-white cursor-pointer"><input id="capAutoCk" type="checkbox" ${cap.autoCaptureCookies !== false ? "checked" : ""} onchange="StudioV3.saveCaptureConfig('${esc(sid)}')" class="w-4 h-4 accent-emerald-500"><span>Auto-Save Set-Cookie</span></label>
              <label class="flex items-center gap-2 font-bold text-amber-300 cursor-pointer"><input id="capAuto401" type="checkbox" ${cap.autoRetryOn401 !== false ? "checked" : ""} onchange="StudioV3.saveCaptureConfig('${esc(sid)}')" class="w-4 h-4 accent-amber-500"><span>Auto-Refresh on 401/403</span></label>
            </div>
          </div>
          <button onclick="StudioV3.runCaptureNow('${esc(sid)}')" class="btn-3d b-green w-full py-3 text-sm">🎣 Run Probe & Auto-Capture Now</button>
        </div>

        ${b ? `
          <div class="card-3d space-y-2.5 border-sky-500/40 text-xs">
            <div class="font-black text-sky-300">Last Captured Cookies (${(b.captured_cookies || []).length}) & Headers (${Object.keys(b.response_headers || {}).length})</div>
            ${(b.captured_cookies || []).map(c => `
              <div class="row-3d flex items-center justify-between gap-2">
                <div class="font-mono truncate"><b class="text-amber-300">${esc(c.name)}</b> = ${esc(c.value)}</div>
                <button onclick="StudioV3.quickSaveCapturedCookie('${esc(sid)}','${esc(c.name)}','${esc(c.value)}','${esc(c.domain || "")}')" class="btn-3d b-amber py-1 px-2.5 text-[10px]">➕ Cookie</button>
              </div>`).join("")}
            ${Object.entries(b.response_headers || {}).slice(0, 14).map(([k, v]) => `
              <div class="row-3d flex items-center justify-between gap-2">
                <div class="font-mono truncate"><b class="text-sky-300">${esc(k)}:</b> ${esc(v)}</div>
                <button onclick="StudioV3.quickSaveHeaderToVar('${esc(sid)}','${esc(k)}','${esc(v)}')" class="btn-3d b-blue py-1 px-2.5 text-[10px]">➕ Var</button>
              </div>`).join("")}
          </div>` : ""}`;
    }
  });

  // ==================== FOLDER 6: RESPONSE MAPPER ====================
  window.SlideRouter.register("studio_f_response", {
    title: "🗺️ 6. Response Mapper",
    subtitle: "Raw JSON ko Clean Cards / Drill-Down List mein map karein",
    render(p) {
      const s = findServer(p.serverId || activeServerId);
      if (!s) return "";
      const sid = s.id;
      const eps = s.endpoints || [];
      const curEp = eps.find(e => e.id === selectedEpId) || eps[0] || null;
      const rm = (curEp && curEp.responseMap) || { type: "list", rootPath: "$", fields: {} };

      return `
        <div class="guide-box text-xs space-y-1">
          <div class="font-black text-sky-300">💡 Yeh Kya Karta Hai?</div>
          <div class="text-slate-200 leading-relaxed">Jab server bada JSON bhejta hai (e.g. <code>{"data": {"courses": [...]}}</code>), toh yahan <b>Root Path</b> (<code>$.data.courses</code>) aur <b>Fields</b> (<code>{"id":"id","title":"course_name"}</code>) set karke usko clean cards mein badal dete hain.</div>
        </div>

        <div class="card-3d space-y-3 border-cyan-500/40 text-xs">
          <div>
            <label class="font-bold text-sky-300">Select Endpoint to Map</label>
            <select onchange="StudioV3.selectEndpoint(this.value)" class="inp-3d mt-1">
              ${eps.map(e => `<option value="${esc(e.id)}" ${curEp && curEp.id === e.id ? "selected" : ""}>[${esc(e.method)}] ${esc(e.name)}</option>`).join("")}
            </select>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <label class="font-bold text-slate-300">Output Type</label>
              <select id="rmType" class="inp-3d mt-1">
                <option value="list" ${rm.type === "list" ? "selected" : ""}>List (Multiple Cards)</option>
                <option value="single" ${rm.type === "single" ? "selected" : ""}>Single Object</option>
                <option value="auto" ${rm.type === "auto" ? "selected" : ""}>Auto Detect</option>
              </select>
            </div>
            <div class="sm:col-span-2"><label class="font-bold text-emerald-300">Root JSON Path</label><input id="rmRoot" type="text" value="${esc(rm.rootPath || "$")}" class="inp-3d mt-1 font-mono"></div>
          </div>
          <div>
            <label class="font-bold text-amber-300">Field Mapping JSON (Card Key → API Field)</label>
            <textarea id="rmFields" rows="4" class="inp-3d mt-1 font-mono text-[11px]">${esc(JSON.stringify(rm.fields || {}, null, 2))}</textarea>
          </div>
          ${curEp ? `<button onclick="StudioV3.saveMapper('${esc(sid)}','${esc(curEp.id)}')" class="btn-3d b-green w-full py-2.5">💾 Save Mapper</button>` : ""}
        </div>`;
    }
  });

  // ==================== FOLDER 7: LIVE TESTING (0% RENDER + FULL RESPONSE/ERROR INSPECTOR!) ====================
  window.SlideRouter.register("studio_f_test", {
    title: "🧪 7. Live Testing Console",
    subtitle: "0% Render Dependency • Full Response, Headers, Cookies & Error Inspector",
    render(p) {
      const s = findServer(p.serverId || activeServerId);
      if (!s) return "";
      const sid = s.id;
      const eps = s.endpoints || [];
      const curEp = eps.find(e => e.id === selectedEpId) || eps[0] || null;
      if (curEp && !selectedEpId) selectedEpId = curEp.id;
      const previewUrl = curEp ? buildFinalUrl(s, curEp) : "";
      const b = lastTestBundle;
      const mappedItems = (b && b.mapped && Array.isArray(b.mapped.items)) ? b.mapped.items : [];
      const nextEp = curEp && curEp.onClickOpenEndpoint;

      return `
        <div class="card-3d space-y-3 border-emerald-500/40 text-xs">
          <!-- Execution Engine Picker (Minimal Render Dependency!) -->
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="font-black text-emerald-300">⚡ Execution Route:</span>
            <div class="flex gap-1.5 overflow-x-auto">
              <button onclick="StudioV3.setExecMode('cf_edge')" class="chip-3d ${execMode === "cf_edge" ? "active" : ""}">☁️ CF Edge (0% Render)</button>
              <button onclick="StudioV3.setExecMode('direct')" class="chip-3d ${execMode === "direct" ? "active" : ""}">⚡ Direct (0% Render)</button>
              <button onclick="StudioV3.setExecMode('render')" class="chip-3d ${execMode === "render" ? "active" : ""}">🐍 Render</button>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select onchange="StudioV3.selectEndpoint(this.value)" class="inp-3d sm:col-span-2 font-bold">
              ${eps.map(e => `<option value="${esc(e.id)}" ${curEp && curEp.id === e.id ? "selected" : ""}>[${esc(e.method)}] ${esc(e.name)} (${esc(e.path)})</option>`).join("")}
            </select>
            <button onclick="StudioV3.runLiveTest('${esc(sid)}')" class="btn-3d b-green py-2.5 font-black">▶ Send Live Test</button>
          </div>

          ${curEp ? `
            <div class="guide-box space-y-1">
              <div class="font-mono text-[11px] text-sky-300 break-all"><b>URL:</b> ${esc(previewUrl)}</div>
              <div class="text-[11px] text-slate-200"><b class="text-amber-300">ℹ️ Yeh API Kya Karti Hai:</b> ${esc(curEp.explanation || ROLE_EXPLANATIONS[curEp.role] || ROLE_EXPLANATIONS.custom)}</div>
            </div>` : ""}

          <div class="flex flex-wrap items-center gap-2">
            <input id="tRuntimeVars" type="text" placeholder='Optional Override Vars JSON e.g. {"uid":"1317922"}' class="inp-3d flex-1 font-mono">
            <label class="flex items-center gap-1.5 font-bold text-sky-300 cursor-pointer"><input id="tSaveCap" type="checkbox" class="accent-sky-500"><span>Auto-Save Cookies/Token</span></label>
          </div>
        </div>

        ${b ? `
          <div class="card-3d space-y-3 ${b.ok ? "border-emerald-500/50" : "border-rose-500/50"} text-xs">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="font-black text-sm ${b.ok ? "text-emerald-400" : "text-rose-400"}">
                ${b.ok ? "🟢 SUCCESS" : "🔴 FAILED"} • HTTP ${esc(b.status_code)} • ${esc(b.latency_ms)}ms • ${((b.size_bytes || 0) / 1024).toFixed(1)} KB
              </div>
              <span class="px-2.5 py-0.5 rounded-full bg-slate-800 text-sky-300 font-black text-[10px]">Via: ${esc(b.via || execMode)}</span>
            </div>

            ${!b.ok ? `
              <div class="p-3 rounded-2xl bg-rose-950/70 border border-rose-500/50 space-y-1">
                <div class="font-black text-rose-300">🚨 Error Reason: ${esc(b.error_message || `HTTP ${b.status_code}`)}</div>
                <div class="text-amber-200 font-semibold leading-relaxed">💡 Fix Hint: ${esc(b.diagnosis || "")}</div>
              </div>` : ""}

            ${mappedItems.length ? `
              <div class="space-y-2">
                <div class="font-black text-sky-300">🗺️ Mapped Preview (${mappedItems.length} Items)${nextEp ? " • Tap any item to drill down!" : ""}</div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  ${mappedItems.slice(0, 20).map(it => {
                    const clean = Object.fromEntries(Object.entries(it).filter(([k]) => k !== "_raw"));
                    const encIt = encodeURIComponent(JSON.stringify(clean));
                    const encPm = encodeURIComponent(JSON.stringify((curEp && curEp.passParam) || {}));
                    return `
                      <div ${nextEp ? `onclick="StudioV3.drillDown('${esc(sid)}','${esc(nextEp)}','${encPm}','${encIt}')"` : ""} class="row-3d ${nextEp ? "cursor-pointer hover:border-sky-400" : ""}">
                        <div class="font-black text-white truncate">${esc(clean.title || clean.name || clean.id || "Item")}</div>
                        <div class="text-[10px] font-mono text-slate-400 truncate mt-0.5">${esc(JSON.stringify(clean))}</div>
                      </div>`;
                  }).join("")}
                </div>
              </div>` : ""}

            <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              <div>
                <div class="font-bold text-slate-400 mb-1">Sent Request Headers</div>
                <pre class="p-2.5 rounded-xl bg-[#050a16] text-[10.5px] text-sky-300 overflow-x-auto max-h-40 m-0">${esc(JSON.stringify(b.sent_headers || {}, null, 2))}</pre>
              </div>
              <div>
                <div class="font-bold text-slate-400 mb-1">Response Headers & Captured Cookies (${(b.captured_cookies || []).length})</div>
                <pre class="p-2.5 rounded-xl bg-[#050a16] text-[10.5px] text-emerald-300 overflow-x-auto max-h-40 m-0">${esc(JSON.stringify({ headers: b.response_headers || {}, cookies: b.captured_cookies || [] }, null, 2))}</pre>
              </div>
            </div>

            <div>
              <div class="flex items-center justify-between mb-1">
                <span class="font-bold text-slate-400">Full Raw Response Body</span>
                <button onclick="StudioV3.copyText(document.getElementById('rawRespPre').textContent,'Response Copied')" class="btn-3d b-slate py-1 px-2.5 text-[10px]">📋 Copy</button>
              </div>
              <pre id="rawRespPre" class="p-3 rounded-xl bg-[#050a16] border border-slate-800 text-[11px] text-slate-200 overflow-x-auto max-h-72 m-0">${esc(b.raw_body || "(Empty Response)")}</pre>
            </div>
          </div>` : ""}`;
    }
  });

  // ==================== FOLDER 8: PUBLISH & SYNC TO ALL COACHINGS ====================
  window.SlideRouter.register("studio_f_publish", {
    title: "🚀 8. Publish & Export",
    subtitle: "Publish karte hi All Coachings mein show hoga + JSON Export / Clone",
    render(p) {
      const s = findServer(p.serverId || activeServerId);
      if (!s) return "";
      const sid = s.id;
      const pub = s.publish || {};
      return `
        <div class="guide-box text-xs space-y-1">
          <div class="font-black text-sky-300">💡 Yeh Kya Karta Hai?</div>
          <div class="text-slate-200 leading-relaxed"><b>Publish</b> dabate hi yeh website/app automatically aapke <b>🏫 All Coachings</b> folder (MongoDB) mein add/update ho jayegi aur Home Dashboard par bhi iska alag 3D Folder ban jayega.</div>
        </div>

        <div class="card-3d space-y-3 border-emerald-500/40 text-xs">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label class="font-bold text-sky-300">Environment</label>
              <select id="pEnv" class="inp-3d mt-1">
                <option value="production" ${pub.env === "production" ? "selected" : ""}>🚀 Production (LIVE)</option>
                <option value="staging" ${pub.env === "staging" ? "selected" : ""}>🧪 Staging</option>
              </select>
            </div>
            <div class="flex items-end pb-2">
              <label class="flex items-center gap-2 font-bold text-emerald-300 cursor-pointer"><input id="pSpawn" type="checkbox" ${pub.spawnFolder !== false ? "checked" : ""} class="w-4 h-4 accent-emerald-500"><span>Spawn 3D Folder on Dashboard</span></label>
            </div>
          </div>
          <div class="flex flex-wrap gap-2">
            <button onclick="StudioV3.publishServer('${esc(sid)}', true)" class="btn-3d b-green flex-1 py-3 text-sm">🚀 Publish & Show in All Coachings</button>
            ${pub.published ? `<button onclick="StudioV3.publishServer('${esc(sid)}', false)" class="btn-3d b-amber py-3 px-4">⏸ Unpublish</button>` : ""}
          </div>
          <div class="flex flex-wrap gap-2 pt-2 border-t border-slate-800">
            <button onclick="StudioV3.downloadServerFormat('${esc(sid)}')" class="btn-3d b-cyan flex-1 py-2">📥 Export JSON</button>
            <button onclick="StudioV3.cloneServer('${esc(sid)}')" class="btn-3d b-purple flex-1 py-2">📋 Clone Template</button>
            <button onclick="StudioV3.deleteServer('${esc(sid)}')" class="btn-3d b-rose py-2 px-4">🗑 Delete</button>
          </div>
        </div>`;
    }
  });

  // ==================== FOLDER 9: ERROR LOGS (WITH DIAGNOSIS, RETRY & JSON EXPORT!) ====================
  window.SlideRouter.register("studio_f_errors", {
    title: "🚨 9. Error Logs & Diagnosis",
    subtitle: "Har Failed Request ka Full Trace, Fix Hint, 1-Tap Retry & JSON Export",
    headerRight(p) {
      const sid = p.serverId || activeServerId;
      return `
        <button onclick="StudioV3.downloadLogsJson('${esc(sid)}')" class="btn-3d b-cyan py-1.5 px-2.5 text-xs">📥 JSON</button>
        <button onclick="StudioV3.clearLogs('${esc(sid)}')" class="btn-3d b-rose py-1.5 px-2.5 text-xs">🗑</button>
      `;
    },
    render(p) {
      const sid = p.serverId || activeServerId;
      const rows = logs.filter(l => l.serverId === sid);
      return `
        <div class="guide-box text-xs space-y-1">
          <div class="font-black text-sky-300">💡 Yeh Kya Karta Hai?</div>
          <div class="text-slate-200 leading-relaxed">Testing mein jab bhi koi link 401/403/404/500 ya CORS error deta hai, wo turant yahan save hota hai. <b>📥 JSON</b> daba kar logs download karein aur mujhe bhej dein — turant fix mil jayega!</div>
        </div>

        <div class="space-y-2.5">
          ${rows.length ? rows.map(l => `
            <div class="card-3d space-y-1.5 border-rose-500/40 text-xs">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <b class="text-rose-400">[${esc(l.method)}] HTTP ${esc(l.status)} • ${esc(l.latencyMs)}ms • ${esc(l.via || "")}</b>
                <div class="flex items-center gap-2">
                  <span class="text-[10px] text-slate-400">${esc(l.at)}</span>
                  <button onclick="StudioV3.checkSingleLinkNow('${esc(sid)}','${esc(l.endpointId)}')" class="btn-3d b-blue py-1 px-2 text-[10px]">🔁 Retry</button>
                </div>
              </div>
              <div class="font-mono text-[10.5px] text-sky-400 break-all">${esc(l.url)}</div>
              <div class="text-rose-200 font-bold">${esc(l.errorMessage)}</div>
              ${l.diagnosis ? `<div class="text-amber-200 text-[11px]">💡 ${esc(l.diagnosis)}</div>` : ""}
              ${l.responsePreview ? `<pre class="p-2 rounded-xl bg-[#050a16] text-[10px] text-slate-300 overflow-x-auto max-h-28 m-0">${esc(l.responsePreview)}</pre>` : ""}
            </div>`).join("") : `<div class="card-3d text-center py-10 text-xs text-emerald-400 font-bold">✅ Zero Errors — Is server ka koi error log nahi hai!</div>`}
        </div>`;
    }
  });

  // AUTO-REGISTER MAIN FOLDER + ANY ALREADY PUBLISHED SERVERS
  window.OwnerOS.registerFolder({
    id: "server_studio_v2",
    name: "Server Studio",
    subtitle: "9-Folder API Engine",
    icon: "🖥️",
    color: "cyan",
    order: 2,
    badge: () => (servers.length ? `${servers.length} Srvs` : null),
    open: () => window.SlideRouter.open("server_studio_list")
  });
  spawnPublishedFolders();
})();
