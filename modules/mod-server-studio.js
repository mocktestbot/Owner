// =========================================================================
// UNIVERSAL SERVER STUDIO v2 FRONTEND (modules/mod-server-studio.js)
// Auto-Spawns: 🖥️ Server Studio Folder + Any Published Server Folder!
// All 9 Core Features + Downloadable JSON Format & Auto-Fill Upload + Logs!
// =========================================================================
(function registerServerStudioV2() {
  const esc = window.OwnerUI.esc;

  let servers = [];
  let logs = [];
  let loaded = false;
  let needKey = false;
  let activeServerId = "";
  let activeTab = "base"; // base | headers | endpoints | cookies | capture | response | test | publish | errors
  let selectedEpId = "";
  let lastTestBundle = null;
  let listFilter = "all";
  let listSearch = "";
  let studioBadges = { servers: null, published: null, errors: null };

  function makeBlankTemplate(name = "New Coaching / API Server") {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "custom_server";
    return {
      schema: "raj_server_studio_v2",
      id: `${slug}_${Date.now().toString(36).slice(-4)}`,
      identity: {
        name,
        slug,
        category: "Coaching / Web App",
        type: "coaching_website",
        icon: "🖥️",
        color: "cyan",
        portalUrl: "",
        shareUrl: ""
      },
      server: {
        baseUrl: "",
        apiPrefix: "",
        proxyWorkerUrl: "https://apna.tmock730.workers.dev/proxy",
        useProxyByDefault: false,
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
        session_id: ""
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
          method: "GET",
          path: "/health",
          body: null,
          responseMap: { type: "single", rootPath: "$", fields: {} },
          onClickOpenEndpoint: "",
          passParam: {}
        }
      ],
      mediaAndApp: {
        videoReferer: "",
        pdfDownloadAllowed: true,
        screenshotGuard: true,
        vpnBlocker: false,
        minApkVersion: "1.0.0"
      },
      publish: {
        published: false,
        env: "draft",
        spawnFolder: true
      }
    };
  }

  function findServer(sid) {
    return servers.find(s => String(s.id) === String(sid)) || null;
  }

  function spawnPublishedFolders(list) {
    (list || []).forEach(s => {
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
          activeTab = "test";
          selectedEpId = ((s.endpoints || [])[0] || {}).id || "";
          window.SlideRouter.open("server_studio_v2", { serverId: s.id });
        }
      });
    });
  }

  async function fetchSummary() {
    const base = window.OwnerAPI.getNodes().ownerCore;
    if (!base) return;
    try {
      const r = await fetch(`${base}/api/studio/summary?_t=${Date.now()}`, { cache: "no-store" });
      if (r.ok) {
        const d = await r.json();
        if (d && d.ok) {
          studioBadges = { servers: d.servers_total, published: d.servers_published, errors: d.errors_total };
          window.DesktopHome?.renderFoldersGrid?.();
        }
      }
    } catch {}
  }

  async function loadAll(silent = false) {
    if (!window.OwnerAPI.getOwnerKey()) {
      needKey = true;
      loaded = true;
      window.SlideRouter.refresh();
      return false;
    }
    const [rSrv, rLog] = await Promise.all([
      window.OwnerAPI.coreApi("/api/studio/servers", "GET"),
      window.OwnerAPI.coreApi("/api/studio/logs?limit=150", "GET")
    ]);
    loaded = true;
    if (!rSrv.ok) {
      if (rSrv.status === 401) {
        needKey = true;
        if (!silent) window.OwnerUI.toast("🔐 OWNER_MASTER_KEY enter karein (401)", "warning");
      } else if (!silent) {
        window.OwnerUI.toast(`❌ ${(rSrv.data && rSrv.data.message) || "Load error"}`, "error");
      }
      window.SlideRouter.refresh();
      return false;
    }
    needKey = false;
    servers = rSrv.data.servers || [];
    logs = (rLog.ok && rLog.data && rLog.data.logs) ? rLog.data.logs : [];
    studioBadges = {
      servers: servers.length,
      published: servers.filter(s => (s.publish || {}).published).length,
      errors: logs.length
    };
    spawnPublishedFolders(servers);
    window.DesktopHome?.renderFoldersGrid?.();
    window.SlideRouter.refresh();
    return true;
  }

  // Gather current form state into a clean Server JSON object
  function collectStudioObject(baseSrv) {
    const cur = JSON.parse(JSON.stringify(baseSrv || makeBlankTemplate()));
    cur.identity = {
      ...(cur.identity || {}),
      name: (document.getElementById("ssName")?.value ?? cur.identity?.name ?? "").trim(),
      slug: (document.getElementById("ssSlug")?.value ?? cur.identity?.slug ?? "").trim().toLowerCase(),
      category: (document.getElementById("ssCat")?.value ?? cur.identity?.category ?? "Coaching / App").trim(),
      icon: (document.getElementById("ssIcon")?.value ?? cur.identity?.icon ?? "🖥️").trim() || "🖥️",
      color: (document.getElementById("ssColor")?.value ?? cur.identity?.color ?? "cyan").trim(),
      portalUrl: (document.getElementById("ssPortalUrl")?.value ?? cur.identity?.portalUrl ?? "").trim(),
      shareUrl: (document.getElementById("ssShareUrl")?.value ?? cur.identity?.shareUrl ?? "").trim()
    };
    cur.server = {
      ...(cur.server || {}),
      baseUrl: (document.getElementById("ssBaseUrl")?.value ?? cur.server?.baseUrl ?? "").trim(),
      apiPrefix: (document.getElementById("ssPrefix")?.value ?? cur.server?.apiPrefix ?? "").trim(),
      proxyWorkerUrl: (document.getElementById("ssProxyUrl")?.value ?? cur.server?.proxyWorkerUrl ?? "").trim(),
      useProxyByDefault: document.getElementById("ssUseProxy") ? Boolean(document.getElementById("ssUseProxy").checked) : Boolean(cur.server?.useProxyByDefault),
      timeoutMs: Number(document.getElementById("ssTimeout")?.value ?? cur.server?.timeoutMs ?? 10000),
      decryptMode: document.getElementById("ssDecrypt")?.value ?? cur.server?.decryptMode ?? "none"
    };
    const varsRaw = document.getElementById("ssVarsJson")?.value;
    if (varsRaw !== undefined && varsRaw.trim()) {
      try { cur.variables = JSON.parse(varsRaw); } catch {}
    }
    return cur;
  }

  function triggerJsonDownload(filename, obj) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  window.StudioV2 = {
    async unlock() {
      const k = (document.getElementById("ssUnlockKey")?.value || "").trim();
      if (!k) return window.OwnerUI.toast("OWNER_MASTER_KEY daalein!", "warning");
      window.OwnerAPI.setOwnerKey(k);
      await loadAll(false);
      window.OwnerAPI.fetchLiveStats();
    },

    async reload() {
      window.OwnerUI.toast("🔄 Syncing Server Studio with MongoDB...", "info");
      await loadAll(false);
      window.OwnerAPI.fetchLiveStats();
    },

    setFilter(f) { listFilter = f; window.SlideRouter.refresh(); },
    setSearch(q) { listSearch = String(q || "").trim().toLowerCase(); window.SlideRouter.refresh(); },
    setTab(t) { activeTab = t; window.SlideRouter.refresh(); },
    selectEndpoint(eid) { selectedEpId = eid; window.SlideRouter.refresh(); },

    async createBlankServer() {
      const blank = makeBlankTemplate("New Platform Server");
      const r = await window.OwnerAPI.coreApi("/api/studio/servers", "POST", blank);
      if (!r.ok) return window.OwnerUI.toast(`❌ ${(r.data && r.data.message) || "Create failed"}`, "error");
      await loadAll(true);
      window.OwnerAPI.fetchLiveStats();
      activeServerId = r.data.server.id;
      activeTab = "base";
      selectedEpId = ((r.data.server.endpoints || [])[0] || {}).id || "";
      window.OwnerUI.toast("➕ New Server Created! Fill manually or Upload JSON.", "success");
      window.SlideRouter.open("server_studio_v2", { serverId: r.data.server.id });
    },

    openStudio(sid) {
      const s = findServer(sid);
      if (!s) return;
      activeServerId = s.id;
      selectedEpId = ((s.endpoints || [])[0] || {}).id || "";
      window.SlideRouter.open("server_studio_v2", { serverId: s.id });
    },

    // 1. Download Standard Server JSON Format (Template or Current Server Config)
    downloadServerFormat(sid = "") {
      const existing = sid ? findServer(sid) : null;
      const obj = existing ? collectStudioObject(existing) : makeBlankTemplate("Example Coaching Portal");
      const fname = `${(obj.identity && obj.identity.slug) || "server_studio"}_format.json`;
      triggerJsonDownload(fname, obj);
      window.OwnerUI.toast(`📥 Downloaded ${fname} (Fill & Upload to Auto-Fill)`, "success");
    },

    // 2. Upload JSON File -> Auto-Fill All Fields & Save to MongoDB!
    triggerJsonUpload(sid = "") {
      const inp = document.getElementById("ssJsonFileInput");
      if (!inp) return;
      inp.dataset.targetSid = sid || "";
      inp.value = "";
      inp.click();
    },

    async handleJsonFileSelected(ev) {
      const file = ev.target?.files?.[0];
      if (!file) return;
      const targetSid = ev.target.dataset.targetSid || "";
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        if (!parsed || typeof parsed !== "object") throw new Error("Invalid JSON root object");

        const base = targetSid ? (findServer(targetSid) || {}) : {};
        const ident = { ...(base.identity || {}), ...(parsed.identity || {}) };
        if (!ident.name) ident.name = parsed.name || file.name.replace(/\.json$/i, "");
        if (!ident.slug) ident.slug = ident.name.toLowerCase().replace(/[^a-z0-9]+/g, "_");

        const payload = {
          ...base,
          ...parsed,
          id: targetSid || parsed.id || ident.slug,
          identity: ident,
          server: { ...(base.server || {}), ...(parsed.server || {}) },
          headers: Array.isArray(parsed.headers) ? parsed.headers : (base.headers || []),
          cookies: Array.isArray(parsed.cookies) ? parsed.cookies : (base.cookies || []),
          variables: { ...(base.variables || {}), ...(parsed.variables || {}) },
          captureAuth: { ...(base.captureAuth || {}), ...(parsed.captureAuth || {}) },
          endpoints: Array.isArray(parsed.endpoints) ? parsed.endpoints : (base.endpoints || []),
          mediaAndApp: { ...(base.mediaAndApp || {}), ...(parsed.mediaAndApp || {}) },
          publish: { ...(base.publish || {}), ...(parsed.publish || {}) }
        };

        // Optional vault secret if provided inside uploaded JSON
        if (parsed.vaultSecretValue) {
          payload.vaultSecretRef = parsed.vaultSecretRef || `vault://studio/${payload.id}/primary`;
          payload.vaultSecretValue = parsed.vaultSecretValue;
        }

        window.OwnerUI.toast("📤 Auto-Filling & Saving JSON to MongoDB...", "info");
        const r = await window.OwnerAPI.coreApi("/api/studio/servers", "POST", payload);
        if (!r.ok) return window.OwnerUI.toast(`❌ ${(r.data && r.data.message) || "JSON Save Failed"}`, "error");

        await loadAll(true);
        window.OwnerAPI.fetchLiveStats();
        activeServerId = r.data.server.id;
        selectedEpId = ((r.data.server.endpoints || [])[0] || {}).id || "";
        window.OwnerUI.toast(`✅ JSON Auto-Filled & Saved: "${ident.name}"!`, "success");
        window.SlideRouter.replace("server_studio_v2", { serverId: r.data.server.id });
      } catch (err) {
        window.OwnerUI.toast(`❌ Invalid JSON File: ${err.message}`, "error");
      }
    },

    // Download Error & Test Logs in Standard JSON Format
    downloadLogsJson(sid = "") {
      const filtered = sid ? logs.filter(l => l.serverId === sid) : logs;
      const out = {
        schema: "raj_server_logs_v2",
        serverId: sid || "all_servers",
        exportedAt: new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
        total: filtered.length,
        logs: filtered
      };
      triggerJsonDownload(`${sid || "all_servers"}_error_logs.json`, out);
      window.OwnerUI.toast(`📥 Exported ${filtered.length} Logs JSON!`, "success");
    },

    async clearLogs(sid = "") {
      const q = sid ? `?serverId=${encodeURIComponent(sid)}` : "";
      const r = await window.OwnerAPI.coreApi(`/api/studio/logs${q}`, "DELETE");
      if (r.ok) {
        await loadAll(true);
        window.OwnerAPI.fetchLiveStats();
        window.OwnerUI.toast("🗑 Logs Cleared", "info");
      }
    },

    async saveServer(sid) {
      const s = findServer(sid);
      if (!s) return;
      const updated = collectStudioObject(s);
      const vRef = (document.getElementById("ssVaultRef")?.value || "").trim();
      const vVal = (document.getElementById("ssVaultVal")?.value || "").trim();
      if (vRef && vVal) {
        updated.vaultSecretRef = vRef;
        updated.vaultSecretValue = vVal;
      }
      window.OwnerUI.toast("💾 Saving Server Config to MongoDB...", "info");
      const r = await window.OwnerAPI.coreApi("/api/studio/servers", "POST", updated);
      if (!r.ok) return window.OwnerUI.toast(`❌ ${(r.data && r.data.message) || "Save failed"}`, "error");
      await loadAll(true);
      window.OwnerAPI.fetchLiveStats();
      window.OwnerUI.toast("✅ Saved to MongoDB!", "success");
    },

    async addHeader(sid) {
      const s = findServer(sid);
      if (!s) return;
      const key = (document.getElementById("newHdrKey")?.value || "").trim();
      const value = (document.getElementById("newHdrVal")?.value || "").trim();
      if (!key) return window.OwnerUI.toast("Header Key daalein!", "warning");
      const next = [...(s.headers || []), { key, value, enabled: true }];
      const r = await window.OwnerAPI.coreApi("/api/studio/servers", "POST", { ...s, headers: next });
      if (r.ok) { await loadAll(true); window.OwnerUI.toast("✅ Header Added!", "success"); }
    },

    async removeHeader(sid, idx) {
      const s = findServer(sid);
      if (!s) return;
      const next = [...(s.headers || [])];
      next.splice(idx, 1);
      const r = await window.OwnerAPI.coreApi("/api/studio/servers", "POST", { ...s, headers: next });
      if (r.ok) await loadAll(true);
    },

    async addCookie(sid) {
      const s = findServer(sid);
      if (!s) return;
      const name = (document.getElementById("newCkName")?.value || "").trim();
      const value = (document.getElementById("newCkVal")?.value || "").trim();
      const domain = (document.getElementById("newCkDom")?.value || "").trim();
      if (!name) return window.OwnerUI.toast("Cookie Name daalein!", "warning");
      const next = [...(s.cookies || []), { name, value, domain, enabled: true }];
      const r = await window.OwnerAPI.coreApi("/api/studio/servers", "POST", { ...s, cookies: next });
      if (r.ok) { await loadAll(true); window.OwnerUI.toast("🍪 Cookie Saved!", "success"); }
    },

    async removeCookie(sid, idx) {
      const s = findServer(sid);
      if (!s) return;
      const next = [...(s.cookies || [])];
      next.splice(idx, 1);
      const r = await window.OwnerAPI.coreApi("/api/studio/servers", "POST", { ...s, cookies: next });
      if (r.ok) await loadAll(true);
    },

    async addEndpoint(sid) {
      const s = findServer(sid);
      if (!s) return;
      const name = (document.getElementById("newEpName")?.value || "").trim();
      const method = document.getElementById("newEpMethod")?.value || "GET";
      const path = (document.getElementById("newEpPath")?.value || "").trim();
      const role = document.getElementById("newEpRole")?.value || "custom";
      const rootPath = (document.getElementById("newEpRoot")?.value || "$").trim();
      const fieldsRaw = (document.getElementById("newEpFields")?.value || "{}").trim();
      const bodyRaw = (document.getElementById("newEpBody")?.value || "").trim();
      const onClickOpenEndpoint = (document.getElementById("newEpNext")?.value || "").trim();
      const passParamKey = (document.getElementById("newEpParamKey")?.value || "").trim();
      const passParamSrc = (document.getElementById("newEpParamSrc")?.value || "id").trim();

      if (!name || !path.startsWith("/")) return window.OwnerUI.toast("Endpoint Name aur '/' path required hai!", "warning");

      let fields = {};
      if (fieldsRaw) {
        try { fields = JSON.parse(fieldsRaw); } catch { return window.OwnerUI.toast("Response Fields JSON invalid hai!", "warning"); }
      }
      let bodyObj = null;
      if (bodyRaw) {
        try { bodyObj = JSON.parse(bodyRaw); } catch { bodyObj = bodyRaw; }
      }

      const newEp = {
        id: "ep_" + Date.now().toString(36).slice(-5),
        name, method, path, role,
        body: bodyObj,
        responseMap: { type: "list", rootPath, fields },
        onClickOpenEndpoint,
        passParam: passParamKey ? { [passParamKey]: passParamSrc } : {}
      };
      const nextEps = [...(s.endpoints || []), newEp];
      const r = await window.OwnerAPI.coreApi("/api/studio/servers", "POST", { ...s, endpoints: nextEps });
      if (r.ok) {
        selectedEpId = newEp.id;
        await loadAll(true);
        window.OwnerUI.toast(`✅ Endpoint "${name}" Added!`, "success");
      }
    },

    async deleteEndpoint(sid, epId) {
      const s = findServer(sid);
      if (!s) return;
      const nextEps = (s.endpoints || []).filter(e => e.id !== epId);
      const r = await window.OwnerAPI.coreApi("/api/studio/servers", "POST", { ...s, endpoints: nextEps });
      if (r.ok) {
        if (selectedEpId === epId) selectedEpId = (nextEps[0] || {}).id || "";
        await loadAll(true);
        window.OwnerUI.toast("🗑 Endpoint Deleted", "info");
      }
    },

    async saveCaptureRules(sid) {
      const s = findServer(sid);
      if (!s) return;
      const cap = {
        loginEndpointId: document.getElementById("capLoginEp")?.value || "",
        extractTokenPath: (document.getElementById("capTokPath")?.value || "$.data.token").trim(),
        saveToVar: (document.getElementById("capSaveVar")?.value || "user_token").trim(),
        autoCaptureCookies: Boolean(document.getElementById("capAutoCk")?.checked),
        autoRetryOn401: Boolean(document.getElementById("capAuto401")?.checked)
      };
      const r = await window.OwnerAPI.coreApi("/api/studio/servers", "POST", { ...s, captureAuth: cap });
      if (r.ok) { await loadAll(true); window.OwnerUI.toast("💾 Capture & 401 Auto-Heal Saved!", "success"); }
    },

    async runCaptureProbe(sid) {
      await this.saveCaptureRules(sid);
      const s = findServer(sid);
      const loginId = (s && s.captureAuth && s.captureAuth.loginEndpointId) || selectedEpId;
      if (!loginId) return window.OwnerUI.toast("Pehle Login / Probe Endpoint select karein!", "warning");
      window.OwnerUI.toast("🎣 Capturing Headers & Cookies...", "info");
      const r = await window.OwnerAPI.coreApi(`/api/studio/servers/${encodeURIComponent(sid)}/test`, "POST", {
        endpointId: loginId,
        autoSaveCaptured: true
      });
      if (r.ok) {
        lastTestBundle = r.data.result;
        if (r.data.server) {
          const idx = servers.findIndex(x => x.id === sid);
          if (idx >= 0) servers[idx] = r.data.server;
        }
        window.OwnerUI.toast(`🍪 Captured ${(lastTestBundle.captured_cookies || []).length} Cookies & Headers!`, "success");
        window.SlideRouter.refresh();
      }
    },

    async saveMapper(sid, epId) {
      const s = findServer(sid);
      if (!s) return;
      const mapType = document.getElementById("mapType")?.value || "list";
      const rootPath = (document.getElementById("mapRoot")?.value || "$").trim();
      const fieldsRaw = (document.getElementById("mapFields")?.value || "{}").trim();
      let fields = {};
      try { fields = JSON.parse(fieldsRaw); } catch { return window.OwnerUI.toast("Fields JSON invalid hai!", "warning"); }
      const nextEps = (s.endpoints || []).map(e => e.id === epId ? { ...e, responseMap: { type: mapType, rootPath, fields } } : e);
      const r = await window.OwnerAPI.coreApi("/api/studio/servers", "POST", { ...s, endpoints: nextEps });
      if (r.ok) { await loadAll(true); window.OwnerUI.toast("🗺️ Response Mapper Saved!", "success"); }
    },

    async executeTest(sid, overrideVars = null) {
      const epId = selectedEpId || ((findServer(sid)?.endpoints || [])[0] || {}).id || "";
      if (!epId) return window.OwnerUI.toast("Pehle koi Endpoint select ya add karein!", "warning");

      let varsObj = overrideVars || {};
      if (!overrideVars) {
        const vTxt = (document.getElementById("testRuntimeVars")?.value || "").trim();
        if (vTxt) {
          try { varsObj = JSON.parse(vTxt); } catch { return window.OwnerUI.toast("Runtime Variables JSON invalid hai!", "warning"); }
        }
      }
      const useProxy = document.getElementById("testUseProxy") ? Boolean(document.getElementById("testUseProxy").checked) : null;
      const saveCk = document.getElementById("testSaveCk") ? Boolean(document.getElementById("testSaveCk").checked) : false;

      window.OwnerUI.toast("🧪 Executing Request via Render Backend...", "info");
      const r = await window.OwnerAPI.coreApi(`/api/studio/servers/${encodeURIComponent(sid)}/test`, "POST", {
        endpointId: epId,
        variables: varsObj,
        useProxy,
        autoSaveCaptured: saveCk
      });
      if (!r.ok) {
        await loadAll(true);
        return window.OwnerUI.toast(`❌ ${(r.data && r.data.message) || "Test failed"}`, "error");
      }
      lastTestBundle = r.data.result;
      if (r.data.server) {
        const idx = servers.findIndex(x => x.id === sid);
        if (idx >= 0) servers[idx] = r.data.server;
      }
      await loadAll(true);
      window.OwnerAPI.fetchLiveStats();
      window.OwnerUI.toast(
        `${lastTestBundle.ok ? "🟢" : "🔴"} HTTP ${lastTestBundle.status_code} • ${lastTestBundle.latency_ms}ms${r.data.healed_401 ? " (401 Auto-Healed!)" : ""}`,
        lastTestBundle.ok ? "success" : "warning"
      );
    },

    // Drill-Down Parent -> Child Endpoint Chaining!
    async drillDownItem(sid, nextEpId, paramMapJson, rawItemJson) {
      const rawItem = JSON.parse(decodeURIComponent(rawItemJson));
      const pMap = JSON.parse(decodeURIComponent(paramMapJson));
      const nextVars = {};
      Object.entries(pMap || {}).forEach(([varKey, itemField]) => {
        nextVars[varKey] = rawItem[itemField] ?? rawItem._raw?.[itemField] ?? "";
      });
      selectedEpId = nextEpId;
      activeTab = "test";
      window.SlideRouter.refresh();
      await this.executeTest(sid, nextVars);
    },

    async publishServer(sid, published = true) {
      const env = document.getElementById("pubEnv")?.value || "production";
      const spawnFolder = document.getElementById("pubSpawn") ? Boolean(document.getElementById("pubSpawn").checked) : true;
      window.OwnerUI.toast(published ? "🚀 Publishing & Syncing to All Coachings..." : "⏸ Unpublishing...", "info");
      const r = await window.OwnerAPI.coreApi(`/api/studio/servers/${encodeURIComponent(sid)}/publish`, "POST", {
        published, env, spawnFolder
      });
      if (!r.ok) return window.OwnerUI.toast(`❌ ${(r.data && r.data.message) || "Publish failed"}`, "error");
      await loadAll(true);
      window.OwnerAPI.fetchLiveStats();
      window.OwnerUI.toast(
        published ? `🎉 Published! "${r.data.published_coaching?.name || sid}" ab All Coachings mein live hai!` : "⏸ Unpublished",
        "success"
      );
    },

    deleteServer(sid, name) {
      window.OwnerUI.confirmAction({
        title: `Delete Server "${name}"?`,
        message: "Server config aur endpoints MongoDB se permanently delete honge.",
        confirmLabel: "🗑 Delete",
        danger: true,
        onConfirm: async () => {
          const r = await window.OwnerAPI.coreApi(`/api/studio/servers/${encodeURIComponent(sid)}`, "DELETE");
          if (r.ok) {
            await loadAll(true);
            window.OwnerAPI.fetchLiveStats();
            window.OwnerUI.toast("🗑 Server Deleted", "info");
            window.SlideRouter.back();
          }
        }
      });
    }
  };

  // ==================== SLIDE 1: SERVERS STUDIO LIST ====================
  window.SlideRouter.register("server_studio_list", {
    title: "🖥️ Server Studio v2",
    subtitle: "Manual + JSON Auto-Fill • 9-in-1 API Studio • Auto-Publish Coachings",
    headerRight() {
      return `
        <button onclick="StudioV2.downloadServerFormat('')" class="btn-3d b-cyan py-1.5 px-2.5 text-xs" title="Download Format JSON">📥 Format</button>
        <button onclick="StudioV2.triggerJsonUpload('')" class="btn-3d b-purple py-1.5 px-2.5 text-xs" title="Upload JSON to Auto-Fill">📤 Upload JSON</button>
        <button onclick="StudioV2.createBlankServer()" class="btn-3d b-green py-1.5 px-2.5 text-xs">➕ New</button>
      `;
    },
    render() {
      if (needKey) return window.OwnerModAuth.renderKeyCard("StudioV2.unlock()");

      const filtered = servers.filter(s => {
        const isPub = Boolean((s.publish || {}).published);
        if (listFilter === "published" && !isPub) return false;
        if (listFilter === "draft" && isPub) return false;
        const blob = `${s.id} ${(s.identity || {}).name || ""} ${(s.server || {}).baseUrl || ""}`.toLowerCase();
        if (listSearch && !blob.includes(listSearch)) return false;
        return true;
      });

      return `
        <input id="ssJsonFileInput" type="file" accept="application/json,.json" class="hidden" onchange="StudioV2.handleJsonFileSelected(event)">

        <div class="card-3d space-y-3 border-cyan-500/40 text-xs">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="font-black text-sm text-cyan-300">⚡ JSON Format Download & Auto-Fill Upload</div>
            <div class="flex flex-wrap gap-2">
              <button onclick="StudioV2.downloadServerFormat('')" class="btn-3d b-cyan py-1.5 px-3 text-[11px]">📥 Download Template JSON</button>
              <button onclick="StudioV2.triggerJsonUpload('')" class="btn-3d b-green py-1.5 px-3 text-[11px]">📤 Upload JSON (Auto-Fill)</button>
              <button onclick="StudioV2.downloadLogsJson('')" class="btn-3d b-amber py-1.5 px-3 text-[11px]">📥 Logs JSON (${logs.length})</button>
            </div>
          </div>
          <input type="text" value="${esc(listSearch)}" oninput="StudioV2.setSearch(this.value)" placeholder="🔍 Search server name, slug ya base URL..." class="inp-3d">
          <div class="flex gap-2 overflow-x-auto pb-1">
            <button onclick="StudioV2.setFilter('all')" class="chip-3d ${listFilter === "all" ? "active" : ""}">All (${servers.length})</button>
            <button onclick="StudioV2.setFilter('published')" class="chip-3d ${listFilter === "published" ? "active" : ""}">🚀 Published</button>
            <button onclick="StudioV2.setFilter('draft')" class="chip-3d ${listFilter === "draft" ? "active" : ""}">📝 Draft</button>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          ${filtered.length ? filtered.map(s => {
            const ident = s.identity || {};
            const scfg = s.server || {};
            const pub = s.publish || {};
            const srvErrs = logs.filter(l => l.serverId === s.id).length;
            return `
              <div onclick="StudioV2.openStudio('${esc(s.id)}')" class="card-3d cursor-pointer space-y-2.5 border-sky-500/40 hover:border-cyan-300 transition text-xs">
                <div class="flex items-start justify-between gap-2">
                  <div class="flex items-center gap-2.5 min-w-0">
                    <div class="ico-4d g-${esc(ident.color || "cyan")}" style="width:48px;height:48px;font-size:22px;border-radius:14px;">${esc(ident.icon || "🖥️")}</div>
                    <div class="min-w-0">
                      <div class="font-black text-sm text-white truncate">${esc(ident.name || s.id)}</div>
                      <div class="text-[10.5px] font-mono text-sky-400 truncate">${esc(scfg.baseUrl || "Base URL not set")}${esc(scfg.apiPrefix || "")}</div>
                    </div>
                  </div>
                  <span class="px-2 py-0.5 rounded-full text-[9.5px] font-black shrink-0 ${pub.published ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"}">${pub.published ? "PUBLISHED" : "DRAFT"}</span>
                </div>
                <div class="flex items-center justify-between text-[10.5px] text-slate-400 font-bold pt-1 border-t border-slate-800/80">
                  <span>📡 ${(s.endpoints || []).length} Endpoints • 🍪 ${(s.cookies || []).length} Cookies</span>
                  <span class="${srvErrs ? "text-rose-400" : "text-emerald-400"}">${srvErrs ? `🚨 ${srvErrs} Errors` : "0 Errors"}</span>
                </div>
              </div>`;
          }).join("") : `<div class="card-3d col-span-full text-center py-10 text-xs text-slate-400 font-bold">Koi server nahi mila — "➕ New" se manual add karein ya "📤 Upload JSON" dabayein.</div>`}
        </div>`;
    },
    onMount() { if (!loaded) loadAll(true); }
  });

  // ==================== SLIDE 2: FULL 9-TAB SERVER STUDIO WORKSPACE ====================
  window.SlideRouter.register("server_studio_v2", {
    title(p) {
      const s = findServer(p.serverId || activeServerId);
      return s ? `🖥️ ${(s.identity && s.identity.name) || s.id}` : "Server Studio v2";
    },
    subtitle: "1.Base • 2.Headers • 3.Endpoints • 4.Cookies • 5.Capture • 6.Map • 7.Test • 8.Publish • 9.Logs",
    headerRight(p) {
      const sid = p.serverId || activeServerId;
      return `
        <button onclick="StudioV2.downloadServerFormat('${esc(sid)}')" class="btn-3d b-cyan py-1.5 px-2.5 text-xs" title="Download JSON">📥</button>
        <button onclick="StudioV2.triggerJsonUpload('${esc(sid)}')" class="btn-3d b-purple py-1.5 px-2.5 text-xs" title="Upload JSON">📤</button>
        <button onclick="StudioV2.saveServer('${esc(sid)}')" class="btn-3d b-green py-1.5 px-2.5 text-xs">💾</button>
      `;
    },
    render(p) {
      if (needKey) return window.OwnerModAuth.renderKeyCard("StudioV2.unlock()");
      const s = findServer(p.serverId || activeServerId);
      if (!s) return `<div class="card-3d text-center py-10 text-rose-400 font-bold">Server nahi mila.</div>`;

      const sid = s.id;
      const ident = s.identity || {};
      const scfg = s.server || {};
      const hdrs = s.headers || [];
      const cks = s.cookies || [];
      const eps = s.endpoints || [];
      const cap = s.captureAuth || {};
      const pub = s.publish || {};
      const curEp = eps.find(e => e.id === selectedEpId) || eps[0] || null;
      if (curEp && !selectedEpId) selectedEpId = curEp.id;

      const TABS = [
        ["base", "1. Base URL"],
        ["headers", `2. Headers (${hdrs.length})`],
        ["endpoints", `3. Endpoints (${eps.length})`],
        ["cookies", `4. Cookies (${cks.length})`],
        ["capture", "5. Get Hdr/Ck"],
        ["response", "6. Response"],
        ["test", "7. Testing"],
        ["publish", "8. Publish"],
        ["errors", `9. Error Logs (${logs.filter(l => l.serverId === sid).length})`]
      ];

      let tabContent = "";

      if (activeTab === "base") {
        tabContent = `
          <div class="card-3d space-y-3 border-sky-500/40 text-xs">
            <div class="font-black text-sm text-sky-300">1. Base URL, Identity & Variables</div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div><label class="font-bold text-white">App / Server Name *</label><input id="ssName" type="text" value="${esc(ident.name || "")}" class="inp-3d mt-1"></div>
              <div><label class="font-bold text-sky-300">Slug (Coachings Sync ID)</label><input id="ssSlug" type="text" value="${esc(ident.slug || "")}" class="inp-3d mt-1 font-mono"></div>
              <div><label class="font-bold text-slate-300">Category</label><input id="ssCat" type="text" value="${esc(ident.category || "Coaching / App")}" class="inp-3d mt-1"></div>
              <div class="sm:col-span-2"><label class="font-bold text-emerald-300">Base URL (HTTPS SSRF Safe) *</label><input id="ssBaseUrl" type="text" value="${esc(scfg.baseUrl || "")}" placeholder="https://api.example.com" class="inp-3d mt-1 font-mono"></div>
              <div><label class="font-bold text-slate-300">API Prefix (Optional)</label><input id="ssPrefix" type="text" value="${esc(scfg.apiPrefix || "")}" placeholder="/get ya /api/v1" class="inp-3d mt-1 font-mono"></div>
              <div><label class="font-bold text-amber-300">CF Proxy Worker URL (403 Bypass)</label><input id="ssProxyUrl" type="text" value="${esc(scfg.proxyWorkerUrl || "")}" class="inp-3d mt-1 font-mono"></div>
              <div><label class="font-bold text-slate-300">Timeout (ms)</label><input id="ssTimeout" type="number" value="${scfg.timeoutMs || 10000}" class="inp-3d mt-1"></div>
              <div>
                <label class="font-bold text-purple-300">Response Decode Mode</label>
                <select id="ssDecrypt" class="inp-3d mt-1">
                  <option value="none" ${scfg.decryptMode === "none" ? "selected" : ""}>Plain JSON / Text</option>
                  <option value="base64_json" ${scfg.decryptMode === "base64_json" ? "selected" : ""}>Base64 → JSON</option>
                </select>
              </div>
              <div><label class="font-bold text-slate-300">Portal URL</label><input id="ssPortalUrl" type="text" value="${esc(ident.portalUrl || "")}" class="inp-3d mt-1 font-mono"></div>
              <div><label class="font-bold text-slate-300">Icon Emoji</label><input id="ssIcon" type="text" value="${esc(ident.icon || "🖥️")}" class="inp-3d mt-1"></div>
              <div>
                <label class="font-bold text-slate-300">3D Folder Color</label>
                <select id="ssColor" class="inp-3d mt-1">
                  ${["cyan", "blue", "indigo", "green", "amber", "purple", "rose", "teal"].map(c => `<option value="${c}" ${(ident.color || "cyan") === c ? "selected" : ""}>${c.toUpperCase()}</option>`).join("")}
                </select>
              </div>
            </div>
            <label class="flex items-center gap-2 font-bold text-amber-300 cursor-pointer pt-1">
              <input id="ssUseProxy" type="checkbox" ${scfg.useProxyByDefault ? "checked" : ""} class="w-4 h-4 accent-amber-500">
              <span>Route requests through Cloudflare Proxy Worker by default</span>
            </label>
            <div>
              <label class="font-bold text-sky-300">Variables JSON (Use as {{var_name}} in URL / Headers / Body)</label>
              <textarea id="ssVarsJson" rows="3" class="inp-3d mt-1 font-mono text-[11px]">${esc(JSON.stringify(s.variables || {}, null, 2))}</textarea>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-slate-800">
              <input id="ssVaultRef" type="text" placeholder="Optional Vault Secret Ref e.g. vault://studio/${esc(sid)}/key" class="inp-3d font-mono">
              <input id="ssVaultVal" type="password" placeholder="Optional Secret Value (Encrypted in MongoDB)" class="inp-3d">
            </div>
            <button onclick="StudioV2.saveServer('${esc(sid)}')" class="btn-3d b-green w-full py-3 text-sm">💾 Save Server Config to MongoDB</button>
          </div>`;
      } else if (activeTab === "headers") {
        tabContent = `
          <div class="card-3d space-y-3 border-indigo-500/40 text-xs">
            <div class="font-black text-sm text-indigo-300">2. Request Headers (Supports {{variables}} & {{vault_secret}})</div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input id="newHdrKey" type="text" placeholder="Header Key e.g. Authorization" class="inp-3d font-mono">
              <input id="newHdrVal" type="text" placeholder="Value e.g. Bearer {{user_token}}" class="inp-3d font-mono">
              <button onclick="StudioV2.addHeader('${esc(sid)}')" class="btn-3d b-blue py-2">➕ Add Header</button>
            </div>
            <div class="space-y-2">
              ${hdrs.length ? hdrs.map((h, i) => `
                <div class="row-3d flex items-center justify-between gap-2">
                  <div class="min-w-0 font-mono"><b class="text-sky-300">${esc(h.key)}:</b> <span class="text-slate-200 break-all">${esc(h.value)}</span></div>
                  <button onclick="StudioV2.removeHeader('${esc(sid)}',${i})" class="btn-3d b-rose py-1 px-2 text-[10px]">🗑</button>
                </div>`).join("") : `<div class="text-center py-6 text-slate-400">Abhi koi header add nahi hua.</div>`}
            </div>
          </div>`;
      } else if (activeTab === "endpoints") {
        tabContent = `
          <div class="card-3d space-y-3 border-purple-500/40 text-xs">
            <div class="font-black text-sm text-purple-300">3. Endpoints & Drill-Down Chaining</div>
            <div class="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input id="newEpName" type="text" placeholder="Endpoint Name *" class="inp-3d">
              <select id="newEpMethod" class="inp-3d"><option>GET</option><option>POST</option><option>PUT</option><option>PATCH</option><option>DELETE</option></select>
              <input id="newEpPath" type="text" placeholder="/courses?uid={{uid}}" class="inp-3d font-mono sm:col-span-2">
              <select id="newEpRole" class="inp-3d"><option value="custom">Custom Action</option><option value="auth_login">Auth / Login Capture</option><option value="courses_list">Courses List</option><option value="subjects_list">Subjects List</option><option value="content_list">Videos / PDFs</option></select>
              <input id="newEpRoot" type="text" value="$.data" placeholder="JSON Root Path e.g. $.data" class="inp-3d font-mono">
              <input id="newEpFields" type="text" value='{"id":"id","title":"title"}' placeholder="Mapped Fields JSON" class="inp-3d font-mono sm:col-span-2">
            </div>
            <textarea id="newEpBody" rows="2" placeholder='Optional POST/PUT Body JSON e.g. {"course_id":"{{course_id}}"}' class="inp-3d font-mono text-[11px]"></textarea>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select id="newEpNext" class="inp-3d">
                <option value="">On Item Click → Open Next Endpoint (Optional)</option>
                ${eps.map(e => `<option value="${esc(e.id)}">→ ${esc(e.name)} (${esc(e.path)})</option>`).join("")}
              </select>
              <input id="newEpParamKey" type="text" placeholder="Pass Var Name e.g. course_id" class="inp-3d font-mono">
              <input id="newEpParamSrc" type="text" value="id" placeholder="From Item Field e.g. id" class="inp-3d font-mono">
            </div>
            <button onclick="StudioV2.addEndpoint('${esc(sid)}')" class="btn-3d b-green w-full py-2.5">➕ Save Endpoint to MongoDB</button>
          </div>

          <div class="space-y-2">
            ${eps.length ? eps.map(e => `
              <div class="row-3d flex items-center justify-between gap-2 text-xs">
                <div class="min-w-0">
                  <span class="px-2 py-0.5 rounded bg-indigo-500/25 text-indigo-300 font-black text-[10px]">${esc(e.method)}</span>
                  <b class="text-white ml-1.5">${esc(e.name)}</b>
                  <span class="font-mono text-sky-400 ml-1.5">${esc(e.path)}</span>
                  ${e.onClickOpenEndpoint ? `<div class="text-[10px] text-emerald-400 font-bold mt-0.5">⛓️ Chains to: ${esc(e.onClickOpenEndpoint)}</div>` : ""}
                </div>
                <div class="flex gap-1.5 shrink-0">
                  <button onclick="StudioV2.selectEndpoint('${esc(e.id)}'); StudioV2.setTab('test');" class="btn-3d b-blue py-1 px-2.5 text-[10.5px]">🧪 Test</button>
                  <button onclick="StudioV2.deleteEndpoint('${esc(sid)}','${esc(e.id)}')" class="btn-3d b-rose py-1 px-2 text-[10.5px]">🗑</button>
                </div>
              </div>`).join("") : `<div class="card-3d text-center py-6 text-slate-400">Abhi koi endpoint nahi hai.</div>`}
          </div>`;
      } else if (activeTab === "cookies") {
        tabContent = `
          <div class="card-3d space-y-3 border-amber-500/40 text-xs">
            <div class="font-black text-sm text-amber-300">4. Cookies Jar (Sent in Cookie Header on Requests)</div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input id="newCkName" type="text" placeholder="Cookie Name e.g. PHPSESSID" class="inp-3d font-mono">
              <input id="newCkVal" type="text" placeholder="Cookie Value or {{session_id}}" class="inp-3d font-mono">
              <input id="newCkDom" type="text" placeholder="Domain (Optional)" class="inp-3d font-mono">
            </div>
            <button onclick="StudioV2.addCookie('${esc(sid)}')" class="btn-3d b-amber w-full py-2.5">🍪 Add Cookie</button>
            <div class="space-y-2 pt-1">
              ${cks.length ? cks.map((c, i) => `
                <div class="row-3d flex items-center justify-between gap-2">
                  <div class="min-w-0 font-mono"><b class="text-amber-300">${esc(c.name)}</b> = <span class="text-slate-200 break-all">${esc(c.value)}</span></div>
                  <button onclick="StudioV2.removeCookie('${esc(sid)}',${i})" class="btn-3d b-rose py-1 px-2 text-[10px]">🗑</button>
                </div>`).join("") : `<div class="text-center py-6 text-slate-400">Abhi koi cookie save nahi hai (Tab 5 se auto-capture bhi kar sakte hain).</div>`}
            </div>
          </div>`;
      } else if (activeTab === "capture") {
        tabContent = `
          <div class="card-3d space-y-3 border-emerald-500/40 text-xs">
            <div class="font-black text-sm text-emerald-300">5. Get Header & Cookies (Auto-Capture + 401 Healing)</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label class="font-bold text-sky-300">Login / Probe Endpoint</label>
                <select id="capLoginEp" class="inp-3d mt-1">
                  <option value="">-- Select Endpoint --</option>
                  ${eps.map(e => `<option value="${esc(e.id)}" ${cap.loginEndpointId === e.id ? "selected" : ""}>${esc(e.name)} (${esc(e.method)} ${esc(e.path)})</option>`).join("")}
                </select>
              </div>
              <div><label class="font-bold text-amber-300">JSON Token Path (e.g. $.data.token)</label><input id="capTokPath" type="text" value="${esc(cap.extractTokenPath || "$.data.token")}" class="inp-3d mt-1 font-mono"></div>
              <div><label class="font-bold text-emerald-300">Save Token to Variable</label><input id="capSaveVar" type="text" value="${esc(cap.saveToVar || "user_token")}" class="inp-3d mt-1 font-mono"></div>
              <div class="flex flex-col justify-center gap-2 pt-2">
                <label class="flex items-center gap-2 font-bold text-white cursor-pointer"><input id="capAutoCk" type="checkbox" ${cap.autoCaptureCookies !== false ? "checked" : ""} class="w-4 h-4 accent-emerald-500"><span>Auto-Save Set-Cookie to Jar</span></label>
                <label class="flex items-center gap-2 font-bold text-amber-300 cursor-pointer"><input id="capAuto401" type="checkbox" ${cap.autoRetryOn401 !== false ? "checked" : ""} class="w-4 h-4 accent-amber-500"><span>Auto-Refresh on 401/403</span></label>
              </div>
            </div>
            <div class="flex flex-wrap gap-2">
              <button onclick="StudioV2.saveCaptureRules('${esc(sid)}')" class="btn-3d b-blue flex-1 py-2.5">💾 Save Capture Rules</button>
              <button onclick="StudioV2.runCaptureProbe('${esc(sid)}')" class="btn-3d b-green flex-1 py-2.5">🎣 Run & Capture Now</button>
            </div>
          </div>`;
      } else if (activeTab === "response") {
        const rm = (curEp && curEp.responseMap) || { type: "list", rootPath: "$", fields: {} };
        tabContent = `
          <div class="card-3d space-y-3 border-cyan-500/40 text-xs">
            <div class="font-black text-sm text-cyan-300">6. Response Mapper (${esc(curEp ? curEp.name : "Endpoint")})</div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label class="font-bold text-slate-300">Output Shape</label>
                <select id="mapType" class="inp-3d mt-1">
                  <option value="list" ${rm.type === "list" ? "selected" : ""}>List (Cards / Drill-Down)</option>
                  <option value="single" ${rm.type === "single" ? "selected" : ""}>Single Object</option>
                  <option value="auto" ${rm.type === "auto" ? "selected" : ""}>Auto Detect</option>
                </select>
              </div>
              <div class="sm:col-span-2"><label class="font-bold text-sky-300">Root JSON Path (e.g. $.data.courses ya $)</label><input id="mapRoot" type="text" value="${esc(rm.rootPath || "$")}" class="inp-3d mt-1 font-mono"></div>
            </div>
            <div>
              <label class="font-bold text-emerald-300">Field Mapping JSON (Output Key → Source Key in Item)</label>
              <textarea id="mapFields" rows="3" class="inp-3d mt-1 font-mono text-[11px]">${esc(JSON.stringify(rm.fields || {}, null, 2))}</textarea>
            </div>
            ${curEp ? `<button onclick="StudioV2.saveMapper('${esc(sid)}','${esc(curEp.id)}')" class="btn-3d b-green w-full py-2.5">💾 Save Response Mapper</button>` : ""}
          </div>`;
      } else if (activeTab === "test") {
        const b = lastTestBundle;
        const mappedItems = (b && b.mapped && Array.isArray(b.mapped.items)) ? b.mapped.items : [];
        const nextEp = curEp && curEp.onClickOpenEndpoint;
        const pMap = (curEp && curEp.passParam) || {};

        tabContent = `
          <div class="card-3d space-y-3 border-emerald-500/40 text-xs">
            <div class="font-black text-sm text-emerald-300">7. Live Endpoint Tester (Request + Response + Headers + Cookies)</div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select onchange="StudioV2.selectEndpoint(this.value)" class="inp-3d sm:col-span-2 font-bold">
                ${eps.map(e => `<option value="${esc(e.id)}" ${curEp && curEp.id === e.id ? "selected" : ""}>[${esc(e.method)}] ${esc(e.name)} (${esc(e.path)})</option>`).join("")}
              </select>
              <button onclick="StudioV2.executeTest('${esc(sid)}')" class="btn-3d b-green py-2.5 font-black">▶ Send Live Test</button>
            </div>
            <input id="testRuntimeVars" type="text" placeholder='Runtime Vars JSON e.g. {"uid":"1317922","course_id":"647"}' class="inp-3d font-mono">
            <div class="flex flex-wrap gap-4 text-[11px] font-bold">
              <label class="flex items-center gap-1.5 cursor-pointer text-amber-300"><input id="testUseProxy" type="checkbox" ${scfg.useProxyByDefault ? "checked" : ""} class="accent-amber-500"><span>Use CF Proxy</span></label>
              <label class="flex items-center gap-1.5 cursor-pointer text-sky-300"><input id="testSaveCk" type="checkbox" class="accent-sky-500"><span>Save Captured Cookies</span></label>
            </div>
          </div>

          ${b ? `
            <div class="card-3d space-y-3 ${b.ok ? "border-emerald-500/50" : "border-rose-500/50"} text-xs">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="font-black text-sm ${b.ok ? "text-emerald-300" : "text-rose-400"}">
                  ${b.ok ? "✅" : "❌"} HTTP ${esc(b.status_code)} • ${esc(b.latency_ms)} ms • ${esc(b.size_bytes || 0)} B
                </div>
                <span class="font-mono text-[10.5px] text-sky-400 truncate max-w-full">${esc(b.url || "")}</span>
              </div>
              ${b.error_message ? `<div class="p-2.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 font-bold">${esc(b.error_message)}</div>` : ""}

              ${mappedItems.length ? `
                <div class="space-y-2">
                  <div class="font-black text-sky-300">🗺️ Mapped Output (${mappedItems.length} Items)${nextEp ? " • Click item to drill down!" : ""}</div>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    ${mappedItems.map(it => {
                      const cleanItem = Object.fromEntries(Object.entries(it).filter(([k]) => k !== "_raw"));
                      const encItem = encodeURIComponent(JSON.stringify(cleanItem));
                      const encMap = encodeURIComponent(JSON.stringify(pMap));
                      return `
                        <div ${nextEp ? `onclick="StudioV2.drillDownItem('${esc(sid)}','${esc(nextEp)}','${encMap}','${encItem}')"` : ""} class="row-3d ${nextEp ? "cursor-pointer hover:border-sky-400" : ""} space-y-1">
                          <div class="font-black text-white truncate">${esc(cleanItem.title || cleanItem.name || cleanItem.id || "Item")}</div>
                          <div class="text-[10.5px] font-mono text-slate-400 truncate">${esc(JSON.stringify(cleanItem))}</div>
                        </div>`;
                    }).join("")}
                  </div>
                </div>` : ""}

              <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                <div><div class="font-bold text-slate-400 mb-1">Sent Headers (Redacted)</div><pre class="p-2.5 rounded-xl bg-[#050a16] text-[10.5px] text-sky-300 overflow-x-auto max-h-36 m-0">${esc(JSON.stringify(b.sent_headers || {}, null, 2))}</pre></div>
                <div><div class="font-bold text-slate-400 mb-1">Response Headers & Captured Cookies (${(b.captured_cookies || []).length})</div><pre class="p-2.5 rounded-xl bg-[#050a16] text-[10.5px] text-emerald-300 overflow-x-auto max-h-36 m-0">${esc(JSON.stringify({ headers: b.response_headers || {}, cookies: b.captured_cookies || [] }, null, 2))}</pre></div>
              </div>

              <div>
                <div class="font-bold text-slate-400 mb-1">Raw Response Body</div>
                <pre class="p-3 rounded-xl bg-[#050a16] border border-slate-800 text-[11px] text-slate-200 overflow-x-auto max-h-64 m-0">${esc(b.raw_body || "")}</pre>
              </div>
            </div>` : ""}`;
      } else if (activeTab === "publish") {
        tabContent = `
          <div class="card-3d space-y-3 border-emerald-500/50 text-xs">
            <div class="font-black text-sm text-emerald-300">8. Publish Server / Website → Auto-Shows in All Coachings!</div>
            <p class="text-slate-300 leading-relaxed m-0">
              Publish dabate hi yeh website/app aapke <b>🏫 All Coachings</b> folder (MongoDB <code>coachings</code> collection) mein automatically add/update ho jayegi, aur chahein toh Dashboard par iska alag 3D/4D folder bhi ban jayega.
            </p>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label class="font-bold text-sky-300">Environment</label>
                <select id="pubEnv" class="inp-3d mt-1">
                  <option value="production" ${pub.env === "production" ? "selected" : ""}>🚀 Production (LIVE)</option>
                  <option value="staging" ${pub.env === "staging" ? "selected" : ""}>🧪 Staging</option>
                </select>
              </div>
              <div class="flex items-end pb-2">
                <label class="flex items-center gap-2 font-bold text-emerald-300 cursor-pointer"><input id="pubSpawn" type="checkbox" ${pub.spawnFolder !== false ? "checked" : ""} class="w-4 h-4 accent-emerald-500"><span>Also Spawn 3D Folder on Home</span></label>
              </div>
            </div>
            <div class="flex flex-wrap gap-2">
              <button onclick="StudioV2.publishServer('${esc(sid)}', true)" class="btn-3d b-green flex-1 py-3 text-sm">🚀 Publish & Sync to All Coachings</button>
              ${pub.published ? `<button onclick="StudioV2.publishServer('${esc(sid)}', false)" class="btn-3d b-amber py-3 px-4 text-xs">⏸ Unpublish</button>` : ""}
              <button onclick="StudioV2.deleteServer('${esc(sid)}','${esc(ident.name || sid)}')" class="btn-3d b-rose py-3 px-4 text-xs">🗑 Delete</button>
            </div>
          </div>`;
      } else {
        const sLogs = logs.filter(l => l.serverId === sid);
        tabContent = `
          <div class="card-3d space-y-3 border-rose-500/40 text-xs">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="font-black text-sm text-rose-400">9. Server Error Logs (${sLogs.length})</div>
              <div class="flex gap-2">
                <button onclick="StudioV2.downloadLogsJson('${esc(sid)}')" class="btn-3d b-cyan py-1.5 px-3 text-[11px]">📥 Download Logs JSON</button>
                <button onclick="StudioV2.clearLogs('${esc(sid)}')" class="btn-3d b-rose py-1.5 px-3 text-[11px]">🗑 Clear</button>
              </div>
            </div>
            <div class="space-y-2">
              ${sLogs.length ? sLogs.map(l => `
                <div class="row-3d border-rose-500/30 space-y-1">
                  <div class="flex justify-between"><b class="text-rose-300">[${esc(l.method)}] HTTP ${esc(l.status)} • ${esc(l.latencyMs)}ms</b><span class="text-[10px] text-slate-400">${esc(l.at)}</span></div>
                  <div class="font-mono text-[10.5px] text-sky-400 break-all">${esc(l.url)}</div>
                  <div class="text-amber-200 font-bold">${esc(l.errorMessage)}</div>
                  ${l.responsePreview ? `<pre class="p-2 rounded-lg bg-[#050a16] text-[10px] text-slate-300 overflow-x-auto max-h-28 m-0">${esc(l.responsePreview)}</pre>` : ""}
                </div>`).join("") : `<div class="text-center py-8 text-slate-400 font-bold">Is server ke liye koi error log nahi hai.</div>`}
            </div>
          </div>`;
      }

      return `
        <input id="ssJsonFileInput" type="file" accept="application/json,.json" class="hidden" onchange="StudioV2.handleJsonFileSelected(event)">
        <div class="flex gap-1.5 overflow-x-auto pb-1">
          ${TABS.map(([k, lbl]) => `<button onclick="StudioV2.setTab('${k}')" class="chip-3d ${activeTab === k ? "active" : ""}">${esc(lbl)}</button>`).join("")}
        </div>
        ${tabContent}
      `;
    }
  });

  // AUTO-REGISTER 3D/4D FOLDER ON CLEAN DASHBOARD
  window.OwnerOS.registerFolder({
    id: "server_studio_v2",
    name: "Server Studio",
    subtitle: "9-in-1 API & JSON Auto-Fill",
    icon: "🖥️",
    color: "cyan",
    order: 2,
    badge: () => (studioBadges.servers !== null ? `${studioBadges.servers} Srvs` : null),
    open: () => window.SlideRouter.open("server_studio_list")
  });

  fetchSummary();
})();
