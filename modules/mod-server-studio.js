// =========================================================================
// SERVER STUDIO v6 — CLEAN PRO (ZERO KACHARA, ZERO-ERROR DETAIL FETCHER)
// (modules/mod-server-studio.js)
// ONLY 5 Essential 3D Folders inside every Server:
//   1. ⚙️ Setup     (Base URL, Proxy, Variables, Headers, Cookies)
//   2. 🔗 APIs      (Endpoints List, Add/Edit/Reorder/Delete, 1-Tap Test)
//   3. 📱 App View  (Original Coaching App Preview + Raw/Headers Inspector)
//   4. 🚀 Publish   (Sync to All Coachings, Clean JSON Export/Import, Clone)
//   5. 🚨 Errors    (Failed Logs, Fix Hints, Retry, Export Logs JSON)
// =========================================================================
(function registerServerStudioV6() {
  const esc = window.OwnerUI.esc;
  const LS_SERVERS = "raj_studio_v3_servers";
  const LS_LOGS = "raj_studio_v3_logs";
  const LS_SYNC = "raj_studio_v3_sync_meta";

  const ROLES = {
    courses_list: "🎓 1. Courses / Batches",
    subjects_list: "📚 2. Subjects / Folders",
    topics_list: "🗂️ 3. Topics / Sub-Folders",
    content_list: "🎬 4. Classes / Lessons",
    video_play: "▶️ 5. Play Video",
    pdf_play: "📄 6. Play / Fetch PDF",
    hls_proxy: "📡 HLS Stream Proxy",
    auth_login: "🔐 Login / Key Verify",
    test_series: "📝 Test Series / CBT",
    user_profile: "👤 User Profile",
    custom: "⚙️ Custom API"
  };

  function roleLabel(r) {
    return ROLES[r] || ROLES.custom;
  }

  const VAR_ALIASES = {
    course_id: ["course_id", "courseId", "courseid", "batch_id", "batchId", "cid"],
    subject_id: ["subject_id", "subjectid", "subjectId", "folder_id", "folderId", "fid"],
    topic_id: ["topic_id", "topicid", "topicId", "chapter_id", "chapterId", "folder_id", "folderId"],
    folder_id: ["folder_id", "folderId", "folderid", "topic_id", "topicId", "chapter_id", "chapterId", "subject_id", "subjectid", "subjectId", "fid"],
    chapter_id: ["chapter_id", "chapterId", "topic_id", "topicId", "folder_id", "folderId"],
    video_id: ["video_id", "videoId", "videoid", "lesson_id", "lessonId", "lessonid", "content_id", "contentId", "class_id", "classId", "lecture_id"],
    lesson_id: ["lesson_id", "lessonId", "lessonid", "video_id", "videoId", "videoid", "content_id", "contentId", "class_id", "classId", "lecture_id"],
    class_id: ["class_id", "classId", "video_id", "videoId", "lesson_id", "lessonId", "content_id", "contentId"],
    pdf_id: ["pdf_id", "pdfId", "doc_id", "document_id", "note_id", "material_id"],
    user_id: ["user_id", "userId", "userid", "uid", "student_id"],
    video_url: ["video_url", "videoUrl", "play_url", "playUrl", "stream_url", "streamUrl", "m3u8_url", "m3u8", "hls_url", "hls", "download_link", "video_link", "file_url"],
    pdf_url: ["pdf_url", "pdfUrl", "pdf_link", "pdfLink", "notes_url", "pdf_file", "pdf", "doc_url"],
    user_token: ["user_token", "token", "access_token", "accessToken", "auth_token", "jwt"]
  };

  const OPTIONAL_QUERY_VARS = new Set(["folder_id", "folderid", "parent_id", "parentid", "parent_folder_id", "chapter_id", "topic_id", "subject_id", "folder_name", "folder_path", "folder_names", "user_id", "userid", "uid", "page", "limit", "search", "q"]);
  const STUDIO_FOLDER_TYPES = ["folder", "subfolder", "sub_folder", "dir", "directory", "subject", "chapter", "topic", "unit", "module", "section", "playlist", "branch", "course_folder"];

  let servers = readJson(LS_SERVERS, []);
  let logs = readJson(LS_LOGS, []);
  let syncMeta = readJson(LS_SYNC, { dirtyIds: [], lastCloudSync: "" });

  let activeServerId = "";
  let selectedEpId = "";
  let setupTab = "base"; // base | headers | cookies
  let viewMode = "app"; // app | raw
  let execMode = "cf_edge"; // cf_edge | direct | render
  let editEpId = "";
  let editHdrIdx = -1;
  let editCkIdx = -1;
  let listFilter = "all";
  let listSearch = "";
  let appSearch = "";
  let appFilter = "all";
  let appBreadcrumbs = [];
  let courseDetailItem = null;
  let activePlayer = null;
  let lastBundle = null;
  let epStatusMap = {}; // epId -> { ok, status_code, latency_ms }
  let adminHelpSearch = "";
  let adminTargetEpId = "";
  let inlineEditOpen = false;
  let renderedItemsCache = [];
  let flowWarningMsg = "";
  let detailsMode = "view"; // view | edit
  let detailsEditTab = "identity"; // identity | server | auth | mapping | media | appsec | payments | rawjson
  let detailsSearch = "";
  let appTheme = "sky"; // sky (Sky-Blue Light default) | dark
  let activePdf = null; // { title, url, useGview }
  let studioIstTimer = null;
  let folderTrail = []; // [{ id, name }] for unlimited subfolder path & folder_names[]
  let appRenderLimit = 60; // Smooth 60 FPS chunked rendering even for 500+ subfolders!
  let navInFlight = false;
  let appLiveStats = {}; // sid -> { courses, subjects, topics, classes, pdfs }
  let syncTimer = null;
  let pulledOnce = false;
  let hlsInst = null;

  function readJson(k, fb) {
    try { const v = JSON.parse(localStorage.getItem(k)); return v ?? fb; } catch { return fb; }
  }

  function getIstClockParts() {
    const now = new Date();
    try {
      const timeStr = new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true
      }).format(now).toUpperCase();
      const dateStr = new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata", weekday: "short", day: "2-digit", month: "short", year: "numeric"
      }).format(now);
      return { timeStr: `${timeStr} IST`, dateStr };
    } catch {
      return { timeStr: now.toLocaleTimeString(), dateStr: now.toDateString() };
    }
  }

  function ensureStudioAppStyles() {
    if (document.getElementById("studioAppV8Styles")) return;
    const st = document.createElement("style");
    st.id = "studioAppV8Styles";
    st.textContent = `
      .sa-wrap { border-radius: 22px; overflow: hidden; border: 1.5px solid rgba(56,189,248,.35); transition: background .18s ease, color .18s ease; }
      .sa-wrap.sa-sky { background: linear-gradient(180deg,#e0f2fe 0%,#f0f9ff 48%,#f8fafc 100%); color: #0f172a; }
      .sa-wrap.sa-dark { background: linear-gradient(180deg,#081226 0%,#0b1730 100%); color: #f8fafc; }
      .sa-ist-bar { position: sticky; top: 0; z-index: 25; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 7px 14px; font-size: 11px; font-weight: 800; background: linear-gradient(90deg,#0284c7,#0369a1); color: #fff; border-bottom: 1px solid rgba(255,255,255,.18); }
      .sa-dark .sa-ist-bar { background: linear-gradient(90deg,#0c1e3d,#11294f); color: #7dd3fc; border-bottom: 1px solid rgba(56,189,248,.25); }
      .sa-card { border-radius: 18px; border: 1px solid rgba(14,165,233,.24); background: #ffffff; color: #0f172a; box-shadow: 0 4px 14px rgba(2,132,199,.08); }
      .sa-dark .sa-card { background: linear-gradient(180deg,#132344,#0b152b); color: #f8fafc; border-color: rgba(56,189,248,.28); box-shadow: 0 5px 0 #040915; }
      .sa-pill { border-radius: 999px; padding: 5px 12px; font-size: 11px; font-weight: 800; border: 1px solid rgba(2,132,199,.25); background: #e0f2fe; color: #0369a1; cursor: pointer; white-space: nowrap; }
      .sa-pill.active { background: #0284c7; color: #fff; border-color: #0284c7; }
      .sa-dark .sa-pill { background: #0d1a33; color: #bae6fd; border-color: #243b66; }
      .sa-dark .sa-pill.active { background: #2563eb; color: #fff; border-color: #60a5fa; }
      .sa-inp { width: 100%; border-radius: 12px; padding: 8px 12px; font-size: 12.5px; font-weight: 600; outline: none; border: 1.5px solid #bae6fd; background: #fff; color: #0f172a; }
      .sa-dark .sa-inp { border-color: #274070; background: #071022; color: #f8fafc; }
      .sa-vid-box { position: relative; border-radius: 16px; overflow: hidden; background: #000; aspect-ratio: 16/9; }
      .sa-vid-overlay { position: absolute; left: 8px; right: 8px; top: 8px; display: flex; justify-content: space-between; align-items: center; gap: 6px; padding: 5px 10px; border-radius: 12px; background: rgba(15,23,42,0.08); color: #fff; pointer-events: auto; }
      .sa-vid-overlay button { background: rgba(15,23,42,0.14); color: #fff; border: 1px solid rgba(255,255,255,0.28); border-radius: 8px; padding: 3px 8px; font-size: 10.5px; font-weight: 800; cursor: pointer; }
      .sa-pdf-frame { width: 100%; height: 74vh; min-height: 460px; border: 0; display: block; background: #fff; }
    `;
    document.head.appendChild(st);
  }

  function startStudioIstTicker() {
    if (studioIstTimer) clearInterval(studioIstTimer);
    const tick = () => {
      const tEl = document.getElementById("saIstTime");
      const dEl = document.getElementById("saIstDate");
      if (!tEl && !dEl) return;
      const p = getIstClockParts();
      if (tEl) tEl.textContent = p.timeStr;
      if (dEl) dEl.textContent = p.dateStr;
    };
    tick();
    studioIstTimer = setInterval(tick, 1000);
  }

  // ==================== PURE-JS ZERO-DEPENDENCY ZIP BUILDER ====================
  function crc32Bytes(u8) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < u8.length; i++) {
      c ^= u8[i];
      for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1));
    }
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function buildZipBlob(filesMap) {
    const enc = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const [name, content] of Object.entries(filesMap)) {
      const nameU8 = enc.encode(name);
      const dataU8 = enc.encode(String(content ?? ""));
      const crc = crc32Bytes(dataU8);
      const len = dataU8.length;

      const lh = new Uint8Array(30 + nameU8.length);
      const ldv = new DataView(lh.buffer);
      ldv.setUint32(0, 0x04034b50, true);
      ldv.setUint16(4, 20, true);
      ldv.setUint16(6, 0x0800, true);
      ldv.setUint16(8, 0, true);
      ldv.setUint32(14, crc, true);
      ldv.setUint32(18, len, true);
      ldv.setUint32(22, len, true);
      ldv.setUint16(26, nameU8.length, true);
      lh.set(nameU8, 30);
      localParts.push(lh, dataU8);

      const ch = new Uint8Array(46 + nameU8.length);
      const cdv = new DataView(ch.buffer);
      cdv.setUint32(0, 0x02014b50, true);
      cdv.setUint16(4, 20, true);
      cdv.setUint16(6, 20, true);
      cdv.setUint16(8, 0x0800, true);
      cdv.setUint16(10, 0, true);
      cdv.setUint32(16, crc, true);
      cdv.setUint32(20, len, true);
      cdv.setUint32(24, len, true);
      cdv.setUint16(28, nameU8.length, true);
      cdv.setUint32(42, offset, true);
      ch.set(nameU8, 46);
      centralParts.push(ch);

      offset += lh.length + dataU8.length;
    }

    const centralSize = centralParts.reduce((a, b) => a + b.length, 0);
    const eocd = new Uint8Array(22);
    const edv = new DataView(eocd.buffer);
    const count = Object.keys(filesMap).length;
    edv.setUint32(0, 0x06054b50, true);
    edv.setUint16(8, count, true);
    edv.setUint16(10, count, true);
    edv.setUint32(12, centralSize, true);
    edv.setUint32(16, offset, true);

    return new Blob([...localParts, ...centralParts, eocd], { type: "application/zip" });
  }

  // ==================== STANDALONE LIVE WEBSITE CODE GENERATOR ====================
  const STANDALONE_PORTAL_CSS = "/* Published Batches-Only Portal \u2014 60 FPS Smooth (Sky-Blue Default + Dark Mode) */\n* { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }\n:root {\n  --bg: linear-gradient(180deg, #bae6fd 0%, #e0f2fe 35%, #f0f9ff 100%);\n  --card: #ffffff;\n  --card-border: rgba(2, 132, 199, 0.22);\n  --text: #0f172a;\n  --muted: #475569;\n  --accent: #0284c7;\n  --accent2: #2563eb;\n  --pill-bg: #e0f2fe;\n  --pill-txt: #0369a1;\n  --inp-bg: #ffffff;\n  --inp-bd: #bae6fd;\n  --shadow: 0 6px 18px rgba(2, 132, 199, 0.10);\n}\nbody.dark {\n  --bg: linear-gradient(180deg, #050c1b 0%, #091429 100%);\n  --card: #0f1d38;\n  --card-border: rgba(56, 189, 248, 0.24);\n  --text: #f8fafc;\n  --muted: #94a3b8;\n  --accent: #38bdf8;\n  --accent2: #3b82f6;\n  --pill-bg: #0c1932;\n  --pill-txt: #bae6fd;\n  --inp-bg: #071022;\n  --inp-bd: #243b66;\n  --shadow: 0 6px 18px rgba(0, 0, 0, 0.42);\n}\nhtml, body {\n  margin: 0; padding: 0; min-height: 100vh;\n  background: var(--bg); background-attachment: fixed;\n  color: var(--text);\n  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;\n}\n.ist-topbar {\n  position: fixed; top: 0; left: 0; right: 0; z-index: 90; height: 34px;\n  display: flex; align-items: center; justify-content: space-between; gap: 10px;\n  padding: 0 14px; font-size: 11.5px; font-weight: 800;\n  background: linear-gradient(90deg, #0284c7, #0369a1); color: #ffffff;\n  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.16);\n}\nbody.dark .ist-topbar { background: linear-gradient(90deg, #0a1830, #10254a); color: #7dd3fc; border-bottom: 1px solid rgba(56,189,248,.22); }\n.app-header {\n  position: sticky; top: 34px; z-index: 80;\n  background: rgba(255, 255, 255, 0.94); border-bottom: 1px solid var(--card-border);\n  padding: 10px 14px;\n}\nbody.dark .app-header { background: rgba(11, 21, 42, 0.96); }\n.shell { max-width: 1140px; margin: 0 auto; width: 100%; }\n.main-stage { padding: 48px 14px 48px; }\n.hdr-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }\n.brand { display: flex; align-items: center; gap: 10px; min-width: 0; }\n.brand-ico {\n  width: 42px; height: 42px; border-radius: 13px; flex-shrink: 0;\n  background: linear-gradient(135deg, #38bdf8, #2563eb); color: #fff;\n  display: flex; align-items: center; justify-content: center; font-size: 21px;\n  overflow: hidden;\n}\n.brand-ico img { width: 100%; height: 100%; object-fit: cover; }\n.brand-name { font-size: 15px; font-weight: 900; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.brand-sub { font-size: 11px; font-weight: 700; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.btn {\n  border: 0; border-radius: 12px; padding: 8px 13px; font-size: 12px; font-weight: 800;\n  cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 5px;\n  text-decoration: none; transition: transform .08s ease;\n}\n.btn:active { transform: translateY(2px); }\n.btn-primary { background: linear-gradient(180deg, #0ea5e9, #0284c7); color: #fff; }\n.btn-green { background: linear-gradient(180deg, #10b981, #059669); color: #fff; }\n.btn-amber { background: linear-gradient(180deg, #fbbf24, #d97706); color: #0f172a; }\n.btn-soft { background: var(--pill-bg); color: var(--pill-txt); border: 1px solid var(--card-border); }\n.btn-rose { background: linear-gradient(180deg, #fb7185, #e11d48); color: #fff; }\n.card { background: var(--card); border: 1px solid var(--card-border); border-radius: 18px; box-shadow: var(--shadow); }\n.stats-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 7px; margin: 12px 0; }\n.stat-box { background: var(--card); border: 1px solid var(--card-border); border-radius: 14px; padding: 8px 4px; text-align: center; }\n.stat-lbl { font-size: 9.5px; font-weight: 900; color: var(--accent); }\n.stat-val { font-size: 15px; font-weight: 900; margin-top: 2px; }\n.toolbar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin: 10px 0 14px; }\n.inp { flex: 1; min-width: 180px; padding: 9px 13px; border-radius: 13px; border: 1.5px solid var(--inp-bd); background: var(--inp-bg); color: var(--text); font-size: 13px; font-weight: 600; outline: none; }\n.chips { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 2px; }\n.chip { padding: 6px 12px; border-radius: 999px; font-size: 11.5px; font-weight: 800; border: 1px solid var(--card-border); background: var(--pill-bg); color: var(--pill-txt); cursor: pointer; white-space: nowrap; }\n.chip.active { background: var(--accent2); color: #fff; border-color: var(--accent2); }\n.crumbs { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 8px 12px; border-radius: 13px; background: var(--card); border: 1px solid var(--card-border); font-size: 11.5px; font-weight: 800; margin-bottom: 12px; }\n.crumb-link { color: var(--accent2); cursor: pointer; }\n.courses-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(265px, 1fr)); gap: 14px; }\n.course-card { overflow: hidden; display: flex; flex-direction: column; }\n.thumb-box { position: relative; aspect-ratio: 16/9; width: 100%; background: linear-gradient(135deg, #0ea5e9, #1d4ed8); display: flex; align-items: center; justify-content: center; overflow: hidden; cursor: pointer; }\n.thumb-box img { width: 100%; height: 100%; object-fit: cover; display: block; }\n.badge-tl { position: absolute; top: 8px; left: 8px; display: flex; gap: 4px; flex-wrap: wrap; }\n.badge-tr { position: absolute; top: 8px; right: 8px; }\n.tag { padding: 3px 9px; border-radius: 999px; font-size: 10px; font-weight: 900; }\n.tag-free { background: #10b981; color: #fff; }\n.tag-price { background: #facc15; color: #0f172a; }\n.tag-cat { background: rgba(15, 23, 42, 0.78); color: #e0f2fe; }\n.tag-off { background: #e11d48; color: #fff; }\n.c-body { padding: 12px; display: flex; flex-direction: column; justify-content: space-between; gap: 10px; flex: 1; }\n.c-title { font-size: 14.5px; font-weight: 900; line-height: 1.3; cursor: pointer; }\n.c-sub { font-size: 11.5px; color: var(--muted); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }\n.c-meta { display: flex; flex-wrap: wrap; gap: 6px; font-size: 10.5px; font-weight: 700; color: var(--muted); }\n.folders-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 11px; }\n.folder-card { padding: 12px; display: flex; align-items: center; gap: 11px; cursor: pointer; }\n.f-ico { width: 44px; height: 44px; border-radius: 13px; background: linear-gradient(135deg, #38bdf8, #2563eb); color: #fff; display: flex; align-items: center; justify-content: center; font-size: 20px; flex-shrink: 0; overflow: hidden; }\n.f-ico img { width: 100%; height: 100%; object-fit: cover; }\n.lessons-list { display: flex; flex-direction: column; gap: 10px; }\n.lesson-card { padding: 11px; display: flex; align-items: center; gap: 11px; flex-wrap: wrap; }\n.l-thumb { width: 104px; height: 60px; border-radius: 11px; background: #0f172a; overflow: hidden; flex-shrink: 0; display: flex; align-items: center; justify-content: center; position: relative; font-size: 24px; color: #fff; }\n.l-thumb img { width: 100%; height: 100%; object-fit: cover; }\n.l-dur { position: absolute; bottom: 4px; right: 4px; padding: 1px 5px; border-radius: 5px; background: rgba(0,0,0,.78); font-size: 9px; font-weight: 800; color: #fff; }\n.player-wrap { margin-bottom: 14px; overflow: hidden; }\n.vid-stage { position: relative; background: #000; aspect-ratio: 16/9; width: 100%; }\n.vid-stage video { width: 100%; height: 100%; object-fit: contain; display: block; }\n.vid-overlay-top {\n  position: absolute; top: 8px; left: 8px; right: 8px;\n  display: flex; align-items: center; justify-content: space-between; gap: 6px;\n  padding: 5px 10px; border-radius: 11px;\n  background: rgba(15, 23, 42, 0.06); color: #fff;\n}\n.vid-ov-btn {\n  background: rgba(15, 23, 42, 0.14); color: #fff;\n  border: 1px solid rgba(255, 255, 255, 0.28); border-radius: 8px;\n  padding: 4px 8px; font-size: 10.5px; font-weight: 800; cursor: pointer;\n}\n.pdf-wrap { overflow: hidden; margin-bottom: 14px; }\n.pdf-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 9px 12px; border-bottom: 1px solid var(--card-border); flex-wrap: wrap; }\n.pdf-frame { width: 100%; height: 78vh; min-height: 480px; border: 0; display: block; background: #fff; }\n.sec-title { font-size: 12px; font-weight: 900; text-transform: uppercase; letter-spacing: .5px; color: var(--accent); margin: 14px 0 8px; }\n.center-box { padding: 36px 18px; text-align: center; }\n.toast { position: fixed; bottom: 18px; left: 50%; transform: translateX(-50%); z-index: 120; background: #0f172a; color: #fff; padding: 9px 16px; border-radius: 999px; font-size: 12px; font-weight: 800; box-shadow: 0 8px 24px rgba(0,0,0,.35); display: none; }\n@media (max-width: 640px) {\n  .stats-grid { gap: 5px; }\n  .stat-lbl { font-size: 8.5px; }\n  .stat-val { font-size: 13.5px; }\n  .courses-grid { grid-template-columns: 1fr; }\n}\n";
  const STANDALONE_PORTAL_JS = "/* Published Batches-Only Portal Runtime v8.5 (Unlimited Nested Subfolders \u2022 Zero-Error Engine) */\n(function () {\n  var CFG = window.LIVE_PORTAL_CONFIG || null;\n  var state = {\n    theme: \"sky\",\n    epId: \"\",\n    items: [],\n    singleItem: null,\n    role: \"courses_list\",\n    loading: false,\n    navBusy: false,\n    errorMsg: \"\",\n    emptySubfolder: false,\n    search: \"\",\n    filter: \"all\",\n    renderLimit: 60,\n    crumbs: [],\n    folderTrail: [],\n    detailItem: null,\n    player: null,\n    pdf: null,\n    stats: { courses: 0, subjects: 0, topics: 0, classes: 0, pdfs: 0 },\n    vars: {}\n  };\n  var hlsObj = null;\n\n  var VAR_ALIASES = {\n    course_id: [\"course_id\", \"courseId\", \"courseid\", \"batch_id\", \"batchId\", \"cid\"],\n    subject_id: [\"subject_id\", \"subjectid\", \"subjectId\", \"folder_id\", \"folderId\", \"fid\"],\n    topic_id: [\"topic_id\", \"topicid\", \"topicId\", \"chapter_id\", \"chapterId\", \"folder_id\", \"folderId\"],\n    folder_id: [\"folder_id\", \"folderId\", \"folderid\", \"topic_id\", \"topicId\", \"chapter_id\", \"chapterId\", \"subject_id\", \"subjectid\", \"subjectId\", \"fid\"],\n    chapter_id: [\"chapter_id\", \"chapterId\", \"topic_id\", \"topicId\", \"folder_id\", \"folderId\"],\n    video_id: [\"video_id\", \"videoId\", \"videoid\", \"lesson_id\", \"lessonId\", \"lessonid\", \"content_id\", \"contentId\", \"class_id\", \"classId\"],\n    lesson_id: [\"lesson_id\", \"lessonId\", \"lessonid\", \"video_id\", \"videoId\", \"videoid\", \"content_id\", \"contentId\", \"class_id\", \"classId\"],\n    class_id: [\"class_id\", \"classId\", \"video_id\", \"videoId\", \"lesson_id\", \"lessonId\"],\n    pdf_id: [\"pdf_id\", \"pdfId\", \"doc_id\", \"document_id\", \"note_id\"],\n    user_id: [\"user_id\", \"userId\", \"userid\", \"uid\", \"student_id\"],\n    video_url: [\"video_url\", \"videoUrl\", \"play_url\", \"playUrl\", \"stream_url\", \"streamUrl\", \"m3u8_url\", \"m3u8\", \"hls_url\", \"download_link\", \"video_link\", \"file_url\"],\n    pdf_url: [\"pdf_url\", \"pdfUrl\", \"pdf_link\", \"pdfLink\", \"notes_url\", \"pdf_file\", \"pdf\", \"doc_url\"],\n    user_token: [\"user_token\", \"token\", \"access_token\", \"accessToken\", \"auth_token\", \"jwt\"]\n  };\n  var OPT_VARS = new Set([\"folder_id\", \"folderid\", \"parent_id\", \"parentid\", \"parent_folder_id\", \"chapter_id\", \"topic_id\", \"subject_id\", \"folder_name\", \"folder_path\", \"folder_names\", \"user_id\", \"userid\", \"uid\", \"page\", \"limit\", \"search\", \"q\"]);\n  var ROLE_RANK = { courses_list: 1, subjects_list: 2, topics_list: 3, content_list: 4, video_play: 5 };\n  var FOLDER_TYPES = [\"folder\", \"subfolder\", \"sub_folder\", \"dir\", \"directory\", \"subject\", \"chapter\", \"topic\", \"unit\", \"module\", \"section\", \"playlist\", \"branch\", \"course_folder\"];\n\n  function esc(v) {\n    return String(v === undefined || v === null ? \"\" : v)\n      .replace(/&/g, \"&amp;\").replace(/</g, \"&lt;\").replace(/>/g, \"&gt;\")\n      .replace(/\"/g, \"&quot;\").replace(/'/g, \"&#39;\");\n  }\n  function stripHtml(v) { return String(v || \"\").replace(/<[^>]*>/g, \" \").replace(/\\s+/g, \" \").trim(); }\n  function toast(msg) {\n    var el = document.getElementById(\"lpToast\");\n    if (!el) return;\n    el.textContent = msg;\n    el.style.display = \"block\";\n    clearTimeout(el._t);\n    el._t = setTimeout(function () { el.style.display = \"none\"; }, 2600);\n  }\n  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }\n\n  function startIstClock() {\n    var tick = function () {\n      var now = new Date();\n      try {\n        var t = new Intl.DateTimeFormat(\"en-IN\", { timeZone: \"Asia/Kolkata\", hour: \"2-digit\", minute: \"2-digit\", second: \"2-digit\", hour12: true }).format(now).toUpperCase();\n        var d = new Intl.DateTimeFormat(\"en-IN\", { timeZone: \"Asia/Kolkata\", weekday: \"short\", day: \"2-digit\", month: \"short\", year: \"numeric\" }).format(now);\n        var te = document.getElementById(\"istTime\"), de = document.getElementById(\"istDate\");\n        if (te) te.textContent = t + \" IST\";\n        if (de) de.textContent = d;\n      } catch (e) {}\n    };\n    tick();\n    setInterval(tick, 1000);\n  }\n\n  function applyTheme(t) {\n    state.theme = t === \"dark\" ? \"dark\" : \"sky\";\n    document.body.classList.toggle(\"dark\", state.theme === \"dark\");\n    try { localStorage.setItem(\"lp_theme\", state.theme); } catch (e) {}\n    var btn = document.getElementById(\"themeBtn\");\n    if (btn) btn.textContent = state.theme === \"dark\" ? \"\u2600\ufe0f Sky\" : \"\ud83c\udf19 Dark\";\n  }\n\n  function syncFolderTrailVars() {\n    var names = state.folderTrail.map(function (x) { return x.name; }).filter(Boolean);\n    state.vars.folder_name = names.length ? names[names.length - 1] : \"\";\n    state.vars.folder_path = names.join(\"/\");\n    state.vars.folder_names = names.length ? JSON.stringify(names) : \"\";\n    state.vars.folder_depth = String(names.length);\n    state.vars.parent_folder_id = state.folderTrail.length >= 2 ? String(state.folderTrail[state.folderTrail.length - 2].id || \"\") : \"\";\n  }\n\n  function lookupVar(k) {\n    var vars = state.vars || {};\n    if (vars[k] !== undefined && vars[k] !== null && String(vars[k]).trim() !== \"\") return String(vars[k]).trim();\n    var kl = String(k).toLowerCase();\n    var entries = Object.entries(vars);\n    for (var i = 0; i < entries.length; i++) {\n      if (entries[i][0].toLowerCase() === kl && String(entries[i][1] || \"\").trim() !== \"\") return String(entries[i][1]).trim();\n    }\n    var aEntries = Object.entries(VAR_ALIASES);\n    for (var j = 0; j < aEntries.length; j++) {\n      var canon = aEntries[j][0], aliases = aEntries[j][1];\n      if (aliases.some(function (a) { return a.toLowerCase() === kl; })) {\n        if (vars[canon] && String(vars[canon]).trim()) return String(vars[canon]).trim();\n        for (var m = 0; m < aliases.length; m++) {\n          if (vars[aliases[m]] && String(vars[aliases[m]]).trim()) return String(vars[aliases[m]]).trim();\n        }\n      }\n    }\n    return \"\";\n  }\n\n  function replaceVars(str, encVal) {\n    var out = String(str || \"\");\n    out = out.replace(/\\{\\{\\s*([a-zA-Z0-9_.-]+)\\s*\\}\\}/g, function (m, k) {\n      var v = lookupVar(k);\n      return v === \"\" ? m : (encVal ? encodeURIComponent(v) : v);\n    });\n    out = out.replace(/\\{([a-zA-Z_][a-zA-Z0-9_-]{0,40})\\}/g, function (m, k) {\n      var v = lookupVar(k);\n      return v === \"\" ? m : (encVal ? encodeURIComponent(v) : v);\n    });\n    return out;\n  }\n\n  // Clean URL Builder: DROPS empty optional params (like empty folderId/userId) so PHP/Node APIs NEVER throw HTTP 400!\n  function buildUrl(ep) {\n    var base = replaceVars((CFG.server && CFG.server.baseUrl) || \"\", false).trim().replace(/\\/+$/, \"\");\n    var pref = replaceVars((CFG.server && CFG.server.apiPrefix) || \"\", false).trim().replace(/\\/+$/, \"\");\n    var rawP = String((ep && ep.path) || \"/\").trim();\n    var qi = rawP.indexOf(\"?\");\n    var pPart = qi >= 0 ? rawP.slice(0, qi) : rawP;\n    var qPart = qi >= 0 ? rawP.slice(qi + 1) : \"\";\n    pPart = replaceVars(pPart, false);\n    if (qPart) {\n      var cleanSegs = [];\n      qPart.split(\"&\").forEach(function (seg) {\n        if (!seg) return;\n        var eq = seg.indexOf(\"=\");\n        if (eq < 0) { cleanSegs.push(replaceVars(seg, true)); return; }\n        var k = seg.slice(0, eq);\n        var rawV = seg.slice(eq + 1);\n        var rv = replaceVars(rawV, true);\n        if (/^\\{+[a-zA-Z0-9_.-]+\\}+$/.test(rv)) {\n          var cname = rv.replace(/[{}]/g, \"\").toLowerCase();\n          if (OPT_VARS.has(cname)) return; // OMIT empty optional param cleanly!\n        }\n        cleanSegs.push(k + \"=\" + rv);\n      });\n      qPart = cleanSegs.join(\"&\");\n    }\n    var full = qPart ? pPart + \"?\" + qPart : pPart;\n    if (/^https?:\\/\\//i.test(full)) return full;\n    return base + pref + (full.startsWith(\"/\") ? full : \"/\" + full);\n  }\n\n  function resolveAsset(raw) {\n    var v = String(raw || \"\").trim();\n    if (!v || v === \"null\" || v === \"undefined\") return \"\";\n    if (/^https?:\\/\\//i.test(v) || v.startsWith(\"data:\")) return v;\n    if (v.startsWith(\"//\")) return \"https:\" + v;\n    var base = String((CFG.identity && (CFG.identity.assetBaseUrl || CFG.identity.portalUrl)) || (CFG.server && CFG.server.baseUrl) || \"\").trim().replace(/\\/+$/, \"\");\n    return base ? (v.startsWith(\"/\") ? base + v : base + \"/\" + v) : \"\";\n  }\n\n  function safeParseJson(txt) {\n    var s = String(txt || \"\").replace(/^\\uFEFF/, \"\").trim();\n    if (!s) return null;\n    try { return JSON.parse(s); } catch (e) {}\n    var i1 = s.indexOf(\"{\"), i2 = s.indexOf(\"[\");\n    var st = (i1 >= 0 && i2 >= 0) ? Math.min(i1, i2) : Math.max(i1, i2);\n    if (st >= 0) {\n      var last = s.lastIndexOf(s[st] === \"{\" ? \"}\" : \"]\");\n      if (last > st) { try { return JSON.parse(s.slice(st, last + 1)); } catch (e) {} }\n    }\n    return null;\n  }\n\n  function getByPath(obj, p) {\n    if (!obj) return null;\n    var c = String(p || \"\").trim();\n    if (!c || c === \"$\" || c === \"$.\") return obj;\n    c = c.replace(/^\\$\\.?/, \"\");\n    var cur = obj;\n    var parts = c.split(\".\");\n    for (var i = 0; i < parts.length; i++) {\n      var seg = parts[i];\n      if (cur && typeof cur === \"object\" && seg in cur) cur = cur[seg];\n      else if (Array.isArray(cur) && /^\\d+$/.test(seg)) cur = cur[Number(seg)];\n      else return null;\n    }\n    return cur;\n  }\n\n  function collectTypedArrays(box) {\n    if (!box || typeof box !== \"object\" || Array.isArray(box)) return [];\n    var comb = [];\n    var usedKeys = new Set();\n    var addArr = function (k, ft) {\n      var arr = box[k];\n      if (!Array.isArray(arr) || !arr.length) return;\n      usedKeys.add(k);\n      arr.forEach(function (x) {\n        if (x && typeof x === \"object\") comb.push(ft ? Object.assign({}, x, { _ft: ft }) : x);\n        else if (typeof x === \"string\" && x.trim()) comb.push({ id: x.trim(), title: x.trim(), _ft: ft || \"\" });\n      });\n    };\n    [\"folders\", \"subfolders\", \"sub_folders\", \"children\", \"childs\", \"subjects\", \"chapters\", \"topics\", \"units\", \"modules\", \"sections\"].forEach(function (k) { addArr(k, \"folder\"); });\n    [\"videos\", \"lessons\", \"classes\", \"lectures\", \"recordings\", \"live_classes\", \"video_list\"].forEach(function (k) { addArr(k, \"video\"); });\n    [\"pdfs\", \"notes\", \"docs\", \"documents\", \"ebooks\", \"sheets\", \"study_materials\", \"materials\", \"files\", \"pdf_list\", \"attachments\"].forEach(function (k) { addArr(k, \"pdf\"); });\n    [\"content\", \"contents\", \"items\", \"list\", \"records\", \"rows\", \"media\", \"data\", \"all_content\", \"free_content\", \"paid_content\"].forEach(function (k) { if (!usedKeys.has(k)) addArr(k, \"\"); });\n    return comb;\n  }\n\n  // Always finds real data first \u2014 NEVER returns empty [] if videos/PDFs/content exist anywhere else in JSON!\n  function extractArr(obj, root, d) {\n    if (!obj || d > 8) return null;\n    var sawEmptyArr = false;\n    if (root && d === 0) {\n      var h = getByPath(obj, root);\n      if (Array.isArray(h)) {\n        if (h.length) return h;\n        sawEmptyArr = true;\n      } else if (h && typeof h === \"object\") {\n        var c0 = collectTypedArrays(h);\n        if (c0.length) return c0;\n        var sub0 = extractArr(h, \"\", 1);\n        if (sub0 && sub0.length) return sub0;\n        if (Array.isArray(sub0)) sawEmptyArr = true;\n      }\n    }\n    if (Array.isArray(obj)) return obj;\n    if (typeof obj !== \"object\") return null;\n\n    var topTyped = collectTypedArrays(obj);\n    if (topTyped.length) return topTyped;\n\n    var keys = [\"data\", \"courses\", \"batches\", \"content\", \"contents\", \"videos\", \"lessons\", \"classes\", \"pdfs\", \"notes\", \"materials\", \"files\", \"items\", \"list\", \"folders\", \"subfolders\", \"sub_folders\", \"children\", \"chapters\", \"subjects\", \"topics\", \"result\", \"results\", \"records\", \"rows\", \"nodes\", \"payload\"];\n    for (var i = 0; i < keys.length; i++) {\n      var k = keys[i];\n      if (Array.isArray(obj[k])) {\n        if (obj[k].length) return obj[k];\n        sawEmptyArr = true;\n      }\n    }\n    for (var j = 0; j < keys.length; j++) {\n      var k2 = keys[j];\n      if (obj[k2] && typeof obj[k2] === \"object\" && !Array.isArray(obj[k2])) {\n        var comb = collectTypedArrays(obj[k2]);\n        if (comb.length) return comb;\n        var sub = extractArr(obj[k2], \"\", d + 1);\n        if (sub && sub.length) return sub;\n        if (Array.isArray(sub)) sawEmptyArr = true;\n      }\n    }\n    // Deep scan ANY unknown key for non-empty arrays or nested objects BEFORE ever returning []!\n    var entries = Object.entries(obj);\n    for (var v = 0; v < entries.length; v++) {\n      var val = entries[v][1];\n      if (Array.isArray(val) && val.length) return val;\n    }\n    for (var v2 = 0; v2 < entries.length; v2++) {\n      var val2 = entries[v2][1];\n      if (val2 && typeof val2 === \"object\" && !Array.isArray(val2)) {\n        var deepAny = extractArr(val2, \"\", d + 1);\n        if (deepAny && deepAny.length) return deepAny;\n        if (Array.isArray(deepAny)) sawEmptyArr = true;\n      }\n    }\n    var vals = Object.values(obj);\n    if (vals.length >= 2 && vals.every(function (x) { return x && typeof x === \"object\" && !Array.isArray(x) && (x.title || x.name || x.course_name || x.id); })) {\n      return Object.entries(obj).map(function (kv) { return Object.assign({ id: kv[1].id || kv[0] }, kv[1]); });\n    }\n    return sawEmptyArr ? [] : null;\n  }\n\n  function pick(row, list) {\n    if (!row || typeof row !== \"object\") return \"\";\n    for (var i = 0; i < list.length; i++) {\n      var k = list[i];\n      if (row[k] !== undefined && row[k] !== null && String(row[k]).trim() !== \"\") return row[k];\n    }\n    var lm = {};\n    Object.keys(row).forEach(function (rk) { lm[rk.toLowerCase()] = row[rk]; });\n    for (var j = 0; j < list.length; j++) {\n      var v = lm[list[j].toLowerCase()];\n      if (v !== undefined && v !== null && String(v).trim() !== \"\") return v;\n    }\n    return \"\";\n  }\n\n  function normItem(row, i, ep, screenRole) {\n    var raw = (row && typeof row === \"object\") ? row : { title: String(row) };\n    var ft0 = raw._ft || \"\";\n    var isMF = ft0 === \"video\" || ft0 === \"pdf\";\n    var nonEmp = function (o) { var r = {}; if (o && typeof o === \"object\") Object.keys(o).forEach(function (k) { if (o[k] !== undefined && o[k] !== null && String(o[k]).trim() !== \"\") r[k] = String(o[k]).trim(); }); return r; };\n    var fm = CFG.fieldMapping || {};\n    var flat = Object.assign({}, nonEmp(fm.course), isMF ? nonEmp(fm.folder) : nonEmp(fm.lesson), isMF ? nonEmp(fm.lesson) : nonEmp(fm.folder), nonEmp(ep && ep.responseMap && ep.responseMap.fields));\n    var m = function (k) { return flat[k] ? getByPath(raw, flat[k]) : \"\"; };\n\n    var rawExId = m(\"id\") || pick(raw, [\"id\", \"_id\", \"course_id\", \"courseId\", \"folder_id\", \"folderId\", \"chapter_id\", \"subject_id\", \"subjectid\", \"topic_id\", \"lesson_id\", \"video_id\", \"class_id\", \"pdf_id\", \"slug\"]);\n    var title = stripHtml(m(\"title\") || pick(raw, [\"course_name\", \"courseName\", \"title\", \"Title\", \"name\", \"folder_name\", \"subject_name\", \"chapter_name\", \"topic_name\", \"video_title\"]) || (\"Item #\" + (i + 1)));\n    var subtitle = stripHtml(m(\"subtitle\") || pick(raw, [\"subtitle\", \"short_desc\", \"tagline\", \"exam\", \"category_name\"]) || \"\");\n    var description = stripHtml(m(\"description\") || pick(raw, [\"description\", \"desc\", \"course_description\", \"about\", \"details\"]) || \"\");\n    var thumbnail = resolveAsset(m(\"thumbnail\") || pick(raw, [\"course_thumbnail\", \"thumbnail\", \"thumb\", \"image\", \"image_url\", \"img\", \"banner\", \"poster\", \"cover\", \"icon\", \"logo\"]));\n    var price = m(\"price\") !== \"\" && m(\"price\") !== null ? m(\"price\") : pick(raw, [\"price\", \"offer_price\", \"selling_price\", \"final_price\", \"cost\", \"amount\", \"fee\"]);\n    var mrp = m(\"mrp\") !== \"\" && m(\"mrp\") !== null ? m(\"mrp\") : pick(raw, [\"mrp\", \"actual_price\", \"original_price\", \"strike_price\"]);\n    var discount = String(pick(raw, [\"discount\", \"discount_percent\", \"off\"]) || \"\");\n    if (!discount && price !== \"\" && mrp !== \"\" && Number(mrp) > Number(price) && Number(mrp) > 0) {\n      discount = Math.round(((Number(mrp) - Number(price)) / Number(mrp)) * 100) + \"% OFF\";\n    }\n    var isFree = raw.is_free === true || raw.is_free === 1 || String(raw.is_free).toLowerCase() === \"true\" || (price !== \"\" && Number(price) === 0);\n    var category = String(m(\"category\") || pick(raw, [\"category\", \"category_name\", \"exam_category\", \"exam\", \"tag\", \"badge\"]) || \"\");\n    var teacher = String(m(\"teacher\") || pick(raw, [\"teacher\", \"teacher_name\", \"instructor\", \"faculty\", \"author\"]) || \"\");\n    var validity = String(m(\"validity\") || pick(raw, [\"validity\", \"validity_days\", \"expiry\"]) || \"\");\n    var duration = String(m(\"duration\") || pick(raw, [\"duration\", \"video_duration\", \"length\", \"time\"]) || \"\");\n    var date = String(m(\"date\") || pick(raw, [\"date\", \"date_and_time\", \"created_at\", \"start_date\"]) || \"\");\n    var count = pick(raw, [\"count\", \"total\", \"total_items\", \"items_count\", \"video_count\", \"total_videos\", \"lessons_count\", \"child_count\", \"sub_count\"]);\n    var videoCount = String(pick(raw, [\"total_videos\", \"video_count\", \"videos\", \"classes_count\"]) || \"\");\n    var videoUrl = resolveAsset(m(\"videoUrl\") || m(\"video_url\") || pick(raw, [\"video_url\", \"videoUrl\", \"play_url\", \"stream_url\", \"m3u8_url\", \"m3u8\", \"hls_url\", \"download_link\", \"video_link\", \"file_url\", \"url\", \"link\"]));\n    var pdfUrl = resolveAsset(m(\"pdfUrl\") || m(\"pdf_url\") || pick(raw, [\"pdf_url\", \"pdfUrl\", \"pdf_link\", \"notes_url\", \"pdf_file\", \"pdf\", \"doc_url\"]));\n    if (videoUrl && /\\.pdf(\\?|$)/i.test(videoUrl)) { if (!pdfUrl) pdfUrl = videoUrl; videoUrl = \"\"; }\n\n    var embeddedRaw = [];\n    if (!isMF) {\n      embeddedRaw = collectTypedArrays(raw);\n      if (!embeddedRaw.length && Array.isArray(raw.items) && raw.items.length) embeddedRaw = raw.items;\n      if (!embeddedRaw.length && Array.isArray(raw.data) && raw.data.length) embeddedRaw = raw.data;\n    }\n\n    var ft = ft0;\n    var tr = String(ft || pick(raw, [\"type\", \"item_type\", \"content_type\", \"material_type\", \"kind\"]) || \"\").toLowerCase();\n    var explicitMedia = isMF || Boolean(videoUrl) || Boolean(pdfUrl) || Boolean(raw.youtube_id || raw.yt_id || raw.embed_url || raw.video || raw.pdf || raw.download_link || raw.file_link || raw.stream_url || raw.play_url || raw.m3u8) || [\"video\", \"class\", \"live\", \"lecture\", \"recorded\", \"pdf\", \"notes\", \"document\", \"ebook\", \"test\", \"quiz\"].indexOf(tr) >= 0;\n    var hasFolderFlag = !isMF && (raw.is_folder === true || raw.is_folder === 1 || String(raw.is_folder).toLowerCase() === \"true\" || raw.is_dir === true || raw.has_children === true || raw.hasSubfolders === true || embeddedRaw.length > 0);\n    var roleIsFolderList = !isMF && (screenRole === \"subjects_list\" || screenRole === \"topics_list\") && !explicitMedia && !raw.video_id && !raw.lesson_id && !raw.class_id && !raw.pdf_id;\n    var isFolder = !isMF && (ft === \"folder\" || hasFolderFlag || FOLDER_TYPES.indexOf(tr) >= 0 || roleIsFolderList || (Boolean(raw.folder_id || raw.folderId || raw.subjectid || raw.topic_id || raw.chapter_id) && !explicitMedia));\n    var isPdf = !isFolder && (ft === \"pdf\" || Boolean(pdfUrl) || [\"pdf\", \"notes\", \"document\", \"ebook\"].indexOf(tr) >= 0 || Boolean(raw.pdf_id || raw.pdfId));\n    var isVideo = !isFolder && (ft === \"video\" || Boolean(videoUrl) || [\"video\", \"class\", \"live\", \"lecture\", \"recorded\"].indexOf(tr) >= 0 || Boolean(raw.lesson_id || raw.video_id || raw.class_id));\n    var id = String(rawExId || (isFolder ? (raw.name || raw.folder_name || title) : \"\") || (i + 1));\n\n    var allFields = {};\n    Object.entries(raw).forEach(function (kv) {\n      if (kv[0].startsWith(\"_\") || kv[1] === null || kv[1] === undefined || typeof kv[1] === \"object\") return;\n      var sv = stripHtml(kv[1]);\n      if (sv && sv.length <= 450) allFields[kv[0]] = sv;\n    });\n    return {\n      id: id, title: title, subtitle: subtitle, description: description, thumbnail: thumbnail,\n      price: price, mrp: mrp, discount: discount, isFree: isFree, category: category,\n      teacher: teacher, validity: validity, duration: duration, date: date, count: count || (embeddedRaw.length || \"\"),\n      videoCount: videoCount, videoUrl: videoUrl, pdfUrl: pdfUrl,\n      isFolder: isFolder, isVideo: isVideo, isPdf: isPdf, embeddedRaw: embeddedRaw, allFields: allFields\n    };\n  }\n\n  function extractRawStream(txt) {\n    var s = String(txt || \"\").replace(/\\\\\\//g, \"/\");\n    var vm = s.match(/https?:\\/\\/[^\\s\"'<>\\\\]+?\\.(?:m3u8|mp4|mpd)(?:[^\\s\"'<>\\\\]*)?/i) || s.match(/(?:file|source|src|stream_url|video_url|play_url)\\s*[:=]\\s*[\"'](https?:\\/\\/[^\"']+)[\"']/i);\n    var pm = s.match(/https?:\\/\\/[^\\s\"'<>\\\\]+?\\.pdf(?:[^\\s\"'<>\\\\]*)?/i);\n    return { videoUrl: vm ? resolveAsset(vm[1] || vm[0]) : \"\", pdfUrl: pm ? resolveAsset(pm[0]) : \"\" };\n  }\n\n  function isBenignEmptyMsg(parsed) {\n    if (!parsed || typeof parsed !== \"object\") return false;\n    var msg = String(parsed.msg || parsed.message || parsed.error || \"\").toLowerCase();\n    return /no data|no record|no content|no item|no folder|no video|empty|not found|coming soon|nothing/.test(msg) && !parsed.needsAccessKey;\n  }\n\n  function getEp(id) { return (CFG.endpoints || []).find(function (e) { return e.id === id; }) || null; }\n  function getHomeEp() {\n    var eps = CFG.endpoints || [];\n    return eps.find(function (e) { return e.role === \"courses_list\"; }) || eps[0] || null;\n  }\n\n  async function doRawFetch(ep) {\n    var targetUrl = buildUrl(ep);\n    var headers = {};\n    [].concat(CFG.headers || [], Array.isArray(ep.headers) ? ep.headers : []).forEach(function (h) {\n      if (h && h.enabled !== false && h.key) headers[replaceVars(h.key, false).trim()] = replaceVars(h.value || \"\", false).trim();\n    });\n    var cks = (CFG.cookies || []).filter(function (c) { return c && c.enabled !== false && c.name; }).map(function (c) {\n      return replaceVars(c.name, false).trim() + \"=\" + replaceVars(c.value || \"\", false).trim();\n    });\n    if (cks.length && !headers.Cookie && !headers.cookie) headers.Cookie = cks.join(\"; \");\n\n    var body = null;\n    var method = String(ep.method || \"GET\").toUpperCase();\n    if (method !== \"GET\" && ep.body !== null && ep.body !== undefined && ep.body !== \"\") {\n      var rb = typeof ep.body === \"string\" ? replaceVars(ep.body, false) : replaceVars(JSON.stringify(ep.body), false);\n      try { body = JSON.parse(rb); } catch (e) { body = rb; }\n    }\n\n    var proxyBase = String((CFG.server && CFG.server.proxyWorkerUrl) || \"\").trim().replace(/\\/+$/, \"\");\n    var attempt = async function () {\n      var rawText = \"\", ok = false, status = 0;\n      try {\n        if (proxyBase) {\n          var execUrl = proxyBase.replace(/\\/proxy$/i, \"\") + \"/studio-exec\";\n          var gotEdge = false;\n          try {\n            var r = await fetch(execUrl, {\n              method: \"POST\",\n              headers: { \"Content-Type\": \"application/json\" },\n              body: JSON.stringify({ method: method, url: targetUrl, headers: headers, body: body, timeoutMs: (CFG.server && CFG.server.timeoutMs) || 15000 })\n            });\n            var j = await r.json().catch(function () { return null; });\n            if (r.ok && j && typeof j.status_code === \"number\") {\n              ok = Boolean(j.ok); status = j.status_code; rawText = String(j.raw_body || \"\"); gotEdge = true;\n            }\n          } catch (e) {}\n          if (!gotEdge) {\n            var sep = proxyBase.includes(\"?\") ? \"&\" : \"?\";\n            var r2 = await fetch(proxyBase + sep + \"url=\" + encodeURIComponent(targetUrl), { method: method, cache: \"no-store\" });\n            ok = r2.ok; status = r2.status; rawText = await r2.text();\n          }\n        } else {\n          var opts = { method: method, cache: \"no-store\" };\n          if (body && method !== \"GET\") opts.body = typeof body === \"string\" ? body : JSON.stringify(body);\n          var r3 = await fetch(targetUrl, opts);\n          ok = r3.ok; status = r3.status; rawText = await r3.text();\n        }\n      } catch (e) { ok = false; status = 0; }\n      return { ok: ok, status: status, rawText: rawText, url: targetUrl };\n    };\n\n    var res = await attempt();\n    // Auto-retry once on transient 502/503/504/0 so fast subfolder browsing never fails randomly!\n    if (!res.ok && (res.status === 0 || res.status >= 502)) {\n      await sleep(600);\n      res = await attempt();\n    }\n    return res;\n  }\n\n  async function fetchEp(epId, pushHist, fallbackEpId) {\n    var ep = getEp(epId) || getHomeEp();\n    if (!ep) { state.errorMsg = \"Koi batch endpoint configure nahi hai.\"; render(); return false; }\n    state.epId = ep.id;\n    state.role = ep.role || \"custom\";\n    state.loading = true;\n    state.errorMsg = \"\";\n    state.emptySubfolder = false;\n    state.detailItem = null;\n    state.renderLimit = 60;\n    render();\n\n    var res = await doRawFetch(ep);\n\n    var parsed = safeParseJson(res.rawText);\n    var arr = parsed ? extractArr(parsed, ep.rootPath || \"\", 0) : null;\n\n    // SMART AUTO-FALLBACK: If no subfolders/items came (empty [] or 400/404), auto-try fallback/classes API!\n    var needsFallback = (!res.ok && (res.status === 400 || res.status === 404)) || (res.ok && (!arr || !arr.length) && (ep.role === \"subjects_list\" || ep.role === \"topics_list\"));\n    if (needsFallback) {\n      var tryIds = [];\n      if (fallbackEpId && fallbackEpId !== ep.id) tryIds.push(fallbackEpId);\n      var clsEp = (CFG.endpoints || []).find(function (e) { return e.role === \"content_list\" && e.id !== ep.id; });\n      if (clsEp && tryIds.indexOf(clsEp.id) < 0) tryIds.push(clsEp.id);\n      for (var ti = 0; ti < tryIds.length; ti++) {\n        var fbEp = getEp(tryIds[ti]);\n        if (!fbEp) continue;\n        var fbRes = await doRawFetch(fbEp);\n        var fbParsed = safeParseJson(fbRes.rawText);\n        var fbArr = fbParsed ? extractArr(fbParsed, fbEp.rootPath || \"\", 0) : null;\n        if (fbRes.ok && fbArr && fbArr.length) {\n          ep = fbEp; state.epId = ep.id; state.role = ep.role || \"custom\";\n          res = fbRes; parsed = fbParsed; arr = fbArr;\n          break;\n        }\n      }\n    }\n\n    state.loading = false;\n\n    if (!res.ok && (!arr || !arr.length)) {\n      if (isBenignEmptyMsg(parsed)) {\n        state.items = []; state.singleItem = null; state.emptySubfolder = true;\n        render(); return true;\n      }\n      state.errorMsg = \"Is folder ko load karne mein temporary network issue aa raha hai. Retry ya Back dabao.\";\n      render(); return false;\n    }\n\n    if (parsed && typeof parsed === \"object\" && !Array.isArray(parsed) && parsed.needsAccessKey && (!arr || !arr.length)) {\n      state.errorMsg = \"Is batch ke liye active session verification chahiye.\";\n      render(); return false;\n    }\n\n    state.items = Array.isArray(arr) ? arr.slice(0, 2000).map(function (row, idx) { return normItem(row, idx, ep, ep.role); }) : [];\n    state.singleItem = (!state.items.length && parsed && typeof parsed === \"object\" && !Array.isArray(parsed))\n      ? normItem(parsed.data && typeof parsed.data === \"object\" ? parsed.data : parsed, 0, ep, ep.role) : null;\n    state.emptySubfolder = !state.items.length && (!state.singleItem || isBenignEmptyMsg(parsed));\n\n    var streams = extractRawStream(res.rawText);\n    if (streams.videoUrl) state.vars.video_url = streams.videoUrl;\n    if (streams.pdfUrl) state.vars.pdf_url = streams.pdfUrl;\n\n    var looksC = ep.role === \"courses_list\" || state.items.some(function (x) { return x.thumbnail && (x.price !== \"\" || x.validity || x.videoCount); });\n    if (looksC) state.stats.courses = state.items.length;\n    else {\n      var fCnt = state.items.filter(function (x) { return x.isFolder; }).length;\n      var vCnt = state.items.filter(function (x) { return !x.isFolder && (x.isVideo || x.videoUrl); }).length;\n      var pCnt = state.items.filter(function (x) { return !x.isFolder && (x.isPdf || x.pdfUrl); }).length;\n      if (ep.role === \"subjects_list\" && state.folderTrail.length === 0) state.stats.subjects = fCnt || state.items.length;\n      else if (fCnt) state.stats.topics = fCnt;\n      if (vCnt) state.stats.classes = vCnt;\n      if (pCnt) state.stats.pdfs = pCnt;\n    }\n\n    if (pushHist) { try { history.pushState({ depth: state.crumbs.length }, \"\"); } catch (e) {} }\n    render();\n    return true;\n  }\n\n  function playVideo(title, rawUrl, pdfUrl) {\n    var hlsP = (CFG.mediaAndPlayer && CFG.mediaAndPlayer.hlsProxyUrl) || (CFG.server && CFG.server.hlsProxyUrl) || \"\";\n    var finalUrl = (hlsP && !rawUrl.startsWith(hlsP)) ? (/[?&]url=$/i.test(hlsP) ? (hlsP + encodeURIComponent(rawUrl)) : (hlsP + (hlsP.includes(\"?\") ? \"&\" : \"?\") + \"url=\" + encodeURIComponent(rawUrl))) : rawUrl;\n    state.pdf = null;\n    state.player = { title: title || \"Class Video\", url: finalUrl, rawUrl: rawUrl, pdfUrl: pdfUrl || \"\" };\n    render();\n    setTimeout(function () {\n      var v = document.getElementById(\"lpVideo\");\n      if (!v) return;\n      if (hlsObj) { try { hlsObj.destroy(); } catch (e) {} hlsObj = null; }\n      var isHls = /\\.m3u8|playlist|master/i.test(finalUrl);\n      if (!isHls || v.canPlayType(\"application/vnd.apple.mpegurl\")) { v.src = finalUrl; v.play().catch(function () {}); return; }\n      var bootHls = function () {\n        if (window.Hls && window.Hls.isSupported()) {\n          hlsObj = new window.Hls();\n          hlsObj.loadSource(finalUrl);\n          hlsObj.attachMedia(v);\n          hlsObj.on(window.Hls.Events.MANIFEST_PARSED, function () { v.play().catch(function () {}); });\n        } else { v.src = finalUrl; v.play().catch(function () {}); }\n      };\n      if (window.Hls) return bootHls();\n      var sc = document.createElement(\"script\");\n      sc.src = \"https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js\";\n      sc.onload = bootHls;\n      document.head.appendChild(sc);\n    }, 50);\n  }\n\n  function openPdf(title, url, useGview) {\n    if (hlsObj) { try { hlsObj.destroy(); } catch (e) {} hlsObj = null; }\n    state.player = null;\n    state.pdf = { title: title || \"PDF Notes\", url: url, useGview: Boolean(useGview) };\n    render();\n  }\n\n  async function openItemIdx(idx) {\n    if (state.navBusy) return;\n    var it = state.items[idx];\n    if (!it) return;\n    var curEp = getEp(state.epId);\n    var curRole = (curEp && curEp.role) || state.role;\n\n    if (it.videoUrl && !it.isFolder && curRole !== \"courses_list\") return playVideo(it.title, it.videoUrl, it.pdfUrl);\n    if (it.pdfUrl && !it.isFolder && !it.isVideo && curRole !== \"courses_list\") return openPdf(it.title, it.pdfUrl, false);\n\n    var snap = {\n      label: it.title,\n      epId: state.epId,\n      items: state.items,\n      singleItem: state.singleItem,\n      role: state.role,\n      vars: Object.assign({}, state.vars),\n      folderTrail: state.folderTrail.slice()\n    };\n\n    // 1. ZERO-ERROR INSTANT EMBEDDED SUBFOLDER TREE (No API call needed!)\n    if (Array.isArray(it.embeddedRaw) && it.embeddedRaw.length) {\n      state.crumbs.push(snap);\n      state.folderTrail.push({ id: it.id, name: it.title });\n      syncFolderTrailVars();\n      state.items = it.embeddedRaw.slice(0, 2000).map(function (row, i) { return normItem(row, i, curEp, \"topics_list\"); });\n      state.singleItem = null;\n      state.emptySubfolder = !state.items.length;\n      state.search = \"\"; state.filter = \"all\"; state.renderLimit = 60; state.player = null; state.pdf = null;\n      try { history.pushState({ depth: state.crumbs.length }, \"\"); } catch (e) {}\n      render();\n      return;\n    }\n\n    state.navBusy = true;\n    try {\n      var pv = curEp && curEp.passVar && curEp.passVar !== \"__auto__\" ? curEp.passVar : \"\";\n      var isC = curRole === \"courses_list\" || pv === \"course_id\";\n      var isV = !isC && it.isVideo && !it.isFolder;\n      var isP = !isC && it.isPdf && !it.isFolder && !it.isVideo;\n      if (isC) {\n        state.folderTrail = [];\n        state.vars.course_id = String(it.id); state.vars.subject_id = \"\"; state.vars.topic_id = \"\"; state.vars.folder_id = \"\"; state.vars.chapter_id = \"\"; state.vars.video_id = \"\"; state.vars.class_id = \"\"; state.vars.pdf_id = \"\";\n      } else if (isV) {\n        state.vars.video_id = String(it.id); state.vars.lesson_id = String(it.id); state.vars.class_id = String(it.id);\n      } else if (isP) {\n        state.vars.pdf_id = String(it.id); state.vars.class_id = String(state.vars.class_id || state.vars.video_id || it.id);\n      } else if (pv) {\n        state.vars[pv] = String(it.id);\n        if (pv === \"subject_id\" || pv === \"topic_id\" || pv === \"folder_id\") { state.vars.folder_id = String(it.id); state.folderTrail.push({ id: it.id, name: it.title }); }\n      } else {\n        state.folderTrail.push({ id: it.id, name: it.title });\n        state.vars.folder_id = String(it.id);\n        if (curRole === \"subjects_list\" && state.folderTrail.length === 1) { state.vars.subject_id = String(it.id); state.vars.topic_id = \"\"; }\n        else { state.vars.topic_id = String(it.id); state.vars.chapter_id = String(it.id); }\n      }\n      syncFolderTrailVars();\n\n      var eps = CFG.endpoints || [];\n      var subj = eps.find(function (e) { return e.role === \"subjects_list\"; });\n      var top = eps.find(function (e) { return e.role === \"topics_list\"; });\n      var cls = eps.find(function (e) { return e.role === \"content_list\"; });\n      var play = eps.find(function (e) { return e.role === \"video_play\"; });\n      var pdfPlay = eps.find(function (e) { return e.role === \"pdf_play\" || /type=pdf|pdf_id=/i.test(e.path || \"\"); });\n      var curHasFolderVar = curEp && /\\{\\{?\\s*(?:folder_id|folderId|parent_id|folder_names|folder_path|chapter_id|topic_id)\\s*\\}?\\}/i.test(curEp.path || \"\");\n\n      var nxt = null, fallbackId = \"\";\n      var un = curEp ? (curEp.nextEndpointId || \"__auto__\") : \"__auto__\";\n      if (isV) nxt = play || null;\n      else if (isP) nxt = pdfPlay || play || null;\n      else if (it.isFolder && !isC && curHasFolderVar) nxt = curEp;\n      else if (un === \"__same__\" && curEp) nxt = curEp;\n      else if (un && [\"__auto__\", \"__none__\"].indexOf(un) < 0) nxt = getEp(un);\n\n      if (!nxt && un !== \"__none__\") {\n        if (curRole === \"courses_list\") nxt = subj || top || cls;\n        else if (it.isFolder && curHasFolderVar) { nxt = curEp; }\n        else if (curRole === \"subjects_list\") { nxt = top || curEp || cls; fallbackId = curEp ? curEp.id : \"\"; }\n        else if (curRole === \"topics_list\") { nxt = cls || curEp; fallbackId = curEp ? curEp.id : \"\"; }\n        else if (curRole === \"content_list\") { nxt = curEp; }\n        else nxt = eps.find(function (e) { return (ROLE_RANK[e.role] || 0) > (ROLE_RANK[curRole] || 0); }) || curEp;\n      }\n      if (!nxt) { toast(\"Selected: \" + it.title); return; }\n\n      state.crumbs.push(snap);\n      if (state.crumbs.length > 50) state.crumbs.shift();\n      state.search = \"\"; state.filter = \"all\"; state.player = null; state.pdf = null;\n\n      await fetchEp(nxt.id, true, fallbackId);\n\n      if (nxt.role === \"video_play\") {\n        var vid = (state.singleItem && state.singleItem.videoUrl) || state.vars.video_url || \"\";\n        if (vid) playVideo(it.title, vid, (state.singleItem && state.singleItem.pdfUrl) || state.vars.pdf_url || it.pdfUrl);\n      } else if (nxt.role === \"pdf_play\" || isP) {\n        var purl = (state.singleItem && state.singleItem.pdfUrl) || state.vars.pdf_url || \"\";\n        if (purl) openPdf(it.title, purl, false);\n      }\n    } finally {\n      state.navBusy = false;\n    }\n  }\n\n  function stepBack() {\n    if (state.pdf) { state.pdf = null; return render(); }\n    if (state.player) { if (hlsObj) { try { hlsObj.destroy(); } catch (e) {} hlsObj = null; } state.player = null; return render(); }\n    if (state.detailItem) { state.detailItem = null; return render(); }\n    if (!state.crumbs.length) return;\n    var prev = state.crumbs.pop();\n    state.epId = prev.epId; state.items = prev.items; state.singleItem = prev.singleItem; state.role = prev.role;\n    state.vars = prev.vars; state.folderTrail = prev.folderTrail || [];\n    state.search = \"\"; state.filter = \"all\"; state.renderLimit = 60; state.errorMsg = \"\"; state.emptySubfolder = false;\n    render();\n  }\n\n  function jumpCrumb(idx) {\n    if (!state.crumbs.length) return;\n    var target = idx === 0 ? state.crumbs[0] : state.crumbs[idx];\n    state.crumbs = idx === 0 ? [] : state.crumbs.slice(0, idx);\n    if (target) {\n      state.epId = target.epId; state.items = target.items; state.singleItem = target.singleItem;\n      state.role = target.role; state.vars = target.vars; state.folderTrail = target.folderTrail || [];\n    }\n    state.detailItem = null; state.player = null; state.pdf = null; state.errorMsg = \"\"; state.emptySubfolder = false; state.renderLimit = 60;\n    render();\n  }\n\n  function render() {\n    var root = document.getElementById(\"appStage\");\n    if (!root) return;\n    if (CFG.appAndSecurity && CFG.appAndSecurity.maintenanceMode) {\n      root.innerHTML = '<div class=\"card center-box\"><div style=\"font-size:40px\">\ud83d\udee0\ufe0f</div><h3>Maintenance Mode</h3><p>' + esc(CFG.appAndSecurity.maintenanceMessage || \"Portal thodi der mein wapas live hoga.\") + '</p></div>';\n      return;\n    }\n\n    var items = state.items || [];\n    var looksCourses = state.role === \"courses_list\" || (items.length > 0 && items.some(function (x) { return x.thumbnail && (x.price !== \"\" || x.validity || x.videoCount); }));\n\n    if (state.detailItem) {\n      var c = state.detailItem;\n      var idx = items.indexOf(c);\n      var pairs = Object.entries(c.allFields || {});\n      root.innerHTML = '<div style=\"display:flex;justify-content:space-between;gap:8px;margin-bottom:12px;\">'\n        + '<button class=\"btn btn-amber\" onclick=\"LP.stepBack()\">\u2190 Back to Batches</button>'\n        + '<button class=\"btn btn-green\" onclick=\"LP.openIdx(' + idx + ')\">\ud83d\udcda Open Batch \u2192</button></div>'\n        + '<div class=\"card course-card\"><div class=\"thumb-box\" onclick=\"LP.openIdx(' + idx + ')\">'\n        + (c.thumbnail ? '<img src=\"' + esc(c.thumbnail) + '\" onerror=\"this.style.display=\\'none\\'\">' : '<span style=\"font-size:46px\">\ud83c\udf93</span>')\n        + '<div class=\"badge-tl\">' + (c.category ? '<span class=\"tag tag-cat\">' + esc(c.category) + '</span>' : '') + (c.discount ? '<span class=\"tag tag-off\">' + esc(c.discount) + '</span>' : '') + '</div>'\n        + '<div class=\"badge-tr\">' + (c.isFree ? '<span class=\"tag tag-free\">\ud83c\udd93 FREE</span>' : (c.price !== \"\" ? '<span class=\"tag tag-price\">\u20b9' + esc(c.price) + '</span>' : '')) + '</div></div>'\n        + '<div class=\"c-body\"><div style=\"font-size:18px;font-weight:900;\">' + esc(c.title) + '</div>'\n        + (c.description || c.subtitle ? '<div style=\"font-size:13px;line-height:1.5;color:var(--muted);\">' + esc(c.description || c.subtitle) + '</div>' : '')\n        + '<button class=\"btn btn-green\" style=\"width:100%;padding:12px;font-size:14px;\" onclick=\"LP.openIdx(' + idx + ')\">\ud83d\ude80 Start Learning \u2192</button>'\n        + '<div style=\"display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px;padding-top:8px;\">'\n        + pairs.slice(0, 16).map(function (kv) {\n            return '<div class=\"stat-box\" style=\"text-align:left;padding:8px 10px;\"><div class=\"stat-lbl\">' + esc(kv[0]) + '</div><div style=\"font-size:12px;font-weight:700;word-break:break-word;margin-top:2px;\">' + esc(kv[1]) + '</div></div>';\n          }).join(\"\") + '</div></div></div>';\n      return;\n    }\n\n    var s = state.stats;\n    var fCnt = !looksCourses ? items.filter(function (x) { return x.isFolder; }).length : 0;\n    var vCnt = !looksCourses ? items.filter(function (x) { return !x.isFolder && (x.isVideo || x.videoUrl); }).length : 0;\n    var pCnt = !looksCourses ? items.filter(function (x) { return !x.isFolder && (x.isPdf || x.pdfUrl); }).length : 0;\n\n    var html = '<div class=\"stats-grid\">'\n      + '<div class=\"stat-box\"><div class=\"stat-lbl\">\ud83c\udf93 BATCHES</div><div class=\"stat-val\">' + (s.courses || (looksCourses ? items.length : 0)) + '</div></div>'\n      + '<div class=\"stat-box\"><div class=\"stat-lbl\">\ud83d\udcda SUBJECTS</div><div class=\"stat-val\">' + (s.subjects || 0) + '</div></div>'\n      + '<div class=\"stat-box\"><div class=\"stat-lbl\">\ud83d\uddc2\ufe0f TOPICS</div><div class=\"stat-val\">' + (s.topics || 0) + '</div></div>'\n      + '<div class=\"stat-box\"><div class=\"stat-lbl\">\ud83c\udfac CLASSES</div><div class=\"stat-val\">' + (vCnt || s.classes || 0) + '</div></div>'\n      + '<div class=\"stat-box\"><div class=\"stat-lbl\">\ud83d\udcc4 PDFs</div><div class=\"stat-val\">' + (pCnt || s.pdfs || 0) + '</div></div></div>';\n\n    if (state.crumbs.length) {\n      html += '<div class=\"crumbs\"><span class=\"crumb-link\" onclick=\"LP.jumpCrumb(0)\">\ud83c\udfe0 Batches</span>'\n        + state.crumbs.map(function (bc, bi) { return '<span>\u203a</span><span class=\"crumb-link\" onclick=\"LP.jumpCrumb(' + (bi + 1) + ')\">' + esc(bc.label) + '</span>'; }).join(\"\") + '</div>';\n    }\n\n    if (state.player) {\n      var p = state.player;\n      html += '<div class=\"card player-wrap\"><div class=\"vid-stage\"><video id=\"lpVideo\" controls playsinline></video>'\n        + '<div class=\"vid-overlay-top\"><span style=\"font-size:11px;font-weight:900;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;\">\u25b6\ufe0f ' + esc(p.title) + '</span>'\n        + '<div style=\"display:flex;gap:4px;flex-shrink:0;\">'\n        + '<button class=\"vid-ov-btn\" onclick=\"LP.seek(-10)\">-10s</button>'\n        + '<button class=\"vid-ov-btn\" onclick=\"LP.seek(10)\">+10s</button>'\n        + '<button class=\"vid-ov-btn\" onclick=\"LP.cycleSpeed()\">1x</button>'\n        + '<button class=\"vid-ov-btn\" onclick=\"LP.closePlayer()\">\u2715</button></div></div></div>'\n        + '<div style=\"display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;padding:8px 12px;align-items:center;\">'\n        + '<div class=\"chips\">' + [0.75, 1, 1.25, 1.5, 2].map(function (sp) { return '<button class=\"chip\" onclick=\"LP.setSpeed(' + sp + ')\">' + sp + 'x</button>'; }).join(\"\") + '</div>'\n        + '<div style=\"display:flex;gap:6px;\">' + (p.pdfUrl ? '<button class=\"btn btn-amber\" onclick=\"LP.openPdfFromPlayer()\">\ud83d\udcc4 Open PDF</button>' : '')\n        + '<a class=\"btn btn-soft\" href=\"' + esc(p.rawUrl) + '\" target=\"_blank\" rel=\"noopener\">\ud83c\udf10 External</a></div></div></div>';\n    }\n\n    if (state.pdf) {\n      var pdf = state.pdf;\n      var frameSrc = pdf.useGview ? (\"https://docs.google.com/gview?embedded=true&url=\" + encodeURIComponent(pdf.url)) : pdf.url;\n      html += '<div class=\"card pdf-wrap\"><div class=\"pdf-bar\"><b style=\"font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;\">\ud83d\udcc4 ' + esc(pdf.title) + '</b>'\n        + '<div style=\"display:flex;gap:6px;flex-shrink:0;\">'\n        + '<button class=\"btn btn-soft\" onclick=\"LP.togglePdfMode()\">' + (pdf.useGview ? \"Direct PDF\" : \"Docs Viewer\") + '</button>'\n        + '<a class=\"btn btn-primary\" href=\"' + esc(pdf.url) + '\" target=\"_blank\" rel=\"noopener\">\u2b07 Download</a>'\n        + '<button class=\"btn btn-rose\" onclick=\"LP.closePdf()\">\u2715</button></div></div>'\n        + '<iframe class=\"pdf-frame\" src=\"' + esc(frameSrc) + '\" allowfullscreen></iframe></div>';\n    }\n\n    if (items.length) {\n      html += '<div class=\"toolbar\"><input class=\"inp\" type=\"text\" value=\"' + esc(state.search) + '\" oninput=\"LP.setSearch(this.value)\" placeholder=\"\ud83d\udd0d Search batches, folders, topics ya classes...\">'\n        + '<div class=\"chips\"><button class=\"chip ' + (state.filter === \"all\" ? \"active\" : \"\") + '\" onclick=\"LP.setFilter(\\'all\\')\">All (' + items.length + ')</button>'\n        + (looksCourses ? '<button class=\"chip ' + (state.filter === \"free\" ? \"active\" : \"\") + '\" onclick=\"LP.setFilter(\\'free\\')\">\ud83c\udd93 Free</button><button class=\"chip ' + (state.filter === \"paid\" ? \"active\" : \"\") + '\" onclick=\"LP.setFilter(\\'paid\\')\">\ud83d\udc8e Paid</button>' : '')\n        + (fCnt ? '<button class=\"chip ' + (state.filter === \"folders\" ? \"active\" : \"\") + '\" onclick=\"LP.setFilter(\\'folders\\')\">\ud83d\udcc2 Folders (' + fCnt + ')</button>' : '')\n        + (vCnt ? '<button class=\"chip ' + (state.filter === \"videos\" ? \"active\" : \"\") + '\" onclick=\"LP.setFilter(\\'videos\\')\">\ud83c\udfac Classes (' + vCnt + ')</button>' : '')\n        + (pCnt ? '<button class=\"chip ' + (state.filter === \"pdfs\" ? \"active\" : \"\") + '\" onclick=\"LP.setFilter(\\'pdfs\\')\">\ud83d\udcc4 PDFs (' + pCnt + ')</button>' : '')\n        + '</div></div>';\n    }\n\n    if (state.loading) {\n      root.innerHTML = html + '<div class=\"card center-box\"><div style=\"font-size:32px\">\u23f3</div><div style=\"font-weight:900;margin-top:6px;\">Loading Folder...</div></div>';\n      return;\n    }\n    if (state.errorMsg) {\n      root.innerHTML = html + '<div class=\"card center-box\"><div style=\"font-size:34px\">\ud83d\udce1</div><div style=\"font-weight:900;margin:8px 0;\">' + esc(state.errorMsg) + '</div><div style=\"display:flex;gap:8px;justify-content:center;\">'\n        + (state.crumbs.length ? '<button class=\"btn btn-amber\" onclick=\"LP.stepBack()\">\u2190 Back</button>' : '')\n        + '<button class=\"btn btn-primary\" onclick=\"LP.reload()\">\ud83d\udd01 Retry</button></div></div>';\n      return;\n    }\n\n    var q = state.search.toLowerCase();\n    var allList = items.filter(function (it) {\n      if (q && (it.title + \" \" + it.subtitle + \" \" + it.teacher + \" \" + it.category).toLowerCase().indexOf(q) < 0) return false;\n      if (state.filter === \"free\") return it.isFree;\n      if (state.filter === \"paid\") return !it.isFree && Number(it.price || 0) > 0;\n      if (state.filter === \"folders\") return it.isFolder;\n      if (state.filter === \"videos\") return it.isVideo || Boolean(it.videoUrl);\n      if (state.filter === \"pdfs\") return it.isPdf || Boolean(it.pdfUrl);\n      return true;\n    });\n\n    if (!allList.length && items.length && state.filter !== \"all\" && !q) {\n      state.filter = \"all\";\n      allList = items.slice();\n    }\n\n    if (!allList.length) {\n      var rec = state.singleItem;\n      var kvs = rec ? Object.entries(rec.allFields || {}).slice(0, 24) : [];\n      var sVid = (rec && rec.videoUrl) || state.vars.video_url || \"\";\n      var sPdf = (rec && rec.pdfUrl) || state.vars.pdf_url || \"\";\n      if (kvs.length || sVid || sPdf) {\n        root.innerHTML = html + '<div class=\"card\" style=\"padding:14px;\">'\n          + '<div style=\"display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;\">'\n          + '<b style=\"font-size:15px;\">' + esc((rec && rec.title) || \"Server Data\") + '</b>'\n          + '<div style=\"display:flex;gap:6px;\">'\n          + (sVid ? '<button class=\"btn btn-green\" onclick=\"LP.playDirect()\">\u25b6\ufe0f Watch Video</button>' : '')\n          + (sPdf ? '<button class=\"btn btn-amber\" onclick=\"LP.pdfDirect()\">\ud83d\udcc4 Open PDF</button>' : '')\n          + '</div></div>'\n          + '<div style=\"display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px;\">'\n          + kvs.map(function (kv) { return '<div class=\"stat-box\" style=\"text-align:left;padding:8px 10px;\"><div class=\"stat-lbl\">' + esc(kv[0]) + '</div><div style=\"font-size:12px;font-weight:700;word-break:break-word;margin-top:2px;\">' + esc(kv[1]) + '</div></div>'; }).join(\"\")\n          + '</div></div>';\n        return;\n      }\n      root.innerHTML = html + '<div class=\"card center-box\"><div style=\"font-size:36px\">\ud83d\udcc2</div><div style=\"font-weight:900;margin-top:6px;\">' + (state.emptySubfolder ? 'Is folder mein abhi koi item nahi hai' : 'Koi item nahi mila') + '</div>'\n        + (state.crumbs.length ? '<button class=\"btn btn-amber\" style=\"margin-top:12px;\" onclick=\"LP.stepBack()\">\u2190 Back to Parent Folder</button>' : '') + '</div>';\n      return;\n    }\n\n    // 60 FPS Chunked Rendering for 100-2000+ Subfolders!\n    var list = allList.slice(0, state.renderLimit);\n\n    if (looksCourses) {\n      html += '<div class=\"courses-grid\">' + list.map(function (it) {\n        var ri = items.indexOf(it);\n        return '<div class=\"card course-card\"><div class=\"thumb-box\" onclick=\"LP.detailIdx(' + ri + ')\">'\n          + (it.thumbnail ? '<img src=\"' + esc(it.thumbnail) + '\" loading=\"lazy\" onerror=\"this.style.display=\\'none\\'\">' : '<span style=\"font-size:42px\">\ud83c\udf93</span>')\n          + '<div class=\"badge-tl\">' + (it.category ? '<span class=\"tag tag-cat\">' + esc(it.category) + '</span>' : '') + (it.discount ? '<span class=\"tag tag-off\">' + esc(it.discount) + '</span>' : '') + '</div>'\n          + '<div class=\"badge-tr\">' + (it.isFree ? '<span class=\"tag tag-free\">\ud83c\udd93 FREE</span>' : (it.price !== \"\" ? '<span class=\"tag tag-price\">\u20b9' + esc(it.price) + '</span>' : '')) + '</div></div>'\n          + '<div class=\"c-body\"><div><div class=\"c-title\" onclick=\"LP.detailIdx(' + ri + ')\">' + esc(it.title) + '</div>'\n          + (it.subtitle || it.description ? '<div class=\"c-sub\">' + esc(it.subtitle || it.description) + '</div>' : '')\n          + '<div class=\"c-meta\" style=\"margin-top:6px;\">'\n          + (it.teacher ? '<span>\ud83d\udc68\u200d\ud83c\udfeb ' + esc(it.teacher) + '</span>' : '')\n          + (it.validity ? '<span>\u23f3 ' + esc(it.validity) + '</span>' : '')\n          + (it.videoCount ? '<span>\ud83c\udfac ' + esc(it.videoCount) + ' Classes</span>' : '') + '</div></div>'\n          + '<div style=\"display:flex;gap:8px;\"><button class=\"btn btn-primary\" style=\"flex:1;\" onclick=\"LP.openIdx(' + ri + ')\">\ud83d\udcda Open Batch \u2192</button>'\n          + '<button class=\"btn btn-soft\" onclick=\"LP.detailIdx(' + ri + ')\">\ud83d\udc41\ufe0f</button></div></div></div>';\n      }).join(\"\") + '</div>';\n    } else {\n      var fl = list.filter(function (x) { return x.isFolder; });\n      var ml = list.filter(function (x) { return !x.isFolder && (x.isVideo || x.isPdf || x.videoUrl || x.pdfUrl); });\n      var ol = list.filter(function (x) { return !x.isFolder && !x.isVideo && !x.isPdf && !x.videoUrl && !x.pdfUrl; });\n\n      if (fl.length) {\n        html += '<div class=\"sec-title\">\ud83d\udcc2 Subfolders (' + fl.length + (allList.length > list.length ? ' of ' + fCnt : '') + ')</div><div class=\"folders-grid\">' + fl.map(function (it) {\n          var ri = items.indexOf(it);\n          return '<div class=\"card folder-card\" onclick=\"LP.openIdx(' + ri + ')\"><div class=\"f-ico\">' + (it.thumbnail ? '<img src=\"' + esc(it.thumbnail) + '\">' : '\ud83d\udcc2') + '</div><div style=\"min-width:0;flex:1;\"><div style=\"font-weight:900;font-size:13.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;\">' + esc(it.title) + '</div><div style=\"font-size:11px;color:var(--muted);font-weight:700;\">' + (it.count ? esc(it.count) + ' Items' : 'Open Subfolder \u2192') + '</div></div></div>';\n        }).join(\"\") + '</div>';\n      }\n      if (ml.length) {\n        html += '<div class=\"sec-title\">\ud83c\udfac Classes & PDF Notes (' + ml.length + ')</div><div class=\"lessons-list\">' + ml.map(function (it, idx) {\n          var ri = items.indexOf(it);\n          return '<div class=\"card lesson-card\"><div class=\"l-thumb\">' + (it.thumbnail ? '<img src=\"' + esc(it.thumbnail) + '\" onerror=\"this.style.display=\\'none\\'\">' : (it.isPdf && !it.isVideo ? '\ud83d\udcc4' : '\ud83c\udfac'))\n            + '<span class=\"l-dur\">' + (it.duration ? esc(it.duration) : ('#' + (idx + 1))) + '</span></div>'\n            + '<div style=\"min-width:0;flex:1;\"><div style=\"font-weight:900;font-size:13.5px;line-height:1.3;\">' + esc(it.title) + '</div>'\n            + '<div style=\"font-size:11px;color:var(--muted);font-weight:700;margin-top:3px;\">' + (it.teacher ? '\ud83d\udc68\u200d\ud83c\udfeb ' + esc(it.teacher) + ' \u2022 ' : '') + (it.date ? esc(it.date) : '') + '</div></div>'\n            + '<div style=\"display:flex;gap:6px;flex-shrink:0;\">'\n            + (it.videoUrl ? '<button class=\"btn btn-green\" onclick=\"LP.playIdx(' + ri + ')\">\u25b6\ufe0f Watch</button>' : (it.isVideo ? '<button class=\"btn btn-green\" onclick=\"LP.openIdx(' + ri + ')\">\u25b6\ufe0f Play</button>' : ''))\n            + (it.pdfUrl ? '<button class=\"btn btn-amber\" onclick=\"LP.pdfIdx(' + ri + ')\">\ud83d\udcc4 PDF</button>' : (it.isPdf ? '<button class=\"btn btn-amber\" onclick=\"LP.openIdx(' + ri + ')\">\ud83d\udcc4 Open PDF</button>' : ''))\n            + '</div></div>';\n        }).join(\"\") + '</div>';\n      }\n      if (ol.length) {\n        html += '<div class=\"folders-grid\" style=\"margin-top:10px;\">' + ol.map(function (it) {\n          var ri = items.indexOf(it);\n          return '<div class=\"card folder-card\" onclick=\"LP.openIdx(' + ri + ')\"><div class=\"f-ico\">\ud83d\udcc2</div><div style=\"min-width:0;flex:1;font-weight:900;font-size:13.5px;\">' + esc(it.title) + '</div></div>';\n        }).join(\"\") + '</div>';\n      }\n    }\n\n    if (allList.length > state.renderLimit) {\n      html += '<div style=\"display:flex;gap:8px;justify-content:center;margin-top:16px;\">'\n        + '<button class=\"btn btn-primary\" onclick=\"LP.loadMore()\">\u2795 Load More (' + (allList.length - state.renderLimit) + ' left)</button>'\n        + '<button class=\"btn btn-soft\" onclick=\"LP.showAll()\">Show All (' + allList.length + ')</button></div>';\n    }\n    root.innerHTML = html;\n  }\n\n  window.LP = {\n    toggleTheme: function () { applyTheme(state.theme === \"dark\" ? \"sky\" : \"dark\"); },\n    setSearch: function (v) { state.search = v; state.renderLimit = 60; render(); },\n    setFilter: function (f) { state.filter = f; state.renderLimit = 60; render(); },\n    loadMore: function () { state.renderLimit += 80; render(); },\n    showAll: function () { state.renderLimit = 5000; render(); },\n    reload: function () { fetchEp(state.epId, false, \"\"); },\n    stepBack: stepBack,\n    jumpCrumb: jumpCrumb,\n    openIdx: openItemIdx,\n    detailIdx: function (i) { state.detailItem = state.items[i] || null; render(); },\n    playIdx: function (i) { var it = state.items[i]; if (it && it.videoUrl) playVideo(it.title, it.videoUrl, it.pdfUrl); },\n    playDirect: function () { var u = (state.singleItem && state.singleItem.videoUrl) || state.vars.video_url || \"\"; if (u) playVideo((state.singleItem && state.singleItem.title) || \"Class Video\", u, (state.singleItem && state.singleItem.pdfUrl) || state.vars.pdf_url || \"\"); },\n    pdfDirect: function () { var u = (state.singleItem && state.singleItem.pdfUrl) || state.vars.pdf_url || \"\"; if (u) openPdf((state.singleItem && state.singleItem.title) || \"PDF Notes\", u, false); },\n    pdfIdx: function (i) { var it = state.items[i]; if (it && it.pdfUrl) openPdf(it.title, it.pdfUrl, false); },\n    openPdfFromPlayer: function () { if (state.player && state.player.pdfUrl) openPdf(state.player.title, state.player.pdfUrl, false); },\n    togglePdfMode: function () { if (state.pdf) { state.pdf.useGview = !state.pdf.useGview; render(); } },\n    closePdf: function () { state.pdf = null; render(); },\n    closePlayer: function () { if (hlsObj) { try { hlsObj.destroy(); } catch (e) {} hlsObj = null; } state.player = null; render(); },\n    setSpeed: function (sp) { var v = document.getElementById(\"lpVideo\"); if (v) { v.playbackRate = sp; toast(\"Speed: \" + sp + \"x\"); } },\n    cycleSpeed: function () { var v = document.getElementById(\"lpVideo\"); if (!v) return; var arr = [1, 1.25, 1.5, 2]; var nxt = arr[(arr.indexOf(v.playbackRate) + 1) % arr.length]; v.playbackRate = nxt; toast(\"Speed: \" + nxt + \"x\"); },\n    seek: function (sec) { var v = document.getElementById(\"lpVideo\"); if (v) v.currentTime = Math.max(0, (v.currentTime || 0) + sec); }\n  };\n\n  window.addEventListener(\"popstate\", function () { stepBack(); });\n\n  async function boot() {\n    startIstClock();\n    if (!CFG) {\n      try { var r = await fetch(\"./config.json?_=\" + Date.now(), { cache: \"no-store\" }); if (r.ok) CFG = await r.json(); } catch (e) {}\n    }\n    if (!CFG) { document.getElementById(\"appStage\").innerHTML = '<div class=\"card center-box\"><b>config.json load nahi hua.</b></div>'; return; }\n    state.vars = Object.assign({}, (CFG.additionalDetails && CFG.additionalDetails.customFields) || {}, CFG.variables || {});\n    var savedTheme = CFG.defaultTheme || \"sky\";\n    try { savedTheme = localStorage.getItem(\"lp_theme\") || savedTheme; } catch (e) {}\n    applyTheme(savedTheme);\n\n    var id = CFG.identity || {};\n    document.title = id.name || \"Coaching Batches Portal\";\n    var nm = document.getElementById(\"brandName\"), sb = document.getElementById(\"brandSub\"), ic = document.getElementById(\"brandIco\");\n    if (nm) nm.textContent = id.name || \"Coaching Portal\";\n    if (sb) sb.textContent = id.tagline || id.category || \"Batches Learning Portal\";\n    if (ic) ic.innerHTML = id.logoUrl ? '<img src=\"' + esc(id.logoUrl) + '\" alt=\"logo\">' : esc(id.icon || \"\ud83c\udfeb\");\n\n    var home = getHomeEp();\n    if (home) fetchEp(home.id, false, \"\");\n    else { state.errorMsg = \"Batches API endpoint configured nahi hai.\"; render(); }\n  }\n\n  document.addEventListener(\"DOMContentLoaded\", boot);\n})();\n";

  function buildLivePortalConfig(s, opts = {}) {
    const includeAuth = opts.includeAuth !== false;
    const defaultTheme = opts.defaultTheme || "sky";
    const clone = JSON.parse(JSON.stringify(s));
    if (!includeAuth) {
      clone.cookies = [];
      clone.headers = (clone.headers || []).filter(h => !["authorization", "cookie", "x-access-key"].includes(String(h.key || "").toLowerCase()));
      if (clone.variables) {
        clone.variables.user_token = "";
        clone.variables.password = "";
        clone.variables.access_key = "";
      }
    }
    return {
      schema: "raj_live_portal_v8",
      exportedAt: nowIst(),
      defaultTheme,
      identity: clone.identity || {},
      server: clone.server || {},
      headers: clone.headers || [],
      cookies: clone.cookies || [],
      variables: clone.variables || {},
      responseContract: clone.responseContract || {},
      fieldMapping: clone.fieldMapping || {},
      endpoints: clone.endpoints || [],
      mediaAndPlayer: clone.mediaAndPlayer || {},
      appAndSecurity: clone.appAndSecurity || {},
      additionalDetails: clone.additionalDetails || {}
    };
  }

  function buildStandaloneSiteFiles(s, opts = {}) {
    const cfg = buildLivePortalConfig(s, opts);
    const safeTitle = String((cfg.identity && cfg.identity.name) || "Coaching Batches Portal").replace(/</g, "&lt;");
    const defaultTheme = cfg.defaultTheme === "dark" ? "dark" : "sky";
    const cfgJsonStr = JSON.stringify(cfg, null, 2);
    const safeInlineJson = cfgJsonStr.replace(/<\/script>/gi, "<\\/script>");
    const bodyCls = defaultTheme === "dark" ? "dark" : "";
    const themeBtnLbl = defaultTheme === "dark" ? "☀️ Sky" : "🌙 Dark";

    const headCommon = [
      "<!DOCTYPE html>",
      '<html lang="en">',
      "<head>",
      '  <meta charset="UTF-8">',
      '  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">',
      "  <title>" + safeTitle + "</title>"
    ];
    const bodyCommon = [
      '<body class="' + bodyCls + '">',
      '  <div class="ist-topbar">',
      '    <span>🕒 <span id="istTime">--:--:-- IST</span></span>',
      '    <span id="istDate">Loading IST Date...</span>',
      "  </div>",
      '  <header class="app-header">',
      '    <div class="shell hdr-row">',
      '      <div class="brand">',
      '        <div id="brandIco" class="brand-ico">🏫</div>',
      '        <div style="min-width:0;">',
      '          <div id="brandName" class="brand-name">' + safeTitle + "</div>",
      '          <div id="brandSub" class="brand-sub">Batches Portal</div>',
      "        </div>",
      "      </div>",
      '      <div style="display:flex;gap:7px;flex-shrink:0;">',
      '        <button class="btn btn-soft" onclick="LP.stepBack()">← Back</button>',
      '        <button id="themeBtn" class="btn btn-soft" onclick="LP.toggleTheme()">' + themeBtnLbl + "</button>",
      '        <button class="btn btn-primary" onclick="LP.reload()">🔄</button>',
      "      </div>",
      "    </div>",
      "  </header>",
      '  <main class="main-stage">',
      '    <div id="appStage" class="shell"></div>',
      "  </main>",
      '  <div id="lpToast" class="toast"></div>'
    ];

    const modularHtml = [
      ...headCommon,
      '  <link rel="stylesheet" href="./style.css">',
      "</head>",
      ...bodyCommon,
      '  <script src="./app.js"></' + "script>",
      "</body>",
      "</html>"
    ].join("\n");

    const singleFileHtml = [
      ...headCommon,
      "  <style>\n" + STANDALONE_PORTAL_CSS + "\n  </style>",
      "</head>",
      ...bodyCommon,
      "  <script>window.LIVE_PORTAL_CONFIG = " + safeInlineJson + ";</" + "script>",
      "  <script>\n" + STANDALONE_PORTAL_JS + "\n  </" + "script>",
      "</body>",
      "</html>"
    ].join("\n");

    return {
      singleFileHtml,
      files: {
        "index.html": modularHtml,
        "style.css": STANDALONE_PORTAL_CSS,
        "app.js": STANDALONE_PORTAL_JS,
        "config.json": cfgJsonStr
      }
    };
  }

  function escJs(s) {
    return String(s ?? "")
      .replace(/\\/g, "\\\\")
      .replace(/'/g, "\\'")
      .replace(/"/g, "&quot;")
      .replace(/\r?\n/g, " ");
  }

  async function fetchSafeTimeout(url, opts = {}, timeoutMs = 15000) {
    const ms = Math.max(3000, Math.min(60000, Number(timeoutMs) || 15000));
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), ms) : null;
    try {
      return await fetch(url, ctrl ? { ...opts, signal: ctrl.signal } : opts);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  const ROLE_RANK = {
    courses_list: 1,
    subjects_list: 2,
    topics_list: 3,
    content_list: 4,
    video_play: 5,
    pdf_play: 5,
    hls_proxy: 6
  };

  function flowSummaryText(s, ep) {
    const nxt = ep.nextEndpointId || "__auto__";
    const pv = ep.passVar && ep.passVar !== "__auto__" ? ` (${ep.passVar})` : "";
    if (nxt === "__same__") return `🔁 Same API (Nested)${pv}`;
    if (nxt === "__none__") return `⛔ Stay Here${pv}`;
    if (nxt !== "__auto__") {
      const hit = (s.endpoints || []).find(x => x.id === nxt);
      if (hit) return `➔ ${hit.name}${pv}`;
    }
    return `⚡ Auto Forward${pv}`;
  }

  function nowIst() {
    try {
      return new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true });
    } catch { return new Date().toLocaleTimeString(); }
  }

  function persist(dirtyId = "") {
    try {
      localStorage.setItem(LS_SERVERS, JSON.stringify(servers));
      localStorage.setItem(LS_LOGS, JSON.stringify(logs.slice(0, 150)));
      if (dirtyId && !syncMeta.dirtyIds.includes(dirtyId)) syncMeta.dirtyIds.push(dirtyId);
      localStorage.setItem(LS_SYNC, JSON.stringify(syncMeta));
    } catch {}
    spawnPublishedFolders();
    window.DesktopHome?.renderFoldersGrid?.();
  }

  function inferRole(ep) {
    if (!ep) return "custom";
    const r = String(ep.role || "").toLowerCase();
    if (r && r !== "custom" && ROLES[r]) return r;
    if (r === "lessons_list" || r === "classes_list" || r === "pdf_list") return "content_list";
    const t = `${ep.name || ""} ${ep.path || ""}`.toLowerCase();
    if (/hlsproxy|hls\.php|m3u8.*proxy|stream.*proxy/.test(t)) return "hls_proxy";
    if (/play\.php.*type=pdf|pdf_play|get_pdf|pdf_id=/.test(t)) return "pdf_play";
    if (/play\.php|video_play|get_video|stream_url|video_id=|lesson_id=/.test(t)) return "video_play";
    if (/course.*list|batches|mycourse|action=courses|action=batches|all_courses/.test(t)) return "courses_list";
    if (/topic|alltopic|chapter_list|sub_folder|concept/.test(t)) return "topics_list";
    if (/folder|subject|allsubject|nested|module/.test(t)) return "subjects_list";
    if (/content|lesson|video|lecture|class|material|pdf/.test(t)) return "content_list";
    if (/test|quiz|mock|cbt/.test(t)) return "test_series";
    if (/login|signin|auth|otp|token/.test(t)) return "auth_login";
    if (/profile|user_info|account/.test(t)) return "user_profile";
    return "custom";
  }

  // 100% EMPTY A-TO-Z FORMAT JSON (ZERO DUMMY DETAILS — VARIABLES SE END TAK SAB KUCH!)
  function makeEmptyAtoZFormat() {
    return {
      schema: "raj_server_studio_v7",
      id: "",
      identity: {
        name: "",
        slug: "",
        tagline: "",
        category: "",
        type: "",
        icon: "",
        logoUrl: "",
        bannerUrl: "",
        color: "",
        portalUrl: "",
        assetBaseUrl: "",
        appDownloadUrl: "",
        shareUrl: "",
        telegramUrl: "",
        whatsappUrl: "",
        supportPhone: "",
        supportEmail: ""
      },
      server: {
        baseUrl: "",
        apiPrefix: "",
        proxyWorkerUrl: "",
        hlsProxyUrl: "",
        useProxyByDefault: false,
        timeoutMs: 0,
        retries: 0,
        decryptMode: "",
        aesKey: "",
        aesIv: "",
        hmacSecret: "",
        sslVerify: false
      },
      auth: {
        type: "",
        loginEndpointId: "",
        tokenHeader: "",
        tokenPrefix: "",
        extractTokenPath: "",
        saveToVar: "",
        autoCaptureCookies: false,
        autoRetryOn401: false,
        hp11Enabled: false,
        hp11Url: ""
      },
      headers: [
        {
          key: "",
          value: "",
          type: "",
          enabled: false,
          note: ""
        }
      ],
      cookies: [
        {
          name: "",
          value: "",
          domain: "",
          path: "",
          expires: "",
          enabled: false
        }
      ],
      variables: {
        user_id: "",
        user_token: "",
        email: "",
        phone: "",
        password: "",
        access_key: "",
        course_id: "",
        subject_id: "",
        topic_id: "",
        folder_id: "",
        chapter_id: "",
        video_id: "",
        lesson_id: "",
        video_url: "",
        pdf_url: "",
        test_series_id: "",
        test_id: "",
        page: "",
        limit: "",
        search: ""
      },
      responseContract: {
        format: "",
        successKey: "",
        successValues: [],
        dataWrapperPaths: [],
        errorMessagePaths: [],
        pagination: {
          enabled: false,
          pageParam: "",
          limitParam: "",
          nextCursorPath: "",
          totalPath: ""
        }
      },
      fieldMapping: {
        course: {
          id: "",
          title: "",
          subtitle: "",
          description: "",
          thumbnail: "",
          banner: "",
          price: "",
          mrp: "",
          discount: "",
          isFree: "",
          validity: "",
          startDate: "",
          endDate: "",
          language: "",
          category: "",
          teacher: "",
          rating: "",
          enrolledCount: "",
          videoCount: "",
          pdfCount: "",
          testCount: ""
        },
        folder: {
          id: "",
          title: "",
          thumbnail: "",
          count: "",
          itemType: "",
          isFolder: ""
        },
        lesson: {
          id: "",
          title: "",
          thumbnail: "",
          videoUrl: "",
          pdfUrl: "",
          duration: "",
          date: "",
          teacher: "",
          isLive: "",
          isLocked: ""
        }
      },
      endpoints: [
        {
          id: "",
          name: "",
          role: "",
          method: "",
          path: "",
          headers: [],
          queryParams: {},
          body: null,
          rootPath: "",
          nextEndpointId: "",
          passVar: "",
          extractVars: {},
          responseMap: {
            type: "",
            rootPath: "",
            fields: {}
          },
          explanation: "",
          enabled: false
        }
      ],
      mediaAndPlayer: {
        hlsProxyUrl: "",
        videoReferer: "",
        videoOrigin: "",
        videoUserAgent: "",
        defaultQuality: "",
        overlayTransparency: 0,
        landscapeFullscreen: false,
        pdfDownloadAllowed: false,
        watermarkText: ""
      },
      appAndSecurity: {
        androidPackageName: "",
        minApkVersion: "",
        forceUpdate: false,
        apkUpdateUrl: "",
        screenshotGuard: false,
        vpnBlocker: false,
        rootCheck: false,
        maintenanceMode: false,
        maintenanceMessage: ""
      },
      paymentsAndStore: {
        utrEnabled: false,
        upi1: "",
        upi2: "",
        upiRotation: "",
        qrUrl: "",
        demoEnabled: false,
        defaultDemoCount: 0,
        couponsEnabled: false
      },
      additionalDetails: {
        customFields: {},
        notes: ""
      },
      publish: {
        published: false,
        env: "",
        spawnFolder: false,
        publishToCoachings: false
      },
      updated_at: ""
    };
  }

  function makeCleanTemplate(name = "") {
    const base = makeEmptyAtoZFormat();
    const cleanName = String(name || "").trim();
    const slug = cleanName ? cleanName.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") : "";
    base.id = `${slug || "srv"}_${Date.now().toString(36).slice(-4)}`;
    base.identity.name = cleanName;
    base.identity.slug = slug;
    base.headers = [];
    base.cookies = [];
    base.endpoints = [];
    base.updated_at = nowIst();
    return base;
  }

  function normalizeServer(s) {
    if (!s || typeof s !== "object") return null;
    const def = makeEmptyAtoZFormat();
    const out = {
      schema: "raj_server_studio_v7",
      id: String(s.id || (s.identity && s.identity.slug) || `srv_${Date.now().toString(36).slice(-4)}`).trim(),
      identity: { ...def.identity, ...(s.identity || {}) },
      server: {
        ...def.server,
        ...(s.server || {}),
        hlsProxyUrl: (s.server && s.server.hlsProxyUrl) || (s.mediaAndPlayer && s.mediaAndPlayer.hlsProxyUrl) || ""
      },
      auth: { ...def.auth, ...(s.captureAuth || {}), ...(s.auth || {}) },
      headers: (Array.isArray(s.headers) ? s.headers : [])
        .filter(h => h && typeof h === "object" && String(h.key || "").trim() !== "")
        .map(h => ({
          key: String(h.key || "").trim(),
          value: String(h.value ?? "").trim(),
          type: String(h.type || "").trim(),
          enabled: h.enabled !== false,
          note: String(h.note || "").trim()
        })),
      cookies: (Array.isArray(s.cookies) ? s.cookies : [])
        .filter(c => c && typeof c === "object" && String(c.name || "").trim() !== "")
        .map(c => ({
          name: String(c.name || "").trim(),
          value: String(c.value ?? "").trim(),
          domain: String(c.domain || "").trim(),
          path: String(c.path || "").trim(),
          expires: String(c.expires || "").trim(),
          enabled: c.enabled !== false
        })),
      variables: { ...def.variables, ...(s.variables || {}) },
      responseContract: {
        ...def.responseContract,
        ...(s.responseContract || {}),
        pagination: { ...def.responseContract.pagination, ...((s.responseContract && s.responseContract.pagination) || {}) }
      },
      fieldMapping: {
        course: { ...def.fieldMapping.course, ...((s.fieldMapping && s.fieldMapping.course) || {}) },
        folder: { ...def.fieldMapping.folder, ...((s.fieldMapping && s.fieldMapping.folder) || {}) },
        lesson: { ...def.fieldMapping.lesson, ...((s.fieldMapping && s.fieldMapping.lesson) || {}) }
      },
      endpoints: (Array.isArray(s.endpoints) ? s.endpoints : [])
        .filter(e => e && typeof e === "object" && (String(e.path || "").trim() !== "" || String(e.name || "").trim() !== ""))
        .map((e, i) => ({
          id: String(e.id || `ep_${i + 1}`).trim(),
          name: String(e.name || `API #${i + 1}`).trim(),
          role: inferRole(e),
          method: String(e.method || "GET").trim().toUpperCase() || "GET",
          path: String(e.path || "/").trim(),
          headers: Array.isArray(e.headers) ? e.headers : [],
          queryParams: e.queryParams && typeof e.queryParams === "object" ? e.queryParams : {},
          body: e.body ?? null,
          rootPath: String(e.rootPath || (e.responseMap && e.responseMap.rootPath) || "").trim(),
          nextEndpointId: String(e.nextEndpointId || e.onClickOpenEndpoint || "__auto__").trim() || "__auto__",
          passVar: String(e.passVar || "__auto__").trim() || "__auto__",
          extractVars: e.extractVars && typeof e.extractVars === "object" ? e.extractVars : {},
          responseMap: e.responseMap && typeof e.responseMap === "object" ? e.responseMap : { type: "", rootPath: "", fields: {} },
          explanation: String(e.explanation || "").trim(),
          enabled: e.enabled !== false
        })),
      mediaAndPlayer: {
        ...def.mediaAndPlayer,
        ...(s.mediaAndApp || {}),
        ...(s.mediaAndPlayer || {}),
        hlsProxyUrl: (s.mediaAndPlayer && s.mediaAndPlayer.hlsProxyUrl) || (s.server && s.server.hlsProxyUrl) || ""
      },
      appAndSecurity: { ...def.appAndSecurity, ...(s.mediaAndApp || {}), ...(s.appAndSecurity || {}) },
      paymentsAndStore: { ...def.paymentsAndStore, ...(s.paymentsAndStore || {}) },
      additionalDetails: {
        customFields: { ...((s.additionalDetails && s.additionalDetails.customFields) || {}) },
        notes: String((s.additionalDetails && s.additionalDetails.notes) || "")
      },
      publish: { ...def.publish, ...(s.publish || {}) },
      updated_at: String(s.updated_at || "")
    };
    Object.assign(s, out);
    return s;
  }

  function getMergedVars(s, extraVars = {}) {
    return {
      ...((s && s.additionalDetails && s.additionalDetails.customFields) || {}),
      ...((s && s.variables) || {}),
      ...(extraVars || {})
    };
  }

  function computeServerCompletion(s) {
    let filled = 0, total = 0;
    const scanObj = (obj) => {
      if (!obj || typeof obj !== "object") return;
      Object.values(obj).forEach(v => {
        if (v && typeof v === "object" && !Array.isArray(v)) { scanObj(v); return; }
        total++;
        if (Array.isArray(v)) { if (v.length > 0) filled++; }
        else if (typeof v === "boolean") { if (v) filled++; }
        else if (typeof v === "number") { if (v > 0) filled++; }
        else if (String(v ?? "").trim() !== "") filled++;
      });
    };
    scanObj(s.identity);
    scanObj(s.server);
    scanObj(s.auth);
    scanObj(s.variables);
    scanObj(s.mediaAndPlayer);
    scanObj(s.appAndSecurity);
    scanObj(s.paymentsAndStore);
    total += 3;
    if ((s.headers || []).length) filled++;
    if ((s.cookies || []).length) filled++;
    if ((s.endpoints || []).length) filled++;
    const pct = total ? Math.round((filled / total) * 100) : 0;
    return { filled, total, pct };
  }

  function findServer(sid) {
    const hit = servers.find(x => String(x.id) === String(sid));
    return hit ? normalizeServer(hit) : null;
  }

  function getHomeEp(s) {
    const eps = (s && s.endpoints) || [];
    return eps.find(e => e.role === "courses_list")
      || eps.find(e => getMissingRequiredVars(s, e).length === 0)
      || eps[0]
      || null;
  }

  function lookupVar(vars, key) {
    if (!vars || !key) return "";
    if (vars[key] !== undefined && vars[key] !== null && String(vars[key]).trim() !== "") return String(vars[key]).trim();
    const kl = String(key).toLowerCase();
    for (const [k, v] of Object.entries(vars)) {
      if (k.toLowerCase() === kl && v !== undefined && v !== null && String(v).trim() !== "") return String(v).trim();
    }
    for (const [canon, aliases] of Object.entries(VAR_ALIASES)) {
      if (aliases.some(a => a.toLowerCase() === kl)) {
        if (vars[canon] && String(vars[canon]).trim() !== "") return String(vars[canon]).trim();
        for (const al of aliases) {
          if (vars[al] && String(vars[al]).trim() !== "") return String(vars[al]).trim();
        }
      }
    }
    return "";
  }

  function getPlaceholders(s, ep) {
    const set = new Set();
    const scan = (txt) => {
      const str = String(txt || "");
      let m;
      const r1 = /\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g;
      while ((m = r1.exec(str)) !== null) set.add(m[1]);
      const r2 = /(?<!\{)\{([a-zA-Z_][a-zA-Z0-9_-]{0,40})\}(?!\})/g;
      while ((m = r2.exec(str)) !== null) set.add(m[1]);
    };
    if (ep) {
      scan(ep.path);
      if (ep.body) scan(typeof ep.body === "string" ? ep.body : JSON.stringify(ep.body));
    }
    (s.headers || []).forEach(h => { if (h && h.enabled !== false) scan(h.value); });
    return Array.from(set);
  }

  function getMissingRequiredVars(s, ep, extraVars = {}) {
    const vars = { ...(s.variables || {}), ...(extraVars || {}) };
    return getPlaceholders(s, ep).filter(k => !OPTIONAL_QUERY_VARS.has(k.toLowerCase()) && !lookupVar(vars, k));
  }

  function replaceVars(str, vars, urlEncode = false) {
    let out = String(str || "");
    out = out.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (m, k) => {
      const v = lookupVar(vars, k);
      return v === "" ? m : (urlEncode ? encodeURIComponent(v) : v);
    });
    out = out.replace(/\{([a-zA-Z_][a-zA-Z0-9_-]{0,40})\}/g, (m, k) => {
      const v = lookupVar(vars, k);
      return v === "" ? m : (urlEncode ? encodeURIComponent(v) : v);
    });
    return out;
  }

  function syncStudioFolderTrailVars(s) {
    if (!s) return;
    s.variables = { ...(s.variables || {}) };
    const names = folderTrail.map(x => x.name).filter(Boolean);
    s.variables.folder_name = names.length ? names[names.length - 1] : "";
    s.variables.folder_path = names.join("/");
    s.variables.folder_names = names.length ? JSON.stringify(names) : "";
    s.variables.folder_depth = String(names.length);
    s.variables.parent_folder_id = folderTrail.length >= 2 ? String(folderTrail[folderTrail.length - 2].id || "") : "";
  }

  function buildUrl(s, ep, extraVars = {}) {
    const vars = getMergedVars(s, extraVars);
    const base = replaceVars((s.server && s.server.baseUrl) || "", vars, false).trim().replace(/\/+$/, "");
    const prefix = replaceVars((s.server && s.server.apiPrefix) || "", vars, false).trim().replace(/\/+$/, "");
    const rawPath = String((ep && ep.path) || "/").trim();

    const qi = rawPath.indexOf("?");
    let pPart = qi >= 0 ? rawPath.slice(0, qi) : rawPath;
    let qPart = qi >= 0 ? rawPath.slice(qi + 1) : "";

    pPart = replaceVars(pPart, vars, false);
    if (qPart) {
      const cleanSegs = [];
      qPart.split("&").forEach(seg => {
        if (!seg) return;
        const eq = seg.indexOf("=");
        if (eq < 0) { cleanSegs.push(replaceVars(seg, vars, true)); return; }
        const k = seg.slice(0, eq);
        const rv = replaceVars(seg.slice(eq + 1), vars, true);
        if (/^\{+[a-zA-Z0-9_.-]+\}+$/.test(rv)) {
          const cleanName = rv.replace(/[{}]/g, "").toLowerCase();
          if (OPTIONAL_QUERY_VARS.has(cleanName)) return; // OMIT empty optional param so PHP/Node APIs never return HTTP 400!
        }
        cleanSegs.push(`${k}=${rv}`);
      });
      qPart = cleanSegs.join("&");
    }

    const fullPath = qPart ? `${pPart}?${qPart}` : pPart;
    if (/^https?:\/\//i.test(fullPath)) return fullPath;
    const norm = fullPath.startsWith("/") ? fullPath : `/${fullPath}`;
    return `${base}${prefix}${norm}`;
  }

  function resolveAsset(raw, s) {
    const v = String(raw || "").trim();
    if (!v || v === "null" || v === "undefined") return "";
    if (/^https?:\/\//i.test(v) || v.startsWith("data:")) return v;
    if (v.startsWith("//")) return "https:" + v;
    const base = String((s && s.identity && (s.identity.assetBaseUrl || s.identity.portalUrl)) || (s && s.server && s.server.baseUrl) || "").trim().replace(/\/+$/, "");
    if (!base) return "";
    return v.startsWith("/") ? `${base}${v}` : `${base}/${v}`;
  }

  function stripHtml(str) {
    return String(str || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  }

  // ==================== BULLETPROOF JSON & HTML RESPONSE PARSER ====================
  // Strips UTF-8 BOM & PHP warning prefixes before first { or [ so JSON NEVER fails!
  function safeParseJson(rawText) {
    let txt = String(rawText || "").replace(/^\uFEFF/, "").trim();
    if (!txt) return null;
    try { return JSON.parse(txt); } catch {}
    // Try extracting JSON from leading/trailing PHP warnings or HTML noise
    const firstObj = txt.indexOf("{");
    const firstArr = txt.indexOf("[");
    let start = -1;
    if (firstObj >= 0 && firstArr >= 0) start = Math.min(firstObj, firstArr);
    else start = Math.max(firstObj, firstArr);
    if (start >= 0) {
      const endCh = txt[start] === "{" ? "}" : "]";
      const last = txt.lastIndexOf(endCh);
      if (last > start) {
        try { return JSON.parse(txt.slice(start, last + 1)); } catch {}
      }
    }
    return null;
  }

  function getByPath(obj, pathExpr) {
    if (obj === null || obj === undefined) return null;
    let p = String(pathExpr || "").trim();
    if (!p || p === "$" || p === "$.") return obj;
    p = p.replace(/^\$\.?/, "");
    let cur = obj;
    for (const seg of p.split(".")) {
      if (cur && typeof cur === "object" && seg in cur) cur = cur[seg];
      else if (Array.isArray(cur) && /^\d+$/.test(seg) && Number(seg) < cur.length) cur = cur[Number(seg)];
      else return null;
    }
    return cur;
  }

  function collectTypedSubArrays(box) {
    if (!box || typeof box !== "object" || Array.isArray(box)) return [];
    const out = [];
    const used = new Set();
    const pushArr = (k, ft) => {
      const arr = box[k];
      if (!Array.isArray(arr) || !arr.length) return;
      used.add(k);
      arr.forEach(x => {
        if (x && typeof x === "object") out.push(ft ? { ...x, _forcedType: ft } : x);
        else if (typeof x === "string" && x.trim()) out.push({ id: x.trim(), title: x.trim(), _forcedType: ft || "" });
      });
    };
    ["folders", "subfolders", "sub_folders", "children", "childs", "subjects", "chapters", "topics", "units", "modules", "sections"].forEach(k => pushArr(k, "folder"));
    ["videos", "lessons", "classes", "lectures", "recordings", "live_classes", "video_list"].forEach(k => pushArr(k, "video"));
    ["pdfs", "notes", "docs", "documents", "ebooks", "sheets", "study_materials", "materials", "files", "pdf_list", "attachments"].forEach(k => pushArr(k, "pdf"));
    ["content", "contents", "items", "list", "records", "rows", "media", "data", "all_content", "free_content", "paid_content"].forEach(k => { if (!used.has(k)) pushArr(k, ""); });
    return out;
  }

  // Show-Whatever-Comes Array Extractor: NEVER returns empty [] if videos/PDFs/items exist ANYWHERE else in JSON!
  function extractItemsArray(obj, preferredRoot = "", depth = 0) {
    if (!obj || depth > 8) return null;
    let sawEmptyArr = false;

    if (preferredRoot && depth === 0) {
      const hit = getByPath(obj, preferredRoot);
      if (Array.isArray(hit)) {
        if (hit.length) return hit;
        sawEmptyArr = true; // Do NOT return [] early — keep checking videos/pdfs/other keys!
      } else if (hit && typeof hit === "object") {
        const c0 = collectTypedSubArrays(hit);
        if (c0.length) return c0;
        const sub = extractItemsArray(hit, "", 1);
        if (sub && sub.length) return sub;
        if (Array.isArray(sub)) sawEmptyArr = true;
      }
    }
    if (Array.isArray(obj)) return obj;
    if (typeof obj !== "object") return null;

    const topTyped = collectTypedSubArrays(obj);
    if (topTyped.length) return topTyped;

    const keys = ["data", "courses", "batches", "content", "contents", "videos", "lessons", "classes", "pdfs", "notes", "materials", "files", "items", "list", "folders", "subfolders", "sub_folders", "children", "chapters", "subjects", "topics", "result", "results", "records", "rows", "nodes", "payload", "tests", "series"];
    for (const k of keys) {
      if (Array.isArray(obj[k])) {
        if (obj[k].length) return obj[k];
        sawEmptyArr = true;
      }
    }
    for (const k of keys) {
      if (obj[k] && typeof obj[k] === "object" && !Array.isArray(obj[k])) {
        const combined = collectTypedSubArrays(obj[k]);
        if (combined.length) return combined;
        const deeper = extractItemsArray(obj[k], "", depth + 1);
        if (deeper && deeper.length) return deeper;
        if (Array.isArray(deeper)) sawEmptyArr = true;
      }
    }
    // Deep scan ANY non-standard key for non-empty arrays or nested objects BEFORE ever returning []!
    for (const val of Object.values(obj)) {
      if (Array.isArray(val) && val.length) return val;
    }
    for (const val of Object.values(obj)) {
      if (val && typeof val === "object" && !Array.isArray(val)) {
        const deepAny = extractItemsArray(val, "", depth + 1);
        if (deepAny && deepAny.length) return deepAny;
        if (Array.isArray(deepAny)) sawEmptyArr = true;
      }
    }
    const vals = Object.values(obj);
    if (vals.length >= 2 && vals.every(v => v && typeof v === "object" && !Array.isArray(v) && (v.title || v.name || v.course_name || v.id))) {
      return Object.entries(obj).map(([k, v]) => ({ id: v.id || k, ...v }));
    }
    return sawEmptyArr ? [] : null;
  }

  function pick(row, list) {
    if (!row || typeof row !== "object") return "";
    for (const k of list) {
      if (row[k] !== undefined && row[k] !== null && String(row[k]).trim() !== "") return row[k];
    }
    const lm = {};
    Object.keys(row).forEach(rk => { lm[rk.toLowerCase()] = row[rk]; });
    for (const k of list) {
      const v = lm[k.toLowerCase()];
      if (v !== undefined && v !== null && String(v).trim() !== "") return v;
    }
    return "";
  }

  function normalizeItem(row, idx, s, epMap, screenRole = "") {
    const raw = (row && typeof row === "object") ? row : { title: String(row) };
    const forced = raw._forcedType || "";
    const fields = (epMap && epMap.fields) || {};
    const gm = (s && s.fieldMapping) || {};
    const nonEmptyMap = (o) => {
      const out = {};
      if (!o || typeof o !== "object") return out;
      Object.entries(o).forEach(([k, v]) => {
        if (v !== undefined && v !== null && String(v).trim() !== "") out[k] = String(v).trim();
      });
      return out;
    };
    const isCourseRow = screenRole === "courses_list";
    const isMediaForced = forced === "video" || forced === "pdf";
    const flatGm = isCourseRow
      ? { ...nonEmptyMap(gm.folder), ...nonEmptyMap(gm.lesson), ...nonEmptyMap(gm.course) }
      : (isMediaForced
        ? { ...nonEmptyMap(gm.course), ...nonEmptyMap(gm.folder), ...nonEmptyMap(gm.lesson) }
        : { ...nonEmptyMap(gm.course), ...nonEmptyMap(gm.lesson), ...nonEmptyMap(gm.folder) });
    const fm = (k) => {
      const pathExpr = (fields[k] && String(fields[k]).trim()) || flatGm[k] || (k === "video_url" ? flatGm.videoUrl : (k === "pdf_url" ? flatGm.pdfUrl : ""));
      return pathExpr ? getByPath(raw, pathExpr) : "";
    };

    const rawExplicitId = fm("id") || pick(raw, ["id", "_id", "course_id", "courseId", "courseid", "folder_id", "folderId", "chapter_id", "subjectid", "subject_id", "lesson_id", "lessonId", "video_id", "videoId", "class_id", "classId", "pdf_id", "pdfId", "slug"]);
    const title = stripHtml(fm("title") || pick(raw, ["course_name", "courseName", "title", "Title", "name", "folder_name", "subject_name", "chapter_name", "lesson_name", "video_title", "heading"]) || `Item #${idx + 1}`);
    const subtitle = stripHtml(fm("subtitle") || pick(raw, ["subtitle", "short_desc", "tagline", "exam", "category_name", "topic"]) || "");
    const description = stripHtml(fm("description") || pick(raw, ["description", "desc", "course_description", "about", "details", "summary"]) || "");
    const thumbnail = resolveAsset(fm("thumbnail") || fm("thumb") || pick(raw, ["course_thumbnail", "thumbnail", "thumb", "image", "image_url", "img", "banner", "banner_url", "poster", "cover", "cover_image", "photo", "pic", "icon_url", "icon", "logo"]), s);

    const price = fm("price") !== "" && fm("price") !== null ? fm("price") : pick(raw, ["price", "offer_price", "selling_price", "final_price", "sale_price", "cost", "amount", "fee"]);
    const mrp = fm("mrp") !== "" && fm("mrp") !== null ? fm("mrp") : pick(raw, ["mrp", "actual_price", "original_price", "strike_price", "old_price"]);
    let discount = String(pick(raw, ["discount", "discount_percent", "off"]) || "");
    if (!discount && price !== "" && mrp !== "" && Number(mrp) > Number(price) && Number(mrp) > 0) {
      discount = `${Math.round(((Number(mrp) - Number(price)) / Number(mrp)) * 100)}% OFF`;
    }
    const freeVal = pick(raw, ["is_free", "isFree", "free"]);
    const isFree = freeVal === true || freeVal === 1 || String(freeVal).toLowerCase() === "true" || String(raw.type || "").toLowerCase() === "free" || (price !== "" && Number(price) === 0);

    const category = String(fm("category") || pick(raw, ["category", "category_name", "exam_category", "exam", "tag", "badge"]) || "");
    const teacher = String(fm("teacher") || pick(raw, ["teacher", "teacher_name", "instructor", "faculty", "author", "educator"]) || "");
    const validity = String(fm("validity") || pick(raw, ["validity", "validity_days", "expiry", "course_validity"]) || "");
    const duration = String(fm("duration") || pick(raw, ["duration", "video_duration", "length", "time"]) || "");
    const date = String(fm("date") || pick(raw, ["date", "date_and_time", "created_at", "published_at", "start_date"]) || "");
    const count = pick(raw, ["count", "total", "total_items", "items_count", "video_count", "total_videos", "videos", "lessons_count", "child_count", "total_questions"]);
    const videoCount = String(pick(raw, ["total_videos", "video_count", "videos", "classes_count"]) || "");
    const pdfCount = String(pick(raw, ["total_pdfs", "pdf_count", "pdfs", "notes_count"]) || "");

    function deepFindMediaUrl(obj, wantPdf = false, depth = 0) {
      if (!obj || depth > 4) return "";
      if (typeof obj === "string") {
        const sv = obj.trim();
        if (!/^https?:\/\//i.test(sv)) return "";
        if (wantPdf) return /\.pdf(\?|$)/i.test(sv) ? sv : "";
        return /\.(?:m3u8|mp4|mpd|webm)(?:\?|$)|youtu\.?be|vimeo|classx|akamai|cloudfront|hlsproxy|play\.php/i.test(sv) ? sv : "";
      }
      if (Array.isArray(obj)) {
        for (let i = 0; i < Math.min(obj.length, 6); i++) {
          const hit = deepFindMediaUrl(obj[i], wantPdf, depth + 1);
          if (hit) return hit;
        }
        return "";
      }
      if (typeof obj === "object") {
        const prefKeys = wantPdf
          ? ["pdf_url", "pdfUrl", "pdf_link", "pdfLink", "notes_url", "pdf_file", "pdf", "pdfs", "doc_url", "file_url", "url", "link", "data"]
          : ["video_url", "videoUrl", "play_url", "playUrl", "stream_url", "streamUrl", "m3u8_url", "m3u8", "hls_url", "hls", "hls_link", "stream", "playback_url", "download_link", "video_link", "video_src", "media_url", "file_url", "file", "video", "url", "link", "src", "qualities", "links", "streams", "sources", "video_urls", "encrypted_links", "data"];
        for (const pk of prefKeys) {
          if (obj[pk] !== undefined && obj[pk] !== null) {
            const hit = deepFindMediaUrl(obj[pk], wantPdf, depth + 1);
            if (hit) return hit;
          }
        }
      }
      return "";
    }

    let videoUrl = resolveAsset(
      fm("video_url") ||
      pick(raw, ["video_url", "videoUrl", "play_url", "playUrl", "stream_url", "streamUrl", "m3u8_url", "m3u8", "hls_url", "hls", "download_link", "video_link", "video_src", "media_url", "file_url", "url", "link"]) ||
      deepFindMediaUrl(raw, false, 0),
      s
    );
    let pdfUrl = resolveAsset(
      fm("pdf_url") ||
      pick(raw, ["pdf_url", "pdfUrl", "pdf_link", "pdfLink", "notes_url", "pdf_file", "pdf", "doc_url", "document_url"]) ||
      deepFindMediaUrl(raw, true, 0),
      s
    );
    if (videoUrl && /\.pdf(\?|$)/i.test(videoUrl)) {
      if (!pdfUrl) pdfUrl = videoUrl;
      videoUrl = "";
    }

    // Detect embedded subfolders ONLY for non-media nodes (never turn a video with attached pdfs[] into a folder!)
    let embeddedRaw = [];
    if (!isMediaForced) {
      embeddedRaw = collectTypedSubArrays(raw);
      if (!embeddedRaw.length && Array.isArray(raw.items) && raw.items.length) embeddedRaw = raw.items;
      if (!embeddedRaw.length && Array.isArray(raw.data) && raw.data.length) embeddedRaw = raw.data;
    }

    const tRaw = String(forced || pick(raw, ["type", "item_type", "content_type", "material_type", "kind"]) || "").toLowerCase();
    const explicitMedia = isMediaForced || Boolean(videoUrl) || Boolean(pdfUrl) || Boolean(raw.youtube_id || raw.yt_id || raw.embed_url || raw.video || raw.pdf || raw.download_link || raw.file_link || raw.stream_url || raw.play_url || raw.m3u8) || ["video", "class", "live", "lecture", "recorded", "pdf", "notes", "document", "ebook", "test", "quiz"].includes(tRaw);
    const isFolderFlag = !isMediaForced && (raw.is_folder === true || raw.is_folder === 1 || String(raw.is_folder).toLowerCase() === "true" || raw.is_dir === true || raw.has_children === true || raw.hasSubfolders === true || embeddedRaw.length > 0);
    const roleImpliesFolder = !isMediaForced && (screenRole === "subjects_list" || screenRole === "topics_list") && !explicitMedia && !raw.video_id && !raw.lesson_id && !raw.class_id && !raw.pdf_id;
    const isFolder = !isMediaForced && (forced === "folder" || isFolderFlag || STUDIO_FOLDER_TYPES.includes(tRaw) || roleImpliesFolder || (Boolean(raw.folder_id || raw.folderId || raw.subjectid || raw.topic_id || raw.chapter_id) && !explicitMedia));
    const isPdf = !isFolder && (forced === "pdf" || Boolean(pdfUrl) || ["pdf", "notes", "document", "ebook"].includes(tRaw) || Boolean(raw.pdf_id || raw.pdfId));
    const isVideo = !isFolder && (forced === "video" || Boolean(videoUrl) || ["video", "class", "live", "lecture", "recorded"].includes(tRaw) || Boolean(raw.lesson_id || raw.video_id || raw.class_id));
    // For folder objects without an explicit ID (e.g. { name, videos, pdfs, image }), use folder name instead of numeric index!
    const id = String(rawExplicitId || (isFolder ? (raw.name || raw.folder_name || title) : "") || `${idx + 1}`);

    const allFields = {};
    Object.entries(raw).forEach(([k, v]) => {
      if (k.startsWith("_") || v === null || v === undefined || typeof v === "object") return;
      const sv = stripHtml(v);
      if (sv && sv.length <= 500) allFields[k] = sv;
    });

    return {
      id, title, subtitle, description, thumbnail,
      price, mrp, discount, isFree, category, teacher, validity,
      duration, date, count: count !== "" ? count : (embeddedRaw.length || ""), videoCount, pdfCount,
      videoUrl, pdfUrl, isFolder, isVideo, isPdf,
      embeddedRaw, allFields, _raw: raw
    };
  }

  // Deep HTML/JS/JSON Video & PDF Extractor (fixes play.php HTML pages!)
  function extractStreamsFromRaw(rawText, s) {
    const out = { video_url: "", pdf_url: "" };
    const txt = String(rawText || "").replace(/\\\//g, "/");
    const vidMatch = txt.match(/https?:\/\/[^\s"'<>\\]+?\.(?:m3u8|mp4|mpd)(?:[^\s"'<>\\]*)?/i)
      || txt.match(/(?:file|source|src|stream_url|video_url|play_url)\s*[:=]\s*["'](https?:\/\/[^"']+)["']/i);
    if (vidMatch) out.video_url = vidMatch[1] || vidMatch[0];

    // Check atob("...") base64 encoded stream links inside HTML players
    if (!out.video_url) {
      const b64Matches = txt.match(/atob\(\s*["']([A-Za-z0-9+/=]{16,})["']\s*\)/g) || [];
      for (const bm of b64Matches) {
        const inner = bm.match(/["']([A-Za-z0-9+/=]+)["']/);
        if (inner) {
          try {
            const dec = atob(inner[1]);
            if (/^https?:\/\//i.test(dec)) { out.video_url = dec; break; }
          } catch {}
        }
      }
    }
    const pdfMatch = txt.match(/https?:\/\/[^\s"'<>\\]+?\.pdf(?:[^\s"'<>\\]*)?/i);
    if (pdfMatch) out.pdf_url = pdfMatch[0];
    if (out.video_url) out.video_url = resolveAsset(out.video_url, s);
    if (out.pdf_url) out.pdf_url = resolveAsset(out.pdf_url, s);
    return out;
  }

  function harvestVars(parsed, rawText, ep, s) {
    const h = {};
    const put = (k, v) => {
      if (v === null || v === undefined || typeof v === "object") return;
      const sv = String(v).trim();
      if (sv && sv !== "null" && sv !== "undefined" && sv.length <= 1200 && !h[k]) h[k] = sv;
    };

    if (parsed && ep && ep.extractVars) {
      Object.entries(ep.extractVars).forEach(([vk, jp]) => put(vk, getByPath(parsed, jp)));
    }

    const role = inferRole(ep);
    const walk = (node, d = 0) => {
      if (!node || d > 5) return;
      if (Array.isArray(node)) {
        for (let i = 0; i < Math.min(node.length, 3); i++) walk(node[i], d + 1);
        return;
      }
      if (typeof node !== "object") return;
      for (const [k, v] of Object.entries(node)) {
        if (v === null || v === undefined) continue;
        if (typeof v === "object") { walk(v, d + 1); continue; }
        const kl = k.toLowerCase();
        const sv = String(v).trim();
        if (!sv) continue;
        for (const [canon, aliases] of Object.entries(VAR_ALIASES)) {
          if (aliases.some(a => a.toLowerCase() === kl)) {
            if ((canon === "video_url" || canon === "pdf_url") && !/^https?:\/\//i.test(sv)) continue;
            put(canon, sv);
          }
        }
        if (/^https?:\/\//i.test(sv) && ["url", "link", "src", "file", "stream", "playback_url"].includes(kl)) {
          if (role === "pdf_play" || /\.pdf(\?|$)/i.test(sv)) put("pdf_url", sv);
          else if (role === "video_play" || /\.(?:m3u8|mp4|mpd)(?:\?|$)|hlsproxy/i.test(sv)) put("video_url", sv);
        }
        if (kl === "id" || kl === "_id") {
          const it = String(node.type || node.item_type || "").toLowerCase();
          if (role === "courses_list") put("course_id", sv);
          else if (role === "subjects_list") {
            if (["video", "class", "live", "lecture"].includes(it)) { put("video_id", sv); put("lesson_id", sv); }
            else { put("subject_id", sv); put("folder_id", sv); }
          } else if (role === "topics_list") {
            if (["video", "class", "live", "lecture"].includes(it)) { put("video_id", sv); put("lesson_id", sv); }
            else { put("topic_id", sv); put("chapter_id", sv); put("folder_id", sv); }
          } else if (role === "content_list" || role === "video_play") { put("video_id", sv); put("lesson_id", sv); }
          else if (role === "auth_login" || role === "user_profile") put("user_id", sv);
        }
      }
    };
    if (parsed) walk(parsed, 0);

    const rawStreams = extractStreamsFromRaw(rawText, s);
    if (rawStreams.video_url) put("video_url", rawStreams.video_url);
    if (rawStreams.pdf_url) put("pdf_url", rawStreams.pdf_url);
    return h;
  }

  // Safe variable merge: when preserveNav=true (on response harvest), NEVER overwrite
  // already-set navigation IDs (course_id/subject_id/topic_id/folder_id/chapter_id) so folders NEVER bounce back!
  function applyVars(s, map, preserveNav = false) {
    if (!s || !map) return 0;
    s.variables = { ...(s.variables || {}) };
    const ALWAYS_REFRESH = new Set(["video_url", "pdf_url", "user_token"]);
    let n = 0;
    Object.entries(map).forEach(([k, v]) => {
      const sv = v !== undefined && v !== null ? String(v).trim() : "";
      if (!sv) return;
      const cur = s.variables[k] !== undefined && s.variables[k] !== null ? String(s.variables[k]).trim() : "";
      if (preserveNav && !ALWAYS_REFRESH.has(k) && cur !== "") return;
      s.variables[k] = sv;
      n++;
    });
    return n;
  }

  function fixHint(status, msg, via, parsedJson = null) {
    const lowMsg = String(msg || (parsedJson && (parsedJson.error || parsedJson.msg || parsedJson.message)) || "").toLowerCase();
    if ((parsedJson && parsedJson.needsAccessKey) || lowMsg.includes("access key") || lowMsg.includes("verification required")) {
      return "Access Key / Verified Cookie Missing: Browser mein aapne key verify ki thi isliye wahan chal raha hai. Browser ke working request se saare Headers + Cookie copy karke '1. Setup → Headers' ke Bulk Paste box mein paste karein, aur '🐍 Render' ya naye CF Worker (/studio-exec) se test karein!";
    }
    if (status === 400) return "Server ne parameter reject kiya — upar variables (course_id / lesson_id) check karein.";
    if (status === 401) return "Token/Session expire hai — Setup → Headers/Cookies ya Login API update karein.";
    if (status === 403) return "403 Blocked — CF Proxy Worker (/studio-exec) deploy karein ya '🐍 Render' mode try karein.";
    if (status === 404) return "404 Not Found — Base URL + Prefix + Path galat URL bana rahe hain.";
    if (status >= 500) return `HTTP ${status} — Target server temporarily busy hai, 2 sec baad Retry dabao.`;
    if (status === 0 && via === "direct_browser") return "Browser CORS block — '☁️ CF Edge' ya '🐍 Render' select karein.";
    return msg || `HTTP ${status}`;
  }

  // Crystal-clear non-confusing error guide (Simple Hinglish + exact steps!)
  function buildClearErrorGuide(b, s) {
    const status = b.status_code || 0;
    const msg = String(b.error_message || "").toLowerCase();
    const isAccess = msg.includes("access key") || msg.includes("verification required") || status === 401;

    if (b.preflightBlocked && (b.missingVars || []).length) {
      return {
        title: `Pehle ${b.missingVars.join(", ")} chahiye`,
        reason: "Is API ko chalane ke liye pichli screen se ID aani zaroori hai.",
        steps: [
          "Upar '🎓 Fetch Courses First' dabao — Course select karte hi ID apne aap fill ho jayegi.",
          "Ya neeche wale box mein direct ID daal kar '🔁 Retry' dabao."
        ],
        cta: "courses"
      };
    }
    if (isAccess) {
      return {
        title: "Access Key / Verified Cookie Chahiye",
        reason: "Browser mein aapne key verify ki hai, lekin Studio ko wo verified Cookie/Header abhi nahi mila.",
        steps: [
          "Browser ke working request se saare Headers + Cookie copy karein.",
          "'⚙️ Setup → Headers' ke Bulk Paste box mein paste karke '⚡ Auto-Split' dabao.",
          "Wapas aa kar '🐍 Render' (ya updated CF Worker) se Fetch karo."
        ],
        cta: "setup_headers"
      };
    }
    if (status === 403) {
      return {
        title: "Server Ne Request Block Ki (403)",
        reason: "Target website Cloudflare simple proxy ya missing Referer/User-Agent ko rok rahi hai.",
        steps: [
          "Neeche '🐍 Try via Render' button dabaa kar check karo.",
          "Ya '⚙️ Setup → Headers' mein Referer + Cookies paste karo."
        ],
        cta: "render_or_headers"
      };
    }
    if (status === 404) {
      return {
        title: "API Link Galat Hai (404 Not Found)",
        reason: "Base URL + Prefix + Endpoint Path mil kar galat link bana rahe hain.",
        steps: [
          "'🔗 2. APIs' mein ja kar is endpoint ka path check aur edit karo."
        ],
        cta: "edit_api"
      };
    }
    if (status >= 500) {
      return {
        title: `Target Server Busy Hai (HTTP ${status})`,
        reason: "Website ka server temporarily overload ya slow respond kar raha hai.",
        steps: [
          "2-3 second ruk kar '🔁 Retry' dabao."
        ],
        cta: "retry"
      };
    }
    if (status === 0 && b.via === "direct_browser") {
      return {
        title: "Browser Security (CORS) Block",
        reason: "Direct browser call is website par allowed nahi hai.",
        steps: [
          "Neeche '☁️ Try via CF Edge' ya '🐍 Try via Render' dabao."
        ],
        cta: "cf_or_render"
      };
    }
    return {
      title: `Request Fail Hui (HTTP ${status || "NET"})`,
      reason: b.error_message || "Server se sahi response nahi aaya.",
      steps: [
        "'🔧 Raw' tab khol kar exact server reply aur Admin Help hints dekho."
      ],
      cta: "raw"
    };
  }

  // Update Live Coaching App Counts (Courses / Subjects / Topics / Classes / PDFs)
  function updateLiveAppStats(sid, role, items, depth) {
    if (!appLiveStats[sid]) {
      appLiveStats[sid] = { courses: 0, subjects: 0, topics: 0, classes: 0, pdfs: 0 };
    }
    const st = appLiveStats[sid];
    const arr = Array.isArray(items) ? items : [];
    const looksCourses = role === "courses_list" || (arr.length > 0 && arr.some(it => it.thumbnail && (it.price !== "" || it.mrp !== "" || it.validity || it.videoCount)));
    if (looksCourses) {
      st.courses = arr.length;
      const sumV = arr.reduce((a, x) => a + (parseInt(x.videoCount, 10) || 0), 0);
      const sumP = arr.reduce((a, x) => a + (parseInt(x.pdfCount, 10) || 0), 0);
      if (sumV > 0) st.classes = sumV;
      if (sumP > 0) st.pdfs = sumP;
      return;
    }
    const folders = arr.filter(x => x.isFolder);
    const videos = arr.filter(x => !x.isFolder && (x.isVideo || x.videoUrl));
    const pdfs = arr.filter(x => !x.isFolder && (x.isPdf || x.pdfUrl));
    if (role === "subjects_list") st.subjects = folders.length || arr.length;
    else if (role === "topics_list") st.topics = folders.length || arr.length;
    else if (role === "content_list") {
      st.classes = videos.length || arr.length;
      if (pdfs.length) st.pdfs = pdfs.length;
    } else {
      if (depth <= 1 && folders.length) st.subjects = folders.length;
      else if (depth >= 2 && folders.length) st.topics = folders.length;
      if (videos.length) st.classes = videos.length;
      if (pdfs.length) st.pdfs = pdfs.length;
    }
  }

  // 🧠 ADMIN HELP: Scans Raw JSON / HTML and explains EXACT variable & 1-tap bind for every field!
  function analyzeRawForAdminHelp(rawText, parsed, ep) {
    const hints = [];
    const seen = new Set();

    function suggestFor(key, val, jsonPath, itemFieldKey) {
      const kl = String(key || "").toLowerCase();
      const sv = String(val ?? "").trim();
      if (!sv || sv.length > 500) return;
      const sig = `${jsonPath}|${key}`;
      if (seen.has(sig)) return;
      seen.add(sig);

      let varName = kl.replace(/[^a-z0-9_]+/g, "_");
      let bindTarget = "";
      let badge = "Field";
      let paramSample = `${key}={{${varName}}}`;
      let explain = `Is value ko pick karne ke liye endpoint mein {{${varName}}} daalein.`;

      if (/\.(?:m3u8|mp4|mpd)(?:\?|$)|youtu\.?be|vimeo|classx|akamai|hlsproxy|play\.php/i.test(sv) || ["video_url", "videourl", "play_url", "stream_url", "m3u8", "m3u8_url", "hls_url", "download_link", "video_link", "video_src", "media_url"].includes(kl)) {
        varName = "video_url"; bindTarget = "video_url"; badge = "🎬 VIDEO URL";
        paramSample = "url={{video_url}}";
        explain = "Yeh video stream link hai — HLS proxy ya player endpoint mein {{video_url}} daalein.";
      } else if (/\.pdf(\?|$)/i.test(sv) || ["pdf_url", "pdfurl", "pdf_link", "notes_url", "pdf_file", "pdf", "doc_url"].includes(kl)) {
        varName = "pdf_url"; bindTarget = "pdf_url"; badge = "📄 PDF URL";
        paramSample = "pdf={{pdf_url}}";
        explain = "Yeh PDF notes link hai — endpoint mein {{pdf_url}} daalein.";
      } else if (/\.(?:jpg|jpeg|png|webp|gif)(\?|$)/i.test(sv) || ["thumbnail", "thumb", "course_thumbnail", "image", "img", "banner", "poster", "cover", "icon", "logo"].includes(kl)) {
        varName = "thumbnail"; bindTarget = "thumbnail"; badge = "🖼️ THUMB";
        paramSample = "";
        explain = "Course/Video ki photo (Thumbnail) — App View mein card photo ke liye use hoti hai.";
      } else if (["course_id", "courseid", "batch_id", "batchid", "cid"].includes(kl) || (kl === "id" && ep && ep.role === "courses_list")) {
        varName = "course_id"; bindTarget = "course_id"; badge = "🎓 COURSE ID";
        paramSample = "courseId={{course_id}}";
        explain = "Yeh Course ID hai — isko pick karne ke liye agle Folder/Subject endpoint mein {{course_id}} daalein.";
      } else if (["subject_id", "subjectid"].includes(kl) || (kl === "id" && ep && ep.role === "subjects_list")) {
        varName = "subject_id"; bindTarget = "subject_id"; badge = "📚 SUBJECT ID";
        paramSample = "subjectId={{subject_id}}";
        explain = "Yeh Subject ID hai — isko pick karne ke liye 3. Topics endpoint mein {{subject_id}} (ya {{folder_id}}) daalein.";
      } else if (["topic_id", "topicid", "chapter_id", "chapterid", "folder_id", "folderid", "parent_id", "fid"].includes(kl) || (kl === "id" && ep && ep.role === "topics_list")) {
        varName = "topic_id"; bindTarget = "topic_id"; badge = "🗂️ TOPIC / FOLDER ID";
        paramSample = "topicId={{topic_id}}";
        explain = "Yeh Topic/Folder ID hai — isko pick karne ke liye 4. Classes endpoint mein {{topic_id}} (ya {{folder_id}}) daalein.";
      } else if (["video_id", "videoid", "lesson_id", "lessonid", "content_id", "class_id", "lecture_id"].includes(kl) || (kl === "id" && ep && (ep.role === "content_list" || ep.role === "video_play"))) {
        varName = "video_id"; bindTarget = "video_id"; badge = "🆔 VIDEO ID";
        paramSample = "video_id={{video_id}}";
        explain = "Yeh Video/Class ID hai — isko pick karne ke liye play.php ya video endpoint mein {{video_id}} daalein.";
      } else if (["user_id", "userid", "uid", "student_id"].includes(kl)) {
        varName = "user_id"; bindTarget = "user_id"; badge = "👤 USER ID";
        paramSample = "userId={{user_id}}";
        explain = "Yeh User ID hai — endpoint query mein {{user_id}} daalein.";
      } else if (["token", "access_token", "auth_token", "jwt", "user_token"].includes(kl)) {
        varName = "user_token"; bindTarget = "user_token"; badge = "🔑 TOKEN";
        paramSample = "Authorization: Bearer {{user_token}}";
        explain = "Yeh Auth Token hai — Headers mein Authorization: Bearer {{user_token}} daalein.";
      } else if (["title", "course_name", "name", "folder_name", "subject_name", "video_title"].includes(kl)) {
        varName = "title"; bindTarget = "title"; badge = "🏷️ TITLE";
        paramSample = "";
        explain = "Card ka main naam (Title) — App View mein heading dikhane ke liye.";
      } else if (["price", "offer_price", "selling_price", "cost", "amount", "fee"].includes(kl)) {
        varName = "price"; bindTarget = "price"; badge = "💰 PRICE";
        paramSample = "";
        explain = "Batch ki price (₹) — App View mein price tag dikhane ke liye.";
      }

      hints.push({
        key,
        itemFieldKey: itemFieldKey || key,
        jsonPath,
        sample: sv,
        varName,
        bindTarget,
        badge,
        paramSample,
        explain,
        priority: badge.includes("ID") || badge === "🎬 VIDEO URL" ? 1 : (badge === "📄 PDF URL" || badge === "🔑 TOKEN" ? 2 : (badge === "🖼️ THUMB" || badge === "🏷️ TITLE" ? 3 : 4))
      });
    }

    if (parsed && typeof parsed === "object") {
      // 1. Scan primary list's first item so relative itemFieldKey works directly for responseMap!
      const arr = extractItemsArray(parsed, ep ? ep.rootPath : "");
      if (Array.isArray(arr) && arr.length && typeof arr[0] === "object") {
        const rootPrefix = (ep && ep.rootPath) ? `${ep.rootPath}.0` : "$.data.0";
        const walkItem = (obj, relPrefix, absPrefix, d = 0) => {
          if (!obj || typeof obj !== "object" || d > 3) return;
          Object.entries(obj).forEach(([k, v]) => {
            if (k.startsWith("_") || v === null || v === undefined) return;
            const rel = relPrefix ? `${relPrefix}.${k}` : k;
            const abs = `${absPrefix}.${k}`;
            if (typeof v === "object") {
              if (Array.isArray(v) && v.length && typeof v[0] === "object") {
                walkItem(v[0], `${rel}.0`, `${abs}.0`, d + 1);
              } else if (!Array.isArray(v)) {
                walkItem(v, rel, abs, d + 1);
              }
            } else {
              suggestFor(k, v, abs, rel);
            }
          });
        };
        walkItem(arr[0], "", rootPrefix, 0);
      }

      // 2. Scan top-level / nested scalar keys (for single object APIs like play.php or login)
      const walkTop = (obj, absPrefix, d = 0) => {
        if (!obj || typeof obj !== "object" || d > 3) return;
        if (Array.isArray(obj)) return;
        Object.entries(obj).forEach(([k, v]) => {
          if (v === null || v === undefined) return;
          const abs = `${absPrefix}.${k}`;
          if (typeof v === "object") {
            if (!Array.isArray(v)) walkTop(v, abs, d + 1);
          } else {
            suggestFor(k, v, abs, k);
          }
        });
      };
      walkTop(parsed, "$", 0);
    }

    // 3. Also surface regex-extracted video/pdf streams from raw HTML/JS
    const rawStr = extractStreamsFromRaw(rawText, null);
    if (rawStr.video_url) suggestFor("video_url", rawStr.video_url, "(regex from HTML/JS)", "video_url");
    if (rawStr.pdf_url) suggestFor("pdf_url", rawStr.pdf_url, "(regex from HTML/JS)", "pdf_url");

    hints.sort((a, b) => a.priority - b.priority);
    return hints.slice(0, 45);
  }

  function recordError(s, ep, b) {
    logs.unshift({
      id: "ERR-" + Date.now().toString(36).slice(-5).toUpperCase(),
      serverId: s.id,
      serverName: s.identity.name,
      endpointId: ep.id,
      endpointName: ep.name,
      method: b.method,
      url: b.url,
      status: b.status_code,
      latencyMs: b.latency_ms,
      via: b.via,
      errorMessage: b.error_message,
      hint: b.hint,
      preview: String(b.raw_body || "").slice(0, 900),
      at: nowIst()
    });
    logs = logs.slice(0, 150);
    persist();
  }

  function quietCloudSync(sid) {
    persist(sid);
    if (!window.OwnerAPI.getOwnerKey()) return;
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(async () => {
      const t = findServer(sid);
      if (!t) return;
      const r = await window.OwnerAPI.coreApi("/api/studio/servers", "POST", t);
      if (r.ok) {
        syncMeta.dirtyIds = syncMeta.dirtyIds.filter(x => x !== sid);
        syncMeta.lastCloudSync = nowIst();
        persist();
      }
    }, 4500);
  }

  async function pullCloudOnce() {
    if (pulledOnce || !window.OwnerAPI.getOwnerKey()) return;
    pulledOnce = true;
    const r = await window.OwnerAPI.coreApi("/api/studio/servers", "GET");
    if (r.ok && r.data && Array.isArray(r.data.servers)) {
      const m = new Map(servers.map(s => [s.id, s]));
      r.data.servers.forEach(cs => { if (!syncMeta.dirtyIds.includes(cs.id)) m.set(cs.id, normalizeServer(cs)); });
      servers = Array.from(m.values());
      syncMeta.lastCloudSync = nowIst();
      persist();
      window.SlideRouter.refresh();
    }
  }

  function spawnPublishedFolders() {
    servers.forEach(s => {
      const pub = s.publish || {};
      if (!pub.published || pub.spawnFolder === false) return;
      const id = s.identity || {};
      window.OwnerOS.registerFolder({
        id: `pub_srv_${s.id}`,
        name: id.name || s.id,
        subtitle: id.category || "Live Coaching",
        icon: id.icon || "🏫",
        color: id.color || "blue",
        order: 30,
        badge: () => "LIVE",
        open: () => window.StudioV3.openAppView(s.id)
      });
    });
  }

  function downloadJson(fname, obj) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = fname;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  function mountVideoPlayer(videoEl, url) {
    if (!videoEl || !url) return;
    if (hlsInst) { try { hlsInst.destroy(); } catch {} hlsInst = null; }
    const isHls = /\.m3u8|playlist|master/i.test(url);
    if (!isHls || videoEl.canPlayType("application/vnd.apple.mpegurl")) {
      videoEl.src = url;
      videoEl.play().catch(() => {});
      return;
    }
    const startHls = () => {
      if (window.Hls && window.Hls.isSupported()) {
        hlsInst = new window.Hls();
        hlsInst.loadSource(url);
        hlsInst.attachMedia(videoEl);
        hlsInst.on(window.Hls.Events.MANIFEST_PARSED, () => videoEl.play().catch(() => {}));
      } else {
        videoEl.src = url;
        videoEl.play().catch(() => {});
      }
    };
    if (window.Hls) return startHls();
    const sc = document.createElement("script");
    sc.src = "https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js";
    sc.onload = startHls;
    document.head.appendChild(sc);
  }

  // ==================== SMART ZERO-ERROR FETCH ENGINE ====================
  async function executeApi(s, ep, extraVars = {}, mode = execMode) {
    const vars = getMergedVars(s, extraVars);
    const missing = getMissingRequiredVars(s, ep, extraVars);
    const finalUrl = buildUrl(s, ep, extraVars);
    const method = String(ep.method || "GET").toUpperCase();

    // PRE-FLIGHT GUARD: NEVER send broken literal {course_id} / {lesson_id} to server!
    if (missing.length) {
      return {
        ok: false, preflightBlocked: true, missingVars: missing,
        status_code: 0, latency_ms: 0, method, url: finalUrl, via: mode,
        endpointId: ep.id, endpointName: ep.name, endpointRole: ep.role,
        error_message: `Pehle ${missing.join(", ")} chahiye`,
        hint: "Pehle Courses List open karke batch select karein, ya neeche box mein value daal kar Retry dabao.",
        items: [], singleItem: null, harvested: {}, sent_headers: {}, response_headers: {}, captured_cookies: [], raw_body: ""
      };
    }

    if (!/^https:\/\//i.test(finalUrl)) {
      return {
        ok: false, preflightBlocked: true, missingVars: [],
        status_code: 0, latency_ms: 0, method, url: finalUrl, via: mode,
        endpointId: ep.id, endpointName: ep.name, endpointRole: ep.role,
        error_message: "Valid HTTPS Base URL set nahi hai",
        hint: "Folder 1 (⚙️ Setup) mein valid https:// Base URL daalein.",
        items: [], singleItem: null, harvested: {}, sent_headers: {}, response_headers: {}, captured_cookies: [], raw_body: ""
      };
    }

    const headers = {};
    [...(s.headers || []), ...((ep && Array.isArray(ep.headers)) ? ep.headers : [])].forEach(h => {
      if (h && h.enabled !== false && h.key) headers[replaceVars(h.key, vars).trim()] = replaceVars(h.value || "", vars).trim();
    });
    const cks = (s.cookies || []).filter(c => c && c.enabled !== false && c.name).map(c => `${replaceVars(c.name, vars).trim()}=${replaceVars(c.value || "", vars).trim()}`);
    if (cks.length && !headers.Cookie && !headers.cookie) headers.Cookie = cks.join("; ");

    let reqBody = null;
    if (method !== "GET" && ep.body !== null && ep.body !== undefined && ep.body !== "") {
      const rawB = typeof ep.body === "string" ? replaceVars(ep.body, vars) : replaceVars(JSON.stringify(ep.body), vars);
      try { reqBody = JSON.parse(rawB); } catch { reqBody = rawB; }
    }

    const t0 = performance.now();
    let resObj = null;

    if (mode === "cf_edge") {
      const proxyBase = replaceVars((s.server && s.server.proxyWorkerUrl) || (window.RAJ_OS_CONFIG && window.RAJ_OS_CONFIG.CF_STUDIO_PROXY) || "", vars).trim().replace(/\/+$/, "");
      if (proxyBase) {
        const execUrl = proxyBase.replace(/\/proxy$/i, "") + "/studio-exec";
        const tMs = (s.server && s.server.timeoutMs) || 15000;
        try {
          const r = await fetchSafeTimeout(execUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ method, url: finalUrl, headers, body: reqBody, timeoutMs: tMs })
          }, tMs + 2000);
          const j = await r.json().catch(() => null);
          if (r.ok && j && typeof j.status_code === "number") {
            resObj = { ...j, via: "cf_edge" };
          }
        } catch {}
        if (!resObj) {
          try {
            const sep = proxyBase.includes("?") ? "&" : "?";
            const r2 = await fetchSafeTimeout(`${proxyBase}${sep}url=${encodeURIComponent(finalUrl)}`, { method, cache: "no-store" }, tMs);
            const txt = await r2.text();
            const rh = {};
            r2.headers.forEach((v, k) => { rh[k] = v; });
            resObj = {
              ok: r2.ok, status_code: r2.status, latency_ms: Math.round(performance.now() - t0),
              response_headers: rh, captured_cookies: [], raw_body: txt.slice(0, 160000),
              error_message: r2.ok ? "" : `HTTP ${r2.status}`, via: "cf_proxy"
            };
          } catch (e) {
            resObj = { ok: false, status_code: 0, latency_ms: Math.round(performance.now() - t0), response_headers: {}, captured_cookies: [], raw_body: "", error_message: String(e), via: "cf_edge" };
          }
        }
      } else {
        mode = "direct";
      }
    }

    if (mode === "direct") {
      try {
        const safeH = {};
        Object.entries(headers).forEach(([k, v]) => {
          if (!["cookie", "user-agent", "referer", "origin", "host"].includes(k.toLowerCase())) safeH[k] = v;
        });
        const opts = { method, headers: safeH, cache: "no-store" };
        if (reqBody !== null && method !== "GET") {
          opts.body = typeof reqBody === "string" ? reqBody : JSON.stringify(reqBody);
          if (!safeH["Content-Type"]) safeH["Content-Type"] = "application/json";
        }
        const r = await fetchSafeTimeout(finalUrl, opts, (s.server && s.server.timeoutMs) || 15000);
        const txt = await r.text();
        const rh = {};
        r.headers.forEach((v, k) => { rh[k] = v; });
        resObj = {
          ok: r.ok, status_code: r.status, latency_ms: Math.round(performance.now() - t0),
          response_headers: rh, captured_cookies: [], raw_body: txt.slice(0, 160000),
          error_message: r.ok ? "" : `HTTP ${r.status}`, via: "direct_browser"
        };
      } catch (e) {
        resObj = { ok: false, status_code: 0, latency_ms: Math.round(performance.now() - t0), response_headers: {}, captured_cookies: [], raw_body: "", error_message: String(e), via: "direct_browser" };
      }
    } else if (mode === "render") {
      await window.OwnerAPI.coreApi("/api/studio/servers", "POST", s);
      const r = await window.OwnerAPI.coreApi(`/api/studio/servers/${encodeURIComponent(s.id)}/test`, "POST", {
        endpointId: ep.id, variables: extraVars, autoSaveCaptured: true
      });
      if (r.ok && r.data && r.data.result) {
        resObj = { ...r.data.result, via: "render" };
      } else {
        resObj = {
          ok: false, status_code: r.status || 0, latency_ms: Math.round(performance.now() - t0),
          response_headers: {}, captured_cookies: [], raw_body: "",
          error_message: (r.data && r.data.message) || `Render HTTP ${r.status}`, via: "render"
        };
      }
    }

    const rawOrig = String(resObj.raw_body || "");
    const parsed = safeParseJson(rawOrig);
    let itemsArr = parsed ? extractItemsArray(parsed, ep.rootPath || "") : null;
    if (!itemsArr && parsed && s.responseContract && Array.isArray(s.responseContract.dataWrapperPaths)) {
      for (const wp of s.responseContract.dataWrapperPaths) {
        if (wp) { itemsArr = extractItemsArray(parsed, wp); if (itemsArr && itemsArr.length) break; }
      }
    }
    const items = Array.isArray(itemsArr) ? itemsArr.slice(0, 2000).map((row, i) => normalizeItem(row, i, s, ep.responseMap, ep.role)) : [];
    const singleItem = (!items.length && parsed && typeof parsed === "object" && !Array.isArray(parsed))
      ? normalizeItem(parsed.data && typeof parsed.data === "object" ? parsed.data : parsed, 0, s, ep.responseMap, ep.role)
      : null;

    const harvested = resObj.ok ? harvestVars(parsed, rawOrig, ep, s) : {};
    if (resObj.ok && Object.keys(harvested).length) {
      applyVars(s, harvested, true);
      quietCloudSync(s.id);
    }
    if (resObj.ok && Array.isArray(resObj.captured_cookies) && resObj.captured_cookies.length) {
      const cm = new Map((s.cookies || []).map(c => [c.name, c]));
      resObj.captured_cookies.forEach(cc => cm.set(cc.name, { name: cc.name, value: cc.value, domain: cc.domain || "", enabled: true }));
      s.cookies = Array.from(cm.values());
      quietCloudSync(s.id);
    }

    const lowApiText = parsed && typeof parsed === "object" ? String(parsed.msg || parsed.message || parsed.error || "").toLowerCase() : "";
    const isBenignEmpty = Boolean(
      (Array.isArray(itemsArr) && itemsArr.length === 0) ||
      (!items.length && parsed && !parsed.needsAccessKey && /no data|no record|no content|no item|no folder|no video|empty|coming soon|nothing/.test(lowApiText))
    );
    const apiLogicalErr = !isBenignEmpty && parsed && typeof parsed === "object" && !Array.isArray(parsed) && !items.length && (
      parsed.needsAccessKey === true ||
      (typeof parsed.error === "string" && parsed.error.trim() !== "") ||
      (parsed.ok === false && typeof parsed.message === "string")
    );
    const effectiveOk = (Boolean(resObj.ok) || isBenignEmpty) && !apiLogicalErr;
    const effectiveErrMsg = apiLogicalErr
      ? String(parsed.error || parsed.message || parsed.msg || "API verification required")
      : (resObj.error_message || "");

    if (effectiveOk) {
      updateLiveAppStats(s.id, ep.role, items, appBreadcrumbs.length);
    }
    const adminHints = analyzeRawForAdminHelp(rawOrig, parsed, ep);

    const bundle = {
      ok: effectiveOk,
      preflightBlocked: false,
      missingVars: [],
      status_code: resObj.status_code,
      latency_ms: resObj.latency_ms || 0,
      method,
      url: finalUrl,
      via: resObj.via || mode,
      endpointId: ep.id,
      endpointName: ep.name,
      endpointRole: ep.role,
      sent_headers: headers,
      response_headers: resObj.response_headers || {},
      captured_cookies: resObj.captured_cookies || [],
      raw_body: parsed ? JSON.stringify(parsed, null, 2) : rawOrig.slice(0, 30000),
      is_json: Boolean(parsed),
      items,
      singleItem,
      isEmptySubfolder: isBenignEmpty && !items.length && !(singleItem && Object.keys(singleItem.allFields || {}).length > 2) && !(harvested && (harvested.video_url || harvested.pdf_url)),
      harvested,
      adminHints,
      error_message: effectiveErrMsg,
      hint: effectiveOk ? "" : fixHint(resObj.status_code, effectiveErrMsg, resObj.via, parsed),
      at: nowIst()
    };

    epStatusMap[ep.id] = { ok: bundle.ok, status_code: bundle.status_code, latency_ms: bundle.latency_ms };
    if (!bundle.ok) recordError(s, ep, bundle);
    return bundle;
  }

  // ==================== INLINE ENDPOINT & FLOW EDITOR (INSIDE APP VIEW!) ====================
  function renderInlineEndpointEditor(s, curEp) {
    if (!inlineEditOpen || !curEp) return "";
    const sid = s.id;
    const eps = s.endpoints || [];
    const phs = getPlaceholders(s, curEp);
    const curNext = curEp.nextEndpointId || "__auto__";
    const curPass = curEp.passVar || "__auto__";
    const previewUrl = buildUrl(s, curEp);

    return `
      <div class="card-3d space-y-2.5 border-amber-400/60 bg-gradient-to-b from-[#1a2748] to-[#0c1428] text-xs">
        <div class="flex items-center justify-between gap-2">
          <div class="font-black text-amber-300">✏️ Live Edit Endpoint & Custom Flow (Yahin Edit → Save & Fetch)</div>
          <button onclick="StudioV3.toggleInlineEdit()" class="btn-3d b-slate py-1 px-2.5 text-[10px]">✕ Close</button>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <input id="ilEpName" type="text" value="${esc(curEp.name)}" placeholder="API Name" class="inp-3d sm:col-span-2 py-1.5 text-xs">
          <select id="ilEpMethod" class="inp-3d py-1.5 text-xs">${["GET", "POST", "PUT", "DELETE"].map(m => `<option ${curEp.method === m ? "selected" : ""}>${m}</option>`).join("")}</select>
          <select id="ilEpRole" class="inp-3d py-1.5 text-xs">${Object.entries(ROLES).map(([k, v]) => `<option value="${k}" ${curEp.role === k ? "selected" : ""}>${esc(v)}</option>`).join("")}</select>
        </div>

        <div class="space-y-1">
          <label class="font-bold text-sky-300 text-[10.5px]">Endpoint Path / URL (Tap chips below to insert variable)</label>
          <input id="ilEpPath" type="text" value="${esc(curEp.path)}" oninput="StudioV3.previewInlineUrl('${esc(sid)}')" placeholder="/api.php?action=folder&courseId={{course_id}}&folderId={{folder_id}}" class="inp-3d font-mono py-1.5 text-xs">
          <div class="flex flex-wrap gap-1 pt-0.5">
            ${["course_id", "subject_id", "topic_id", "folder_id", "video_id", "video_url", "user_id"].map(v =>
              `<button type="button" onclick="StudioV3.appendVarToInlinePath('${v}')" class="px-2 py-0.5 rounded-lg bg-slate-900 border border-sky-500/35 text-sky-300 font-mono text-[10px] font-bold cursor-pointer">+{{${v}}}</button>`
            ).join("")}
          </div>
          <div class="font-mono text-[10px] text-emerald-300 bg-[#050a16] px-2 py-1 rounded-lg break-all">
            Live URL: <span id="ilLiveUrlOut">${esc(previewUrl)}</span>
          </div>
        </div>

        <!-- USER CUSTOM FLOW CONTROL -->
        <div class="row-3d space-y-2 border-purple-500/40">
          <div class="font-black text-purple-300 text-[10.5px]">🎯 Mera Custom Flow (Is Screen Par Item Click Karne Par Kya Ho?)</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label class="font-bold text-slate-300 text-[10px]">Item Click ➔ Kaunsi API Khule?</label>
              <select id="ilEpNext" class="inp-3d mt-0.5 py-1.5 text-xs">
                <option value="__auto__" ${curNext === "__auto__" ? "selected" : ""}>⚡ Auto (Forward Only — Never Back)</option>
                <option value="__same__" ${curNext === "__same__" ? "selected" : ""}>🔁 Same API (Nested Folders Ke Liye)</option>
                ${eps.map(e => `<option value="${esc(e.id)}" ${curNext === e.id ? "selected" : ""}>➔ ${esc(e.name)}</option>`).join("")}
                <option value="__none__" ${curNext === "__none__" ? "selected" : ""}>⛔ Stay Here (Sirf ID Pick Ho)</option>
              </select>
            </div>
            <div>
              <label class="font-bold text-slate-300 text-[10px]">Clicked ID ➔ Kis Variable Mein Save Ho?</label>
              <select id="ilEpPass" class="inp-3d mt-0.5 py-1.5 text-xs">
                <option value="__auto__" ${curPass === "__auto__" ? "selected" : ""}>⚡ Auto (Role Ke Hisaab Se)</option>
                ${["course_id", "subject_id", "topic_id", "folder_id", "video_id", "user_id"].map(vk =>
                  `<option value="${vk}" ${curPass === vk ? "selected" : ""}>{{${vk}}}</option>`
                ).join("")}
              </select>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div><label class="font-bold text-slate-400 text-[10px]">Optional JSON Root Path</label><input id="ilEpRoot" type="text" value="${esc(curEp.rootPath || "")}" placeholder="e.g. $.data" class="inp-3d mt-0.5 font-mono py-1.5 text-xs"></div>
          <div><label class="font-bold text-slate-400 text-[10px]">Optional POST Body JSON</label><input id="ilEpBody" type="text" value="${esc(curEp.body ? (typeof curEp.body === "string" ? curEp.body : JSON.stringify(curEp.body)) : "")}" placeholder='{"course_id":"{{course_id}}"}' class="inp-3d mt-0.5 font-mono py-1.5 text-xs"></div>
        </div>

        ${phs.length ? `
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-1 border-t border-slate-800">
            ${phs.map(k => `
              <div>
                <label class="font-mono font-bold text-[10px] text-amber-300">{{${esc(k)}}}</label>
                <input type="text" value="${esc(lookupVar(s.variables || {}, k))}" oninput="StudioV3.setVarLive('${esc(sid)}','${esc(k)}',this.value)" class="inp-3d mt-0.5 font-mono py-1 text-[11px]">
              </div>`).join("")}
          </div>` : ""}

        <div class="flex flex-wrap gap-2">
          <button onclick="StudioV3.saveInlineEndpoint('${esc(sid)}','${esc(curEp.id)}', true)" class="btn-3d b-green flex-1 py-2.5 text-xs font-black">💾 Save & Fetch Now</button>
          <button onclick="StudioV3.saveInlineEndpoint('${esc(sid)}','${esc(curEp.id)}', false)" class="btn-3d b-blue py-2.5 px-4 text-xs">💾 Save Only</button>
        </div>
      </div>`;
  }

  // ==================== COACHING APP VIEW RENDERER ====================
  function renderAppBody(s, b) {
    const sid = s.id;
    const id = s.identity || {};
    const eps = s.endpoints || [];
    const curEp = eps.find(e => e.id === (b ? b.endpointId : selectedEpId)) || getHomeEp(s);
    const homeEp = getHomeEp(s);
    const role = (b && b.endpointRole) || (curEp && curEp.role) || "custom";
    const items = (b && b.items) || [];
    renderedItemsCache = items;
    const GRADS = ["g-blue", "g-indigo", "g-purple", "g-cyan", "g-green", "g-amber", "g-teal", "g-rose"];

    // 1. FULL COURSE DETAIL SHEET
    if (courseDetailItem) {
      const c = courseDetailItem;
      const allMeta = Object.entries(c.allFields || {});
      return `
        <div class="space-y-3 text-xs">
          <div class="flex items-center justify-between gap-2">
            <button onclick="StudioV3.closeDetail()" class="btn-3d b-amber py-2 px-3.5">← Back</button>
            <button onclick="StudioV3.openCurrentDetail('${esc(sid)}','${esc(role)}')" class="btn-3d b-green py-2 px-4">📚 Open Content →</button>
          </div>
          <div class="rounded-3xl overflow-hidden bg-gradient-to-b from-[#162850] to-[#0a1328] border border-sky-400/35">
            <div class="relative aspect-video w-full bg-[#050a16] flex items-center justify-center overflow-hidden">
              ${c.thumbnail ? `<img src="${esc(c.thumbnail)}" class="w-full h-full object-cover" onerror="this.style.display='none'">` : `<div class="text-5xl">🎓</div>`}
              <div class="absolute top-2.5 left-2.5 flex gap-1.5">
                ${c.category ? `<span class="px-2.5 py-0.5 rounded-full bg-slate-950/85 text-sky-300 font-black text-[10px]">${esc(c.category)}</span>` : ""}
                ${c.discount ? `<span class="px-2.5 py-0.5 rounded-full bg-rose-600 text-white font-black text-[10px]">${esc(c.discount)}</span>` : ""}
              </div>
              <div class="absolute bottom-2.5 right-2.5">
                ${c.isFree ? `<span class="px-3 py-1 rounded-full bg-emerald-500 text-white font-black text-xs">🆓 FREE</span>` : (c.price !== "" ? `<span class="px-3 py-1 rounded-full bg-amber-400 text-slate-950 font-black text-xs">₹${esc(c.price)}${c.mrp ? ` <s class="opacity-70 text-[10px]">₹${esc(c.mrp)}</s>` : ""}</span>` : "")}
              </div>
            </div>
            <div class="p-4 space-y-3">
              <h2 class="text-base sm:text-lg font-black text-white m-0">${esc(c.title)}</h2>
              ${c.description || c.subtitle ? `<div class="text-slate-200 leading-relaxed">${esc(c.description || c.subtitle)}</div>` : ""}
              <button onclick="StudioV3.openCurrentDetail('${esc(sid)}','${esc(role)}')" class="btn-3d b-green w-full py-3 text-sm">🚀 Open Batch / Classes →</button>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-800">
                ${allMeta.map(([k, v]) => `
                  <div class="row-3d py-2">
                    <div class="text-[9.5px] font-mono font-black text-sky-300 uppercase">${esc(k)}</div>
                    <div class="text-white font-semibold break-all mt-0.5">${esc(v)}</div>
                  </div>`).join("")}
              </div>
            </div>
          </div>
        </div>`;
    }

    ensureStudioAppStyles();
    const istNow = getIstClockParts();

    // 2. INLINE 95% TRANSPARENT OVERLAY VIDEO PLAYER + BORDERLESS PDF VIEWER
    const playerHtml = (activePlayer ? `
      <div class="sa-card p-2.5 space-y-2 text-xs">
        <div class="sa-vid-box">
          <video id="studioVidEl" controls playsinline class="w-full h-full object-contain"></video>
          <div class="sa-vid-overlay">
            <span class="font-black text-[11px] truncate">▶️ ${esc(activePlayer.title)}</span>
            <div class="flex items-center gap-1 shrink-0">
              <button onclick="StudioV3.seekPlayer(-10)">-10s</button>
              <button onclick="StudioV3.seekPlayer(10)">+10s</button>
              <button onclick="StudioV3.closePlayer()">✕</button>
            </div>
          </div>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex gap-1">${[0.75, 1, 1.25, 1.5, 2].map(sp => `<button onclick="StudioV3.setSpeed(${sp})" class="sa-pill">${sp}x</button>`).join("")}</div>
          <div class="flex gap-1.5">
            ${activePlayer.pdfUrl ? `<button onclick="StudioV3.openPdfInApp('${escJs(activePlayer.title)}','${escJs(activePlayer.pdfUrl)}')" class="btn-3d b-amber py-1 px-2.5 text-[10.5px]">📄 PDF</button>` : ""}
            <a href="${esc(activePlayer.rawUrl)}" target="_blank" rel="noopener" class="btn-3d b-blue no-underline py-1 px-2.5 text-[10.5px]">🌐 Link</a>
            <button onclick="StudioV3.copyActivePlayerUrl()" class="btn-3d b-slate py-1 px-2 text-[10.5px]">📋</button>
          </div>
        </div>
      </div>` : "") + (activePdf ? `
      <div class="sa-card overflow-hidden text-xs">
        <div class="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-sky-400/25">
          <b class="truncate text-xs">📄 ${esc(activePdf.title)}</b>
          <div class="flex gap-1.5 shrink-0">
            <button onclick="StudioV3.togglePdfGview()" class="sa-pill">${activePdf.useGview ? "Direct PDF" : "Docs Viewer"}</button>
            <a href="${esc(activePdf.url)}" target="_blank" rel="noopener" class="btn-3d b-blue no-underline py-1 px-2.5 text-[10.5px]">⬇ Download</a>
            <button onclick="StudioV3.closePdfInApp()" class="btn-3d b-rose py-1 px-2 text-[10.5px]">✕</button>
          </div>
        </div>
        <iframe class="sa-pdf-frame" src="${esc(activePdf.useGview ? ("https://docs.google.com/gview?embedded=true&url=" + encodeURIComponent(activePdf.url)) : activePdf.url)}" allowfullscreen></iframe>
      </div>` : "");

    // 3. TOP APP HEADER + BREADCRUMB + API SWITCHER
    const looksLikeCourses = role === "courses_list" || (items.length > 0 && items.some(it => it.thumbnail && (it.price !== "" || it.mrp !== "" || it.validity || it.videoCount)));
    const hasFolders = !looksLikeCourses && items.some(x => x.isFolder);
    const hasVideos = !looksLikeCourses && items.some(x => x.isVideo || x.videoUrl);
    const hasPdfs = !looksLikeCourses && items.some(x => x.isPdf || x.pdfUrl);

    const st = appLiveStats[sid] || { courses: 0, subjects: 0, topics: 0, classes: 0, pdfs: 0 };
    const screenFolderCnt = !looksLikeCourses ? items.filter(x => x.isFolder).length : 0;
    const screenVideoCnt = !looksLikeCourses ? items.filter(x => !x.isFolder && (x.isVideo || x.videoUrl)).length : 0;
    const screenPdfCnt = !looksLikeCourses ? items.filter(x => !x.isFolder && (x.isPdf || x.pdfUrl)).length : 0;

    const headerHtml = `
      <div class="sa-wrap ${appTheme === "dark" ? "sa-dark" : "sa-sky"}">
        <div class="sa-ist-bar">
          <span>🕒 <span id="saIstTime">${esc(istNow.timeStr)}</span></span>
          <div class="flex items-center gap-2">
            <span id="saIstDate">${esc(istNow.dateStr)}</span>
            <button onclick="StudioV3.toggleAppTheme()" class="px-2 py-0.5 rounded-full bg-white/20 text-white font-black text-[10px] border border-white/30 cursor-pointer">${appTheme === "dark" ? "☀️ Sky" : "🌙 Dark"}</button>
          </div>
        </div>
        <div class="p-3 space-y-2.5 text-xs">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="ico-4d g-${esc(id.color || "blue")}" style="width:42px;height:42px;font-size:19px;border-radius:13px;">${esc(id.icon || "🏫")}</div>
            <div class="min-w-0">
              <div class="font-black text-sm truncate">${esc(id.name || s.id)}</div>
              <div class="text-[10.5px] opacity-75 font-bold truncate">${esc(curEp ? `${curEp.name} • ${flowSummaryText(s, curEp)}` : "Batches Portal")}</div>
            </div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            ${appBreadcrumbs.length ? `<button onclick="StudioV3.stepBack('${esc(sid)}')" class="btn-3d b-amber py-1.5 px-2.5 text-[11px]">← Back</button>` : ""}
            ${curEp ? `<button onclick="StudioV3.toggleInlineEdit()" class="btn-3d ${inlineEditOpen ? "b-amber" : "b-purple"} py-1.5 px-2.5 text-[11px]">✏️ Edit API</button>` : ""}
            <button onclick="StudioV3.runTest('${esc(sid)}')" class="btn-3d b-green py-1.5 px-2.5 text-[11px]">🔄 Fetch</button>
          </div>
        </div>

        <!-- REAL COACHING APP LIVE COUNTS STRIP (Courses • Subjects • Topics • Classes • PDFs) -->
        <div class="grid grid-cols-5 gap-1.5 text-center">
          <div class="row-3d py-1.5 px-1 border-blue-500/30"><div class="text-[9px] text-sky-300 font-black">🎓 COURSES</div><div class="text-sm font-black text-white">${st.courses || (looksLikeCourses ? items.length : 0)}</div></div>
          <div class="row-3d py-1.5 px-1 border-indigo-500/30"><div class="text-[9px] text-indigo-300 font-black">📚 SUBJECTS</div><div class="text-sm font-black text-white">${st.subjects || (appBreadcrumbs.length <= 1 ? screenFolderCnt : 0)}</div></div>
          <div class="row-3d py-1.5 px-1 border-purple-500/30"><div class="text-[9px] text-purple-300 font-black">🗂️ TOPICS</div><div class="text-sm font-black text-white">${st.topics || (appBreadcrumbs.length >= 2 ? screenFolderCnt : 0)}</div></div>
          <div class="row-3d py-1.5 px-1 border-emerald-500/30"><div class="text-[9px] text-emerald-300 font-black">🎬 CLASSES</div><div class="text-sm font-black text-white">${screenVideoCnt || st.classes || 0}</div></div>
          <div class="row-3d py-1.5 px-1 border-amber-500/30"><div class="text-[9px] text-amber-300 font-black">📄 PDFs</div><div class="text-sm font-black text-white">${screenPdfCnt || st.pdfs || 0}</div></div>
        </div>

        ${appBreadcrumbs.length ? `
          <div class="flex items-center gap-1.5 flex-wrap text-[10.5px] font-bold bg-[#071022] px-2.5 py-1.5 rounded-xl border border-slate-800">
            <span onclick="StudioV3.jumpCrumb('${esc(sid)}', 0)" class="text-sky-300 cursor-pointer">🏠 Home</span>
            ${appBreadcrumbs.map((bc, bi) => `<span class="text-slate-500">›</span><span onclick="StudioV3.jumpCrumb('${esc(sid)}', ${bi + 1})" class="text-emerald-300 cursor-pointer truncate max-w-[140px]">${esc(bc.label)}</span>`).join("")}
          </div>` : ""}

        <div class="flex gap-1.5 overflow-x-auto pb-0.5">
          ${eps.map(e => `<button onclick="StudioV3.switchAndRun('${esc(sid)}','${esc(e.id)}')" class="chip-3d ${curEp && curEp.id === e.id ? "active" : ""}">${esc(e.name)}</button>`).join("")}
        </div>

        ${items.length ? `
          <div class="flex flex-wrap gap-2 items-center">
            <input type="text" value="${esc(appSearch)}" oninput="StudioV3.setAppSearch(this.value)" placeholder="🔍 Search batches, subjects, topics ya classes..." class="sa-inp flex-1 min-w-[150px]">
            <div class="flex gap-1 overflow-x-auto">
              <button onclick="StudioV3.setAppFilter('all')" class="sa-pill ${appFilter === "all" ? "active" : ""}">All (${items.length})</button>
              ${looksLikeCourses ? `<button onclick="StudioV3.setAppFilter('free')" class="sa-pill ${appFilter === "free" ? "active" : ""}">🆓 Free</button><button onclick="StudioV3.setAppFilter('paid')" class="sa-pill ${appFilter === "paid" ? "active" : ""}">💎 Paid</button>` : ""}
              ${hasFolders ? `<button onclick="StudioV3.setAppFilter('folders')" class="sa-pill ${appFilter === "folders" ? "active" : ""}">📂 Folders (${screenFolderCnt})</button>` : ""}
              ${hasVideos ? `<button onclick="StudioV3.setAppFilter('videos')" class="sa-pill ${appFilter === "videos" ? "active" : ""}">🎬 Classes (${screenVideoCnt})</button>` : ""}
              ${hasPdfs ? `<button onclick="StudioV3.setAppFilter('pdfs')" class="sa-pill ${appFilter === "pdfs" ? "active" : ""}">📄 PDFs (${screenPdfCnt})</button>` : ""}
            </div>
          </div>` : ""}
        </div>
      </div>
      ${flowWarningMsg ? `
        <div class="card-3d border-amber-400/60 bg-amber-950/30 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div class="text-amber-200 font-bold flex-1">⚠️ ${esc(flowWarningMsg)}</div>
          <div class="flex gap-1.5 shrink-0">
            <button onclick="StudioV3.quickAddFolderParam('${esc(sid)}')" class="btn-3d b-green py-1 px-2.5 text-[10.5px]">+ Add {{folder_id}}</button>
            <button onclick="StudioV3.clearFlowWarning()" class="btn-3d b-slate py-1 px-2 text-[10.5px]">✕</button>
          </div>
        </div>` : ""}
      ${renderInlineEndpointEditor(s, curEp)}`;

    // 4. NOT RUN YET
    if (!b) {
      return `
        ${headerHtml}
        <div class="card-3d text-center py-10 space-y-3 border-sky-500/35">
          <div class="text-4xl">🏫</div>
          <div class="font-black text-sm text-white">Ready to Fetch Live Details</div>
          <button onclick="StudioV3.runTest('${esc(sid)}')" class="btn-3d b-green py-2.5 px-5 text-xs">🚀 Fetch Now</button>
        </div>`;
    }

    // 5. CRYSTAL-CLEAR NON-CONFUSING ERROR GUIDE CARD!
    if (!b.ok) {
      const mVars = b.missingVars || [];
      const guide = buildClearErrorGuide(b, s);
      return `
        ${headerHtml}
        <div class="card-3d space-y-3 ${b.preflightBlocked ? "border-amber-500/50" : "border-rose-500/50"} text-xs">
          <div class="flex items-start justify-between gap-2">
            <div>
              <div class="font-black text-sm ${b.preflightBlocked ? "text-amber-300" : "text-rose-400"}">💡 ${esc(guide.title)}</div>
              <div class="text-slate-300 font-semibold mt-0.5">${esc(guide.reason)}</div>
            </div>
            ${!b.preflightBlocked ? `<span class="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-mono text-[10px] font-black shrink-0">HTTP ${esc(b.status_code || 0)}</span>` : ""}
          </div>

          <div class="row-3d space-y-1 border-sky-500/30">
            <div class="font-black text-sky-300 text-[10.5px] uppercase">✅ Fix Karne Ke Simple Steps:</div>
            ${guide.steps.map((stLine, idx) => `<div class="text-slate-200 leading-relaxed"><b>${idx + 1}.</b> ${esc(stLine)}</div>`).join("")}
          </div>

          ${mVars.length ? `
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              ${mVars.map(k => `
                <div>
                  <label class="font-mono font-bold text-amber-300">{{${esc(k)}}}</label>
                  <input type="text" value="${esc(lookupVar(s.variables || {}, k))}" placeholder="Enter ${esc(k)}..." oninput="StudioV3.setVar('${esc(sid)}','${esc(k)}',this.value)" class="inp-3d mt-0.5 font-mono py-1.5 text-xs">
                </div>`).join("")}
            </div>` : ""}

          <div class="flex flex-wrap gap-2">
            ${homeEp && homeEp.id !== b.endpointId ? `<button onclick="StudioV3.switchAndRun('${esc(sid)}','${esc(homeEp.id)}')" class="btn-3d b-green py-2 px-3.5">🎓 Pehle Courses Load Karein</button>` : ""}
            ${(guide.cta === "setup_headers" || guide.cta === "render_or_headers") ? `<button onclick="StudioV3.jumpToSetupHeaders('${esc(sid)}')" class="btn-3d b-amber py-2 px-3.5">⚙️ Setup → Headers/Cookies</button>` : ""}
            ${guide.cta === "edit_api" ? `<button onclick="SlideRouter.open('studio_apis', { serverId: '${esc(sid)}' })" class="btn-3d b-amber py-2 px-3.5">🔗 Edit API Path</button>` : ""}
            <button onclick="StudioV3.runTest('${esc(sid)}')" class="btn-3d b-blue py-2 px-3.5">🔁 Retry</button>
            ${!b.preflightBlocked && execMode !== "render" ? `<button onclick="StudioV3.retryViaRender('${esc(sid)}')" class="btn-3d b-purple py-2 px-3.5">🐍 Try via Render</button>` : ""}
            ${guide.cta === "cf_or_render" ? `<button onclick="StudioV3.setExecMode('cf_edge'); StudioV3.runTest('${esc(sid)}');" class="btn-3d b-cyan py-2 px-3.5">☁️ Try CF Edge</button>` : ""}
            <button onclick="StudioV3.setViewMode('raw')" class="btn-3d b-slate py-2 px-3.5">🧠 Raw & Admin Help</button>
          </div>
        </div>`;
    }

    // 6. FILTERED ITEMS (Auto-reset filter if no subfolders exist so videos/PDFs NEVER hide!)
    let filtered = items.filter(it => {
      if (appSearch && !`${it.title} ${it.subtitle} ${it.description} ${it.teacher} ${it.category} ${it.id}`.toLowerCase().includes(appSearch)) return false;
      if (appFilter === "free") return it.isFree;
      if (appFilter === "paid") return !it.isFree && Number(it.price || 0) > 0;
      if (appFilter === "folders") return it.isFolder;
      if (appFilter === "videos") return it.isVideo || Boolean(it.videoUrl);
      if (appFilter === "pdfs") return it.isPdf || Boolean(it.pdfUrl);
      return true;
    });
    if (!filtered.length && items.length && appFilter !== "all" && !appSearch) {
      appFilter = "all";
      filtered = items.slice();
    }

    // 7. SHOW WHATEVER DATA CAME (Videos/PDFs/Single Object/Fields) — ONLY SHOW EMPTY IF TRULY NOTHING CAME!
    if (!filtered.length) {
      const rec = b.singleItem;
      const vid = (b.harvested && b.harvested.video_url) || (rec && rec.videoUrl) || "";
      const pdf = (b.harvested && b.harvested.pdf_url) || (rec && rec.pdfUrl) || "";
      const kvs = rec ? Object.entries(rec.allFields || {}).slice(0, 24) : [];
      const hasRealSingleData = Boolean(vid || pdf || kvs.length > 0);

      if (!hasRealSingleData && (b.isEmptySubfolder || (Array.isArray(b.items) && b.items.length === 0))) {
        return `
          ${headerHtml}
          ${playerHtml}
          <div class="card-3d text-center py-10 space-y-3 border-sky-500/35 text-xs">
            <div class="text-4xl">📂</div>
            <div class="font-black text-sm text-white">Is Folder Mein Abhi Koi Item Nahi Hai</div>
            <div class="text-slate-400">Server ne 0 items bheje hain — exact server reply dekhne ke liye Raw tab check kar sakte hain.</div>
            <div class="flex justify-center gap-2">
              ${appBreadcrumbs.length ? `<button onclick="StudioV3.stepBack('${esc(sid)}')" class="btn-3d b-amber py-2 px-4">← Back to Parent Folder</button>` : ""}
              <button onclick="StudioV3.runTest('${esc(sid)}')" class="btn-3d b-blue py-2 px-4">🔄 Reload</button>
              <button onclick="StudioV3.setViewMode('raw')" class="btn-3d b-slate py-2 px-4">🔧 Raw</button>
            </div>
          </div>`;
      }
      return `
        ${headerHtml}
        ${playerHtml}
        <div class="card-3d space-y-3 border-emerald-500/40 text-xs">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-black text-[10px]">🟢 200 OK • ${esc(b.latency_ms)}ms</span>
              <div class="font-black text-base text-white mt-1">${esc((rec && rec.title) || b.endpointName)}</div>
            </div>
            <div class="flex gap-2">
              ${vid ? `<button onclick="StudioV3.playVideo('${escJs(sid)}','${escJs((rec && rec.title) || "Class")}','${escJs(vid)}','${escJs(pdf)}')" class="btn-3d b-green py-2 px-4">▶️ Watch Video</button>` : ""}
              ${pdf ? `<a href="${esc(pdf)}" target="_blank" rel="noopener" class="btn-3d b-amber no-underline py-2 px-4">📄 Open PDF</a>` : ""}
            </div>
          </div>
          ${kvs.length ? `
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              ${kvs.map(([k, v]) => `<div class="row-3d py-2"><div class="text-[9.5px] font-mono font-black text-sky-300 uppercase">${esc(k)}</div><div class="text-white font-bold break-all mt-0.5">${esc(v)}</div></div>`).join("")}
            </div>` : `<div class="row-3d text-slate-300">Koi list item nahi mila — details ke liye <b>🔧 Raw</b> tab dekhein.</div>`}
        </div>`;
    }

    // Index-based rendering so titles with quotes (') NEVER crash onclick!
    const idxOf = (it) => items.indexOf(it);

    // 8A. COURSES STORE GRID
    if (looksLikeCourses) {
      return `
        ${headerHtml}
        ${playerHtml}
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          ${filtered.map((it, i) => {
            const ri = idxOf(it);
            const priceTag = it.isFree
              ? `<span class="px-2.5 py-0.5 rounded-full bg-emerald-500 text-white font-black text-[10.5px]">🆓 FREE</span>`
              : (it.price !== "" ? `<span class="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 font-black text-[11px]">₹${esc(it.price)}${it.mrp ? ` <s class="opacity-70 text-[9.5px]">₹${esc(it.mrp)}</s>` : ""}</span>` : "");
            return `
              <div class="rounded-2xl overflow-hidden bg-gradient-to-b from-[#162850] to-[#0a142a] border border-sky-400/30 shadow-[0_6px_0_#040915] flex flex-col">
                <div onclick="StudioV3.detailIdx(${ri})" class="cursor-pointer relative aspect-video w-full overflow-hidden ${it.thumbnail ? "bg-[#050b18]" : GRADS[i % GRADS.length]} flex items-center justify-center">
                  ${it.thumbnail ? `<img src="${esc(it.thumbnail)}" loading="lazy" class="w-full h-full object-cover" onerror="this.style.display='none'">` : `<div class="text-4xl">🎓</div>`}
                  <div class="absolute top-2 left-2 flex gap-1">${it.category ? `<span class="px-2 py-0.5 rounded-full bg-slate-950/85 text-sky-300 font-black text-[9.5px]">${esc(it.category)}</span>` : ""}${it.discount ? `<span class="px-2 py-0.5 rounded-full bg-rose-600 text-white font-black text-[9.5px]">${esc(it.discount)}</span>` : ""}</div>
                  <div class="absolute top-2 right-2">${priceTag}</div>
                </div>
                <div class="p-3 flex-1 flex flex-col justify-between gap-2 text-xs">
                  <div class="space-y-1">
                    <div onclick="StudioV3.detailIdx(${ri})" class="cursor-pointer font-black text-sm text-white leading-snug">${esc(it.title)}</div>
                    ${it.subtitle || it.description ? `<div class="text-[11px] text-slate-300 line-clamp-2">${esc(it.subtitle || it.description)}</div>` : ""}
                    <div class="flex flex-wrap gap-1.5 text-[10px] font-bold">
                      <span class="px-2 py-0.5 rounded bg-slate-900 text-sky-300 font-mono">#${esc(it.id)}</span>
                      ${it.teacher ? `<span class="px-2 py-0.5 rounded bg-slate-900 text-indigo-300">👨‍🏫 ${esc(it.teacher)}</span>` : ""}
                      ${it.validity ? `<span class="px-2 py-0.5 rounded bg-slate-900 text-emerald-300">⏳ ${esc(it.validity)}</span>` : ""}
                      ${it.videoCount ? `<span class="px-2 py-0.5 rounded bg-slate-900 text-amber-300">🎬 ${esc(it.videoCount)}</span>` : ""}
                    </div>
                  </div>
                  <div class="flex gap-2 pt-1">
                    <button onclick="StudioV3.openIdx('${escJs(sid)}','courses_list',${ri})" class="btn-3d b-blue flex-1 py-2 text-xs">📚 Open Batch →</button>
                    <button onclick="StudioV3.detailIdx(${ri})" class="btn-3d b-purple py-2 px-3 text-xs">👁️</button>
                  </div>
                </div>
              </div>`;
          }).join("")}
        </div>`;
    }

    // 8B. MIXED FOLDERS + VIDEOS + PDFs CLASSROOM (60 FPS Chunked for 500+ Subfolders!)
    const visibleSlice = filtered.slice(0, appRenderLimit);
    const remainingCnt = Math.max(0, filtered.length - visibleSlice.length);
    const fList = visibleSlice.filter(x => x.isFolder);
    const mList = visibleSlice.filter(x => !x.isFolder && (x.isVideo || x.isPdf || x.videoUrl || x.pdfUrl));
    const oList = visibleSlice.filter(x => !x.isFolder && !x.isVideo && !x.isPdf && !x.videoUrl && !x.pdfUrl);

    return `
      ${headerHtml}
      ${playerHtml}

      ${fList.length ? `
        <div class="space-y-2">
          <div class="font-black text-xs text-sky-300 uppercase">${role === "subjects_list" ? "📚 Subjects" : (role === "topics_list" ? "🗂️ Topics" : "📂 Folders / Topics")} (${fList.length})</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            ${fList.map((it, i) => {
              const ri = idxOf(it);
              return `
                <div onclick="StudioV3.openIdx('${escJs(sid)}','${escJs(role)}',${ri})" class="card-3d cursor-pointer flex items-center gap-3 hover:border-sky-400 text-xs">
                  ${it.thumbnail ? `<img src="${esc(it.thumbnail)}" class="w-11 h-11 rounded-xl object-cover shrink-0">` : `<div class="ico-4d ${GRADS[i % GRADS.length]}" style="width:44px;height:44px;font-size:20px;border-radius:13px;">📂</div>`}
                  <div class="min-w-0 flex-1">
                    <div class="font-black text-sm text-white truncate">${esc(it.title)}</div>
                    <div class="text-[10.5px] text-sky-300 font-bold">${it.count !== "" ? `${esc(it.count)} Items • ` : ""}#${esc(it.id)}</div>
                  </div>
                  <span class="btn-3d b-blue py-1.5 px-2.5 text-[11px] shrink-0">→</span>
                </div>`;
            }).join("")}
          </div>
        </div>` : ""}

      ${mList.length ? `
        <div class="space-y-2">
          <div class="font-black text-xs text-emerald-300 uppercase">🎬 Classes & PDFs (${mList.length})</div>
          <div class="space-y-2">
            ${mList.map((it, i) => {
              const ri = idxOf(it);
              return `
                <div class="card-3d flex flex-wrap sm:flex-nowrap items-center gap-3 border-sky-500/35 text-xs">
                  <div class="relative w-24 h-14 rounded-xl overflow-hidden bg-[#060d1f] border border-slate-700 shrink-0 flex items-center justify-center">
                    ${it.thumbnail ? `<img src="${esc(it.thumbnail)}" class="w-full h-full object-cover" onerror="this.style.display='none'">` : `<span class="text-2xl">${it.isPdf && !it.isVideo ? "📄" : "🎬"}</span>`}
                    <span class="absolute bottom-1 right-1 px-1 rounded bg-black/80 text-[9px] font-black text-white">${it.duration ? esc(it.duration) : `#${i + 1}`}</span>
                  </div>
                  <div class="min-w-0 flex-1">
                    <div class="font-black text-sm text-white leading-snug">${esc(it.title)}</div>
                    <div class="text-[10.5px] text-slate-400 font-bold mt-0.5">${it.teacher ? `👨‍🏫 ${esc(it.teacher)} • ` : ""}${it.date ? `${esc(it.date)} • ` : ""}#${esc(it.id)}</div>
                  </div>
                  <div class="flex gap-1.5 w-full sm:w-auto shrink-0">
                    ${it.videoUrl
                      ? `<button onclick="StudioV3.playIdx('${escJs(sid)}',${ri})" class="btn-3d b-green flex-1 sm:flex-none py-2 px-3 text-[11px]">▶️ Watch</button>`
                      : (it.isVideo ? `<button onclick="StudioV3.openIdx('${escJs(sid)}','content_list',${ri})" class="btn-3d b-green flex-1 sm:flex-none py-2 px-3 text-[11px]">▶️ Play</button>` : "")}
                    ${it.pdfUrl
                      ? `<button onclick="StudioV3.pdfIdx(${ri})" class="btn-3d b-amber flex-1 sm:flex-none py-2 px-3 text-[11px]">📄 PDF</button>`
                      : (it.isPdf ? `<button onclick="StudioV3.openIdx('${escJs(sid)}','content_list',${ri})" class="btn-3d b-amber flex-1 sm:flex-none py-2 px-3 text-[11px]">📄 Open PDF</button>` : "")}
                    <button onclick="StudioV3.detailIdx(${ri})" class="btn-3d b-slate py-2 px-2.5 text-[11px]">👁️</button>
                  </div>
                </div>`;
            }).join("")}
          </div>
        </div>` : ""}

      ${oList.length ? `
        <div class="space-y-2">
          <div class="font-black text-xs text-indigo-300 uppercase">📦 Content / Items (${oList.length})</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          ${oList.map((it, i) => {
            const ri = idxOf(it);
            return `
              <div class="card-3d flex items-center justify-between gap-2 text-xs">
                <div class="min-w-0">
                  <div class="font-black text-sm text-white truncate">${esc(it.title)}</div>
                  <div class="text-[10.5px] font-mono text-sky-300">#${esc(it.id)}${it.price !== "" ? ` • ₹${esc(it.price)}` : ""}</div>
                </div>
                <div class="flex gap-1.5 shrink-0">
                  <button onclick="StudioV3.openIdx('${escJs(sid)}','${escJs(role)}',${ri})" class="btn-3d b-blue py-1.5 px-3 text-[11px]">Open</button>
                  <button onclick="StudioV3.detailIdx(${ri})" class="btn-3d b-purple py-1.5 px-2.5 text-[11px]">👁️</button>
                </div>
              </div>`;
          }).join("")}
          </div>
        </div>` : ""}

      ${remainingCnt > 0 ? `
        <div class="flex justify-center gap-2 pt-2">
          <button onclick="StudioV3.loadMoreAppItems()" class="btn-3d b-blue py-2 px-4 text-xs">➕ Load More (${remainingCnt} left)</button>
          <button onclick="StudioV3.showAllAppItems()" class="btn-3d b-slate py-2 px-4 text-xs">Show All (${filtered.length})</button>
        </div>` : ""}
    `;
  }

  // ==================== PUBLIC CONTROLLER (window.StudioV3) ====================
  window.StudioV3 = {
    setFilter(f) { listFilter = f; window.SlideRouter.refresh(); },
    setSearch(q) { listSearch = String(q || "").trim().toLowerCase(); window.SlideRouter.refresh(); },
    setSetupTab(t) { setupTab = t; window.SlideRouter.refresh(); },
    setViewMode(m) { viewMode = m; window.SlideRouter.refresh(); },
    setExecMode(m) { execMode = m; window.SlideRouter.refresh(); },
    setAppSearch(q) { appSearch = String(q || "").trim().toLowerCase(); window.SlideRouter.refresh(); },
    setAppFilter(f) { appFilter = f; window.SlideRouter.refresh(); },

    createNew() {
      const s = makeCleanTemplate("");
      servers.unshift(s);
      activeServerId = s.id;
      selectedEpId = "";
      detailsMode = "edit";
      detailsEditTab = "identity";
      quietCloudSync(s.id);
      window.OwnerUI.toast("➕ Blank Server Created (0 Dummy Data)! Details fill karein ya JSON upload karein.", "success");
      window.SlideRouter.open("studio_details_edit", { serverId: s.id });
    },

    openDetailsEdit(sid, mode = "view", tab = "identity") {
      const s = findServer(sid);
      if (!s) return;
      activeServerId = s.id;
      detailsMode = mode;
      detailsEditTab = tab;
      detailsSearch = "";
      window.SlideRouter.open("studio_details_edit", { serverId: s.id });
    },

    setDetailsMode(m) { detailsMode = m; window.SlideRouter.refresh(); },
    setDetailsTab(t) { detailsMode = "edit"; detailsEditTab = t; window.SlideRouter.refresh(); },
    setDetailsSearch(q) { detailsSearch = String(q || "").trim().toLowerCase(); window.SlideRouter.refresh(); },

    // Live 0ms Setter for ANY nested A-to-Z path (e.g. "identity.name", "server.aesKey", "fieldMapping.course.thumbnail")
    setPathVal(sid, dotPath, val, isNum = false) {
      const s = findServer(sid);
      if (!s || !dotPath) return;
      const parts = dotPath.split(".");
      let cur = s;
      for (let i = 0; i < parts.length - 1; i++) {
        if (!cur[parts[i]] || typeof cur[parts[i]] !== "object") cur[parts[i]] = {};
        cur = cur[parts[i]];
      }
      cur[parts[parts.length - 1]] = isNum ? (Number(val) || 0) : val;
      if (dotPath === "server.hlsProxyUrl") s.mediaAndPlayer.hlsProxyUrl = val;
      if (dotPath === "mediaAndPlayer.hlsProxyUrl") s.server.hlsProxyUrl = val;
      s.updated_at = nowIst();
      quietCloudSync(sid);
    },

    setPathCsv(sid, dotPath, csvText) {
      const arr = String(csvText || "").split(",").map(x => x.trim()).filter(Boolean);
      this.setPathVal(sid, dotPath, arr, false);
    },

    addCustomField(sid) {
      const s = findServer(sid);
      const k = (document.getElementById("dtCfK")?.value || "").trim();
      const v = (document.getElementById("dtCfV")?.value || "").trim();
      if (!s || !k) return window.OwnerUI.toast("Custom Field Key daalein!", "warning");
      s.additionalDetails.customFields[k] = v;
      s.updated_at = nowIst();
      quietCloudSync(sid);
      window.OwnerUI.toast(`✅ Added Custom Field "${k}"`, "success");
      window.SlideRouter.refresh();
    },

    setCustomField(sid, k, v) {
      const s = findServer(sid);
      if (!s) return;
      s.additionalDetails.customFields[k] = v;
      s.updated_at = nowIst();
      quietCloudSync(sid);
    },

    delCustomField(sid, k) {
      const s = findServer(sid);
      if (!s || !s.additionalDetails || !s.additionalDetails.customFields) return;
      delete s.additionalDetails.customFields[k];
      s.updated_at = nowIst();
      quietCloudSync(sid);
      window.SlideRouter.refresh();
    },

    formatLiveJsonBox() {
      const el = document.getElementById("dtRawJsonBox");
      if (!el) return;
      try {
        el.value = JSON.stringify(JSON.parse(el.value), null, 2);
        window.OwnerUI.toast("✨ JSON Formatted!", "success");
      } catch (e) {
        window.OwnerUI.toast(`❌ JSON Syntax Error: ${e.message}`, "error");
      }
    },

    loadEmptyIntoJsonBox() {
      const el = document.getElementById("dtRawJsonBox");
      if (!el) return;
      el.value = JSON.stringify(makeEmptyAtoZFormat(), null, 2);
      window.OwnerUI.toast("🧹 Loaded 100% Empty A-to-Z Schema (Apply dabaa kar save karein)", "info");
    },

    applyLiveJsonBox(sid) {
      const el = document.getElementById("dtRawJsonBox");
      if (!el) return;
      try {
        const parsed = JSON.parse(el.value);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Root JSON object hona chahiye");
        const idx = servers.findIndex(x => String(x.id) === String(sid));
        const normalized = normalizeServer({ ...parsed, id: sid, updated_at: nowIst() });
        if (idx >= 0) servers[idx] = normalized;
        else servers.unshift(normalized);
        quietCloudSync(sid);
        window.OwnerUI.toast("✅ Full A-to-Z JSON Applied & Saved!", "success");
        window.SlideRouter.refresh();
      } catch (e) {
        window.OwnerUI.toast(`❌ Invalid JSON: ${e.message}`, "error");
      }
    },

    openHub(sid) {
      const s = findServer(sid);
      if (!s) return;
      activeServerId = s.id;
      const home = getHomeEp(s);
      selectedEpId = home ? home.id : "";
      window.SlideRouter.open("studio_hub", { serverId: s.id });
    },

    openAppView(sid, epId = "") {
      const s = findServer(sid);
      if (!s) return;
      activeServerId = s.id;
      appBreadcrumbs = [];
      folderTrail = [];
      appRenderLimit = 60;
      courseDetailItem = null;
      activePlayer = null;
      activePdf = null;
      appSearch = "";
      appFilter = "all";
      viewMode = "app";
      inlineEditOpen = false;
      flowWarningMsg = "";
      const target = (epId && (s.endpoints || []).find(e => e.id === epId)) || getHomeEp(s);
      selectedEpId = target ? target.id : "";
      lastBundle = null;
      window.SlideRouter.open("studio_app_test", { serverId: s.id });
    },

    async syncCloud() {
      if (!window.OwnerAPI.getOwnerKey()) {
        const k = prompt("Render wala OWNER_MASTER_KEY daalein:");
        if (!k || !k.trim()) return;
        window.OwnerAPI.setOwnerKey(k.trim());
      }
      window.OwnerUI.toast("☁️ Syncing with MongoDB...", "info");
      let ok = 0;
      for (const s of servers) {
        const r = await window.OwnerAPI.coreApi("/api/studio/servers", "POST", s);
        if (r.ok) ok++;
      }
      syncMeta.dirtyIds = [];
      syncMeta.lastCloudSync = nowIst();
      persist();
      window.OwnerAPI.fetchLiveStats();
      window.OwnerUI.toast(`🟢 ${ok}/${servers.length} Synced!`, "success");
      window.SlideRouter.refresh();
    },

    async pullCloud() {
      if (!window.OwnerAPI.getOwnerKey()) {
        const k = prompt("Render wala OWNER_MASTER_KEY daalein:");
        if (!k || !k.trim()) return;
        window.OwnerAPI.setOwnerKey(k.trim());
      }
      pulledOnce = false;
      await pullCloudOnce();
      window.OwnerUI.toast(`✅ Loaded ${servers.length} Servers`, "success");
    },

    // ---- SETUP HANDLERS (AUTO-SAVE 0ms) ----
    updateBase(sid) {
      const s = findServer(sid);
      if (!s) return;
      s.identity = {
        ...s.identity,
        name: (document.getElementById("sName")?.value || "").trim() || "Coaching",
        slug: (document.getElementById("sSlug")?.value || "").trim().toLowerCase(),
        category: (document.getElementById("sCat")?.value || "Coaching").trim(),
        icon: (document.getElementById("sIcon")?.value || "🏫").trim() || "🏫",
        color: document.getElementById("sColor")?.value || "blue",
        portalUrl: (document.getElementById("sPortal")?.value || "").trim()
      };
      s.server = {
        ...s.server,
        baseUrl: (document.getElementById("sBase")?.value || "").trim(),
        apiPrefix: (document.getElementById("sPref")?.value || "").trim(),
        proxyWorkerUrl: (document.getElementById("sProxy")?.value || "").trim(),
        hlsProxyUrl: (document.getElementById("sHlsProxy")?.value || "").trim(),
        timeoutMs: Math.max(2000, Number(document.getElementById("sTime")?.value || 12000))
      };
      s.updated_at = nowIst();
      quietCloudSync(sid);
    },

    setVar(sid, key, val) {
      const s = findServer(sid);
      if (!s) return;
      s.variables = { ...(s.variables || {}), [key]: val };
      quietCloudSync(sid);
    },

    addVar(sid) {
      const s = findServer(sid);
      const k = (document.getElementById("nVarK")?.value || "").trim();
      const v = (document.getElementById("nVarV")?.value || "").trim();
      if (!s || !k) return window.OwnerUI.toast("Variable name daalein", "warning");
      s.variables = { ...(s.variables || {}), [k]: v };
      quietCloudSync(sid);
      window.SlideRouter.refresh();
    },

    delVar(sid, k) {
      const s = findServer(sid);
      if (s && s.variables) { delete s.variables[k]; quietCloudSync(sid); window.SlideRouter.refresh(); }
    },

    addHdr(sid, pk = "", pv = "") {
      const s = findServer(sid);
      const key = (pk || document.getElementById("nHdrK")?.value || "").trim();
      const value = (pv || document.getElementById("nHdrV")?.value || "").trim();
      if (!s || !key) return window.OwnerUI.toast("Header Key daalein", "warning");
      s.headers.push({ key, value, enabled: true });
      quietCloudSync(sid);
      window.SlideRouter.refresh();
    },
    editHdr(i) { editHdrIdx = i; window.SlideRouter.refresh(); },
    saveHdr(sid, i) {
      const s = findServer(sid);
      if (!s || !s.headers[i]) return;
      s.headers[i] = { ...s.headers[i], key: (document.getElementById(`eHK_${i}`)?.value || "").trim(), value: (document.getElementById(`eHV_${i}`)?.value || "").trim() };
      editHdrIdx = -1;
      quietCloudSync(sid);
      window.SlideRouter.refresh();
    },
    toggleHdr(sid, i) { const s = findServer(sid); if (s && s.headers[i]) { s.headers[i].enabled = s.headers[i].enabled === false; quietCloudSync(sid); window.SlideRouter.refresh(); } },
    delHdr(sid, i) { const s = findServer(sid); if (s) { s.headers.splice(i, 1); editHdrIdx = -1; quietCloudSync(sid); window.SlideRouter.refresh(); } },

    clearAllHdrs(sid) {
      const s = findServer(sid);
      if (!s) return;
      s.headers = [];
      editHdrIdx = -1;
      quietCloudSync(sid);
      window.OwnerUI.toast("🗑 All Headers Cleared", "info");
      window.SlideRouter.refresh();
    },

    // BULK PASTE HEADERS AUTO-SPLITTER (Raw HTTP, DevTools, JSON, OR cURL!)
    splitRawHdrs(sid) {
      const s = findServer(sid);
      const raw = (document.getElementById("rawHdrInp")?.value || "").trim();
      if (!s || !raw) return window.OwnerUI.toast("Headers ya cURL paste karein!", "warning");

      const SKIP_KEYS = new Set(["host", "content-length", "accept-encoding", "connection", "transfer-encoding", "keep-alive", "upgrade-insecure-requests"]);
      const parsedPairs = [];
      let extractedCookieStr = "";

      // Mode A: JSON object pasted directly
      if (raw.startsWith("{") && raw.endsWith("}")) {
        try {
          const obj = JSON.parse(raw);
          if (obj && typeof obj === "object" && !Array.isArray(obj)) {
            Object.entries(obj).forEach(([k, v]) => {
              if (k && v !== undefined && v !== null) parsedPairs.push([String(k).trim(), String(v).trim()]);
            });
          }
        } catch {}
      }

      // Mode B: cURL command pasted directly (-H '...' and -b '...')
      if (!parsedPairs.length && /^curl\s+/i.test(raw)) {
        const hRe = /(?:-H|--header)\s+(?:'([^']+)'|"([^"]+)")/g;
        let m;
        while ((m = hRe.exec(raw)) !== null) {
          const line = m[1] || m[2] || "";
          const idx = line.indexOf(":");
          if (idx > 0) parsedPairs.push([line.slice(0, idx).trim(), line.slice(idx + 1).trim()]);
        }
        const bRe = /(?:-b|--cookie)\s+(?:'([^']+)'|"([^"]+)")/g;
        let bm;
        while ((bm = bRe.exec(raw)) !== null) {
          const cval = (bm[1] || bm[2] || "").trim();
          if (cval) extractedCookieStr += (extractedCookieStr ? "; " : "") + cval;
        }
      }

      // Mode C: Standard raw HTTP / Chrome DevTools lines (Key: Value OR alternating lines)
      if (!parsedPairs.length) {
        const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          if (/^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\s+\S+\s+HTTP\//i.test(line)) continue;
          if (line.startsWith(":")) {
            if (!line.slice(1).includes(":") && i + 1 < lines.length) i++;
            continue;
          }
          const colon = line.indexOf(":");
          if (colon > 0) {
            const k = line.slice(0, colon).trim();
            let v = line.slice(colon + 1).trim();
            if (!v && i + 1 < lines.length && !lines[i + 1].includes(":")) {
              v = lines[i + 1].trim();
              i++;
            }
            if (k && v) parsedPairs.push([k, v]);
          } else if (i + 1 < lines.length) {
            const k = line;
            const v = lines[i + 1].trim();
            if (/^[A-Za-z0-9-]+$/.test(k) && v) {
              parsedPairs.push([k, v]);
              i++;
            }
          }
        }
      }

      if (!parsedPairs.length && !extractedCookieStr) {
        return window.OwnerUI.toast("❌ Valid Headers nahi mile (Format: Key: Value per line)", "error");
      }

      let hdrAdded = 0;
      let ckAdded = 0;

      for (const [rawK, rawV] of parsedPairs) {
        const kl = rawK.toLowerCase();
        if (rawK.startsWith(":") || SKIP_KEYS.has(kl)) continue;
        if (kl === "cookie") {
          extractedCookieStr += (extractedCookieStr ? "; " : "") + rawV;
          continue;
        }
        const existIdx = s.headers.findIndex(h => String(h.key || "").toLowerCase() === kl);
        if (existIdx >= 0) {
          s.headers[existIdx] = { ...s.headers[existIdx], key: rawK, value: rawV, enabled: true };
        } else {
          s.headers.push({ key: rawK, value: rawV, enabled: true });
        }
        hdrAdded++;
      }

      if (extractedCookieStr) {
        const cm = new Map((s.cookies || []).map(c => [c.name, c]));
        extractedCookieStr.replace(/^Cookie:\s*/i, "").split(";").forEach(seg => {
          const eq = seg.indexOf("=");
          if (eq > 0) {
            const cn = seg.slice(0, eq).trim();
            const cv = seg.slice(eq + 1).trim();
            if (cn) { cm.set(cn, { name: cn, value: cv, enabled: true }); ckAdded++; }
          }
        });
        s.cookies = Array.from(cm.values());
      }

      quietCloudSync(sid);
      const msg = ckAdded
        ? `⚡ Auto-Split: ${hdrAdded} Headers + ${ckAdded} Cookies Saved!`
        : `⚡ Auto-Split: ${hdrAdded} Headers Saved!`;
      window.OwnerUI.toast(msg, "success");
      window.SlideRouter.refresh();
    },

    addCk(sid) {
      const s = findServer(sid);
      const name = (document.getElementById("nCkN")?.value || "").trim();
      const value = (document.getElementById("nCkV")?.value || "").trim();
      if (!s || !name) return window.OwnerUI.toast("Cookie Name daalein", "warning");
      s.cookies.push({ name, value, enabled: true });
      quietCloudSync(sid);
      window.SlideRouter.refresh();
    },
    splitRawCk(sid) {
      const s = findServer(sid);
      const raw = (document.getElementById("rawCkInp")?.value || "").trim();
      if (!s || !raw) return;
      const m = new Map(s.cookies.map(c => [c.name, c]));
      let cnt = 0;
      raw.replace(/^Cookie:\s*/i, "").split(";").forEach(p => {
        const eq = p.indexOf("=");
        if (eq > 0) {
          const n = p.slice(0, eq).trim();
          const v = p.slice(eq + 1).trim();
          if (n) { m.set(n, { name: n, value: v, enabled: true }); cnt++; }
        }
      });
      s.cookies = Array.from(m.values());
      quietCloudSync(sid);
      window.OwnerUI.toast(`🍪 ${cnt} Cookies Saved!`, "success");
      window.SlideRouter.refresh();
    },
    editCk(i) { editCkIdx = i; window.SlideRouter.refresh(); },
    saveCk(sid, i) {
      const s = findServer(sid);
      if (!s || !s.cookies[i]) return;
      s.cookies[i] = { ...s.cookies[i], name: (document.getElementById(`eCN_${i}`)?.value || "").trim(), value: (document.getElementById(`eCV_${i}`)?.value || "").trim() };
      editCkIdx = -1;
      quietCloudSync(sid);
      window.SlideRouter.refresh();
    },
    toggleCk(sid, i) { const s = findServer(sid); if (s && s.cookies[i]) { s.cookies[i].enabled = s.cookies[i].enabled === false; quietCloudSync(sid); window.SlideRouter.refresh(); } },
    delCk(sid, i) { const s = findServer(sid); if (s) { s.cookies.splice(i, 1); editCkIdx = -1; quietCloudSync(sid); window.SlideRouter.refresh(); } },

    // ---- ENDPOINTS HANDLERS ----
    saveEp(sid, existingId = "") {
      const s = findServer(sid);
      if (!s) return;
      const g = (a, b) => (document.getElementById(existingId ? a : b)?.value || "").trim();
      const name = g("edEpN", "nEpN");
      const method = g("edEpM", "nEpM") || "GET";
      const path = g("edEpP", "nEpP");
      const role = g("edEpR", "nEpR") || "custom";
      const rootPath = g("edEpRt", "nEpRt") || "";
      const bodyRaw = g("edEpB", "nEpB");
      if (!name || !path) return window.OwnerUI.toast("API Name aur Path daalein!", "warning");

      let body = null;
      if (bodyRaw) { try { body = JSON.parse(bodyRaw); } catch { body = bodyRaw; } }

      const nextEndpointId = g("edEpNext", "nEpNext") || "__auto__";
      const passVar = g("edEpPass", "nEpPass") || "__auto__";
      const ep = {
        id: existingId || ("ep_" + Date.now().toString(36).slice(-5)),
        name, method, path: path.startsWith("/") || /^https?:\/\//i.test(path) ? path : `/${path}`,
        role: role && role !== "custom" ? role : inferRole({ name, path, role }),
        body, rootPath, nextEndpointId, passVar
      };
      if (existingId) {
        s.endpoints = s.endpoints.map(x => x.id === existingId ? { ...x, ...ep } : x);
        editEpId = "";
      } else {
        s.endpoints.push(ep);
        selectedEpId = ep.id;
      }
      quietCloudSync(sid);
      window.OwnerUI.toast(`✅ "${name}" Saved!`, "success");
      window.SlideRouter.refresh();
    },
    startEditEp(id) { editEpId = id; window.SlideRouter.refresh(); },
    moveEp(sid, idx, dir) {
      const s = findServer(sid);
      const nxt = idx + dir;
      if (!s || nxt < 0 || nxt >= s.endpoints.length) return;
      [s.endpoints[idx], s.endpoints[nxt]] = [s.endpoints[nxt], s.endpoints[idx]];
      quietCloudSync(sid);
      window.SlideRouter.refresh();
    },
    delEp(sid, id) {
      const s = findServer(sid);
      if (!s) return;
      s.endpoints = s.endpoints.filter(x => x.id !== id);
      if (selectedEpId === id) selectedEpId = (s.endpoints[0] || {}).id || "";
      editEpId = "";
      quietCloudSync(sid);
      window.SlideRouter.refresh();
    },

    // ---- APP VIEW & TEST HANDLERS ----
    async runTest(sid, overrideVars = null) {
      const s = findServer(sid);
      if (!s) return;
      const ep = (s.endpoints || []).find(e => e.id === selectedEpId) || getHomeEp(s);
      if (!ep) return window.OwnerUI.toast("Pehle Folder 2 (APIs) mein endpoint add karein!", "warning");
      window.OwnerUI.toast(`⚡ Fetching ${ep.name}...`, "info");
      lastBundle = await executeApi(s, ep, overrideVars || {}, execMode);
      const hKeys = Object.keys(lastBundle.harvested || {});
      if (lastBundle.ok && hKeys.length) window.OwnerUI.toast(`✅ Auto-Fetched: ${hKeys.join(", ")}`, "success");
      window.SlideRouter.refresh();
    },

    async retryViaRender(sid) {
      execMode = "render";
      await this.runTest(sid);
    },

    async switchAndRun(sid, epId) {
      selectedEpId = epId;
      courseDetailItem = null;
      activePlayer = null;
      appSearch = "";
      appFilter = "all";
      await this.runTest(sid);
    },

    // Safe index-based wrappers (zero quote/apostrophe crashes!)
    detailIdx(idx) {
      const it = renderedItemsCache[idx];
      if (!it) return;
      courseDetailItem = it;
      window.SlideRouter.refresh();
    },
    playIdx(sid, idx) {
      const it = renderedItemsCache[idx];
      if (!it || !it.videoUrl) return;
      this.playVideo(sid, it.title || "Class", it.videoUrl, it.pdfUrl || "");
    },
    openIdx(sid, curRole, idx) {
      const it = renderedItemsCache[idx];
      if (!it) return;
      return this.openItemObj(sid, curRole, it);
    },
    openCurrentDetail(sid, curRole) {
      if (!courseDetailItem) return;
      const it = courseDetailItem;
      return this.openItemObj(sid, curRole, it);
    },
    copyActivePlayerUrl() {
      if (activePlayer && activePlayer.rawUrl) this.copyText(activePlayer.rawUrl, "Video Link Copied");
    },

    // Inline Quick Endpoint & Flow Editor Handlers (Inside App View!)
    toggleInlineEdit() {
      inlineEditOpen = !inlineEditOpen;
      window.SlideRouter.refresh();
    },
    clearFlowWarning() {
      flowWarningMsg = "";
      window.SlideRouter.refresh();
    },
    setVarLive(sid, key, val) {
      const s = findServer(sid);
      if (!s) return;
      s.variables = { ...(s.variables || {}), [key]: val };
      quietCloudSync(sid);
      this.previewInlineUrl(sid);
    },
    previewInlineUrl(sid) {
      const s = findServer(sid);
      const out = document.getElementById("ilLiveUrlOut");
      const pEl = document.getElementById("ilEpPath");
      if (!s || !out || !pEl) return;
      out.textContent = buildUrl(s, { path: pEl.value });
    },
    appendVarToInlinePath(varName) {
      const inp = document.getElementById("ilEpPath");
      if (!inp) return;
      const pName = varName === "video_url" ? "url" : varName;
      const val = inp.value.trim();
      const sep = val.includes("?") ? "&" : "?";
      inp.value = `${val}${sep}${pName}={{${varName}}}`;
      this.previewInlineUrl(activeServerId);
      inp.focus();
    },
    quickAddFolderParam(sid) {
      const s = findServer(sid);
      const ep = s && (s.endpoints || []).find(e => e.id === selectedEpId);
      if (!s || !ep) return;
      const sep = ep.path.includes("?") ? "&" : "?";
      ep.path = `${ep.path}${sep}folderId={{folder_id}}`;
      ep.nextEndpointId = "__same__";
      flowWarningMsg = "";
      quietCloudSync(sid);
      window.OwnerUI.toast("✅ Added &folderId={{folder_id}} & set Nested Folder Flow!", "success");
      this.runTest(sid);
    },
    async saveInlineEndpoint(sid, epId, fetchNow = true) {
      const s = findServer(sid);
      const ep = s && (s.endpoints || []).find(e => e.id === epId);
      if (!s || !ep) return;
      const name = (document.getElementById("ilEpName")?.value || ep.name).trim();
      const method = document.getElementById("ilEpMethod")?.value || ep.method;
      const role = document.getElementById("ilEpRole")?.value || ep.role;
      const rawPath = (document.getElementById("ilEpPath")?.value || ep.path).trim();
      const nextEndpointId = document.getElementById("ilEpNext")?.value || "__auto__";
      const passVar = document.getElementById("ilEpPass")?.value || "__auto__";
      const rootPath = (document.getElementById("ilEpRoot")?.value || "").trim();
      const bodyRaw = (document.getElementById("ilEpBody")?.value || "").trim();

      let body = null;
      if (bodyRaw) { try { body = JSON.parse(bodyRaw); } catch { body = bodyRaw; } }

      ep.name = name || ep.name;
      ep.method = method;
      ep.role = role;
      ep.path = rawPath.startsWith("/") || /^https?:\/\//i.test(rawPath) ? rawPath : `/${rawPath}`;
      ep.nextEndpointId = nextEndpointId;
      ep.passVar = passVar;
      ep.rootPath = rootPath;
      ep.body = body;
      flowWarningMsg = "";

      quietCloudSync(sid);
      window.OwnerUI.toast(`✅ Saved "${ep.name}" (${flowSummaryText(s, ep)})`, "success");
      if (fetchNow) {
        inlineEditOpen = false;
        await this.runTest(sid);
      } else {
        window.SlideRouter.refresh();
      }
    },

    loadMoreAppItems() {
      appRenderLimit += 80;
      window.SlideRouter.refresh();
    },
    showAllAppItems() {
      appRenderLimit = 5000;
      window.SlideRouter.refresh();
    },

    async openItemObj(sid, curRole, it) {
      if (navInFlight) return;
      const s = findServer(sid);
      if (!s || !it) return;
      courseDetailItem = null;
      flowWarningMsg = "";

      const eps = s.endpoints || [];
      const curEp = eps.find(e => e.id === (lastBundle ? lastBundle.endpointId : selectedEpId)) || eps.find(e => e.id === selectedEpId) || null;
      const prevUrl = curEp ? buildUrl(s, curEp) : "";

      // 1. Direct Playable Video / PDF (outside Courses store)
      if (it.videoUrl && !it.isFolder && curRole !== "courses_list") {
        return this.playVideo(sid, it.title || "Class", it.videoUrl, it.pdfUrl || "");
      }
      if (it.pdfUrl && !it.isFolder && !it.isVideo && curRole !== "courses_list") {
        return this.openPdfInApp(it.title || "PDF Notes", it.pdfUrl);
      }

      // Snapshot previous screen + folderTrail BEFORE changing anything (up to 50 nested subfolder levels!)
      const prevSnapshot = (lastBundle && lastBundle.ok)
        ? {
            label: it.title || "Back",
            epId: lastBundle.endpointId,
            bundle: lastBundle,
            vars: { ...(s.variables || {}) },
            folderTrail: folderTrail.slice()
          }
        : null;

      // 2. INSTANT 0-ERROR EMBEDDED SUBFOLDER TREE (No network call needed if JSON already contains children!)
      if (Array.isArray(it.embeddedRaw) && it.embeddedRaw.length) {
        if (prevSnapshot) {
          appBreadcrumbs.push(prevSnapshot);
          if (appBreadcrumbs.length > 50) appBreadcrumbs.shift();
        }
        folderTrail.push({ id: it.id, name: it.title });
        syncStudioFolderTrailVars(s);
        const childItems = it.embeddedRaw.slice(0, 2000).map((row, idx) => normalizeItem(row, idx, s, curEp ? curEp.responseMap : null, "topics_list"));
        lastBundle = {
          ...(lastBundle || {}),
          ok: true,
          status_code: 200,
          latency_ms: 0,
          via: "embedded_tree",
          endpointRole: "topics_list",
          items: childItems,
          singleItem: null,
          isEmptySubfolder: !childItems.length
        };
        updateLiveAppStats(sid, "topics_list", childItems, appBreadcrumbs.length);
        appSearch = "";
        appFilter = "all";
        appRenderLimit = 60;
        activePlayer = null;
        activePdf = null;
        window.SlideRouter.refresh();
        return;
      }

      navInFlight = true;
      try {
        // 3. Save Clicked Item ID + Update Full Subfolder Trail (Strict separation: Course vs Video vs PDF vs Folder!)
        const userPassVar = curEp && curEp.passVar && curEp.passVar !== "__auto__" ? curEp.passVar : "";
        const isCourseClick = curRole === "courses_list" || userPassVar === "course_id";
        const isVideoClick = !isCourseClick && it.isVideo && !it.isFolder;
        const isPdfClick = !isCourseClick && it.isPdf && !it.isFolder && !it.isVideo;

        if (isCourseClick) {
          folderTrail = [];
          s.variables.course_id = String(it.id);
          s.variables.subject_id = "";
          s.variables.topic_id = "";
          s.variables.folder_id = "";
          s.variables.chapter_id = "";
          s.variables.video_id = "";
          s.variables.lesson_id = "";
          s.variables.class_id = "";
          s.variables.pdf_id = "";
        } else if (isVideoClick) {
          // Video click: NEVER push onto folderTrail!
          s.variables.video_id = String(it.id);
          s.variables.lesson_id = String(it.id);
          s.variables.class_id = String(it.id);
        } else if (isPdfClick) {
          // PDF click: NEVER push onto folderTrail or send PDF ID as a folder name!
          s.variables.pdf_id = String(it.id);
          const rawClassId = pick(it._raw || {}, ["class_id", "classId", "video_id", "videoId", "lesson_id", "lessonId"]);
          s.variables.class_id = String(rawClassId || s.variables.class_id || s.variables.video_id || it.id);
        } else if (userPassVar) {
          s.variables[userPassVar] = String(it.id);
          if (["subject_id", "topic_id", "folder_id", "chapter_id"].includes(userPassVar)) {
            s.variables.folder_id = String(it.id);
            folderTrail.push({ id: it.id, name: it.title });
          } else if (userPassVar === "video_id") {
            s.variables.lesson_id = String(it.id);
            s.variables.class_id = String(it.id);
          }
        } else {
          folderTrail.push({ id: it.id, name: it.title });
          s.variables.folder_id = String(it.id);
          if (curRole === "subjects_list" && folderTrail.length === 1) {
            s.variables.subject_id = String(it.id);
            s.variables.topic_id = "";
            s.variables.chapter_id = "";
          } else {
            s.variables.topic_id = String(it.id);
            s.variables.chapter_id = String(it.id);
          }
        }
        syncStudioFolderTrailVars(s);
        if (it.videoUrl) s.variables.video_url = it.videoUrl;
        if (it.pdfUrl) s.variables.pdf_url = it.pdfUrl;
        quietCloudSync(sid);

        // 4. Determine Next Endpoint (Recursive Folder Priority + Separate Video/PDF Play + Strict Forward-Only!)
        const subjEp = eps.find(e => e.role === "subjects_list");
        const topicEp = eps.find(e => e.role === "topics_list");
        const classEp = eps.find(e => e.role === "content_list");
        const playEp = eps.find(e => e.role === "video_play");
        const pdfPlayEp = eps.find(e => e.role === "pdf_play" || /type=pdf|pdf_id=/i.test(e.path || ""));
        const curHasFolderVar = curEp && /\{\{?\s*(?:folder_id|folderId|parent_id|folder_names|folder_path|chapter_id|topic_id)\s*\}?\}/i.test(curEp.path || "");

        let nextEp = null;
        let fallbackEp = null;
        const userNext = curEp ? (curEp.nextEndpointId || "__auto__") : "__auto__";

        if (isVideoClick) {
          const explicitEp = (userNext && !["__auto__", "__same__", "__none__"].includes(userNext)) ? eps.find(e => e.id === userNext) : null;
          nextEp = (explicitEp && explicitEp.role === "video_play") ? explicitEp : (playEp || explicitEp || null);
        } else if (isPdfClick) {
          nextEp = pdfPlayEp || playEp || null;
        } else if (it.isFolder && !isCourseClick && curHasFolderVar) {
          // Recursive folder API (like Vidyagram action=folder&path={{folder_names}}) works for ANY depth L1..L20!
          nextEp = curEp;
        } else if (userNext === "__none__") {
          window.OwnerUI.toast(`🎯 Saved ID #${it.id} (Stay Here)`, "success");
          window.SlideRouter.refresh();
          return;
        } else if (userNext === "__same__" && curEp) {
          nextEp = curEp;
        } else if (userNext !== "__auto__") {
          const candNext = eps.find(e => e.id === userNext) || null;
          // Guard: NEVER route a folder click directly to video_play/pdf_play!
          if (it.isFolder && candNext && (candNext.role === "video_play" || candNext.role === "pdf_play")) {
            nextEp = curHasFolderVar ? curEp : (topicEp || subjEp || curEp);
          } else {
            nextEp = candNext;
          }
          if (curHasFolderVar && curEp && nextEp && nextEp.id !== curEp.id) fallbackEp = curEp;
        }

        if (!nextEp) {
          const curRank = ROLE_RANK[curRole] || 0;
          if (isCourseClick) {
            nextEp = subjEp || topicEp || classEp;
          } else if (it.isFolder && curHasFolderVar) {
            nextEp = curEp;
          } else if (curRole === "subjects_list") {
            if (topicEp && topicEp.id !== (curEp && curEp.id)) { nextEp = topicEp; fallbackEp = curEp; }
            else if (classEp && classEp.id !== (curEp && curEp.id)) { nextEp = classEp; fallbackEp = curEp; }
            else nextEp = curEp;
          } else if (curRole === "topics_list") {
            if (classEp && classEp.id !== (curEp && curEp.id)) { nextEp = classEp; fallbackEp = curEp; }
            else nextEp = curEp;
          } else if (curRole === "content_list") {
            nextEp = curEp;
          } else {
            nextEp = eps.find(e => (ROLE_RANK[e.role] || 0) > curRank) || curEp;
          }
        }

        if (!nextEp) {
          window.OwnerUI.toast(`🎯 ID #${it.id} Saved!`, "success");
          window.SlideRouter.refresh();
          return;
        }

        // 5. Anti-Bounce Guard: only if staying on same API and URL didn't change at all
        const nextUrl = buildUrl(s, nextEp);
        if (curEp && nextEp.id === curEp.id && prevUrl && nextUrl === prevUrl) {
          if (prevSnapshot) {
            s.variables = { ...prevSnapshot.vars };
            folderTrail = prevSnapshot.folderTrail.slice();
          }
          flowWarningMsg = `Is API ke URL mein {{folder_id}} nahi hai, isliye subfolder kholne par same list aa rahi thi! '+ Add {{folder_id}}' dabao — turant unlimited subfolders chal jayenge.`;
          inlineEditOpen = true;
          window.OwnerUI.toast("⚠️ URL mein {{folder_id}} add karein (1-tap button ready)!", "warning");
          window.SlideRouter.refresh();
          return;
        }

        if (prevSnapshot) {
          appBreadcrumbs.push(prevSnapshot);
          if (appBreadcrumbs.length > 50) appBreadcrumbs.shift();
        }

        selectedEpId = nextEp.id;
        appSearch = "";
        appFilter = "all";
        appRenderLimit = 60;
        activePlayer = null;
        activePdf = null;

        // Execute with transient 502/503 retry + Smart Fallback when no subfolders exist!
        let res = await executeApi(s, nextEp, {}, execMode);
        if (!res.ok && !res.preflightBlocked && (res.status_code === 0 || res.status_code >= 502)) {
          await new Promise(r => setTimeout(r, 600));
          res = await executeApi(s, nextEp, {}, execMode);
        }
        const gotEmptyFolderRes = (!res.ok && (res.status_code === 400 || res.status_code === 404))
          || (res.ok && (!res.items || !res.items.length) && (nextEp.role === "subjects_list" || nextEp.role === "topics_list"));
        if (gotEmptyFolderRes) {
          const tryEps = [];
          if (fallbackEp && fallbackEp.id !== nextEp.id) tryEps.push(fallbackEp);
          if (classEp && classEp.id !== nextEp.id && !tryEps.some(x => x.id === classEp.id)) tryEps.push(classEp);
          for (const cand of tryEps) {
            const fbRes = await executeApi(s, cand, {}, execMode);
            if (fbRes.ok && fbRes.items && fbRes.items.length) {
              res = fbRes;
              selectedEpId = cand.id;
              nextEp = cand;
              break;
            }
          }
        }
        lastBundle = res;
        window.SlideRouter.refresh();

        if (nextEp.role === "video_play" && lastBundle && lastBundle.ok) {
          const vid = (lastBundle.harvested && lastBundle.harvested.video_url) || (lastBundle.singleItem && lastBundle.singleItem.videoUrl) || "";
          const attachedPdf = (lastBundle.harvested && lastBundle.harvested.pdf_url) || (lastBundle.singleItem && lastBundle.singleItem.pdfUrl) || it.pdfUrl || "";
          if (vid) this.playVideo(sid, it.title || "Class", vid, attachedPdf);
        } else if ((nextEp.role === "pdf_play" || isPdfClick) && lastBundle && lastBundle.ok) {
          const pUrl = (lastBundle.harvested && lastBundle.harvested.pdf_url) || (lastBundle.singleItem && lastBundle.singleItem.pdfUrl) || "";
          if (pUrl) this.openPdfInApp(it.title || "PDF Notes", pUrl);
        }
      } finally {
        navInFlight = false;
      }
    },

    closeDetail() { courseDetailItem = null; window.SlideRouter.refresh(); },

    stepBack(sid) {
      if (activePdf) { activePdf = null; return window.SlideRouter.refresh(); }
      if (activePlayer) { return this.closePlayer(); }
      if (courseDetailItem) { courseDetailItem = null; return window.SlideRouter.refresh(); }
      if (!appBreadcrumbs.length) return;
      const prev = appBreadcrumbs.pop();
      const s = findServer(sid);
      if (s && prev.vars) s.variables = { ...prev.vars };
      folderTrail = Array.isArray(prev.folderTrail) ? prev.folderTrail.slice() : [];
      if (s) syncStudioFolderTrailVars(s);
      selectedEpId = prev.epId;
      lastBundle = prev.bundle;
      appRenderLimit = 60;
      flowWarningMsg = "";
      window.SlideRouter.refresh();
    },

    jumpCrumb(sid, idx) {
      if (!appBreadcrumbs.length) return;
      const target = idx === 0 ? appBreadcrumbs[0] : appBreadcrumbs[idx];
      appBreadcrumbs = idx === 0 ? [] : appBreadcrumbs.slice(0, idx);
      if (target) {
        const s = findServer(sid);
        if (s && target.vars) s.variables = { ...target.vars };
        folderTrail = Array.isArray(target.folderTrail) ? target.folderTrail.slice() : [];
        if (s) syncStudioFolderTrailVars(s);
        selectedEpId = target.epId;
        lastBundle = target.bundle;
      }
      courseDetailItem = null;
      activePlayer = null;
      activePdf = null;
      appRenderLimit = 60;
      flowWarningMsg = "";
      window.SlideRouter.refresh();
    },

    playVideo(sid, title, rawUrl, pdfUrl = "") {
      const s = findServer(sid);
      let playUrl = rawUrl;
      const hlsProxy = (s && ((s.mediaAndPlayer && s.mediaAndPlayer.hlsProxyUrl) || (s.server && s.server.hlsProxyUrl))) || "";
      if (hlsProxy && !rawUrl.startsWith(hlsProxy)) {
        playUrl = /[?&]url=$/i.test(hlsProxy)
          ? `${hlsProxy}${encodeURIComponent(rawUrl)}`
          : `${hlsProxy}${hlsProxy.includes("?") ? "&" : "?"}url=${encodeURIComponent(rawUrl)}`;
      }
      activePlayer = { title, url: playUrl, rawUrl, pdfUrl };
      window.SlideRouter.refresh();
      setTimeout(() => {
        const el = document.getElementById("studioVidEl");
        if (el) mountVideoPlayer(el, playUrl);
      }, 60);
    },

    closePlayer() {
      if (hlsInst) { try { hlsInst.destroy(); } catch {} hlsInst = null; }
      activePlayer = null;
      window.SlideRouter.refresh();
    },

    setSpeed(sp) {
      const v = document.getElementById("studioVidEl");
      if (v) { v.playbackRate = sp; window.OwnerUI.toast(`⚡ ${sp}x`, "info"); }
    },
    seekPlayer(sec) {
      const v = document.getElementById("studioVidEl");
      if (v) v.currentTime = Math.max(0, (v.currentTime || 0) + sec);
    },
    toggleAppTheme() {
      appTheme = appTheme === "dark" ? "sky" : "dark";
      window.SlideRouter.refresh();
    },
    pdfIdx(idx) {
      const it = renderedItemsCache[idx];
      if (!it || !it.pdfUrl) return;
      this.openPdfInApp(it.title || "PDF Notes", it.pdfUrl);
    },
    openPdfInApp(title, url) {
      if (hlsInst) { try { hlsInst.destroy(); } catch {} hlsInst = null; }
      activePlayer = null;
      activePdf = { title: title || "PDF Notes", url, useGview: false };
      window.SlideRouter.refresh();
    },
    togglePdfGview() {
      if (!activePdf) return;
      activePdf.useGview = !activePdf.useGview;
      window.SlideRouter.refresh();
    },
    closePdfInApp() {
      activePdf = null;
      window.SlideRouter.refresh();
    },

    // ==================== 1-CLICK PUBLISHED LIVE WEBSITE CODE DOWNLOADS ====================
    _getExportOpts() {
      const incAuth = document.getElementById("expIncAuth") ? Boolean(document.getElementById("expIncAuth").checked) : true;
      const skyDef = document.getElementById("expSkyTheme") ? Boolean(document.getElementById("expSkyTheme").checked) : true;
      return { includeAuth: incAuth, defaultTheme: skyDef ? "sky" : "dark" };
    },

    downloadSingleFileSite(sid) {
      const s = findServer(sid);
      if (!s) return;
      const built = buildStandaloneSiteFiles(s, this._getExportOpts());
      const blob = new Blob([built.singleFileHtml], { type: "text/html;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "index.html";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      window.OwnerUI.toast("🌐 Downloaded Live Website (index.html) — GitHub/Netlify/Vercel par sidha live karein!", "success");
    },

    downloadModularSiteZip(sid) {
      const s = findServer(sid);
      if (!s) return;
      const built = buildStandaloneSiteFiles(s, this._getExportOpts());
      const slug = (s.identity && s.identity.slug) || s.id || "coaching";
      const zipBlob = buildZipBlob(built.files);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(zipBlob);
      a.download = `${slug}_live_website_4files.zip`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      window.OwnerUI.toast(`📦 Downloaded ${slug}_live_website_4files.zip (index.html, style.css, app.js, config.json)!`, "success");
    },

    previewStandaloneSite(sid) {
      const s = findServer(sid);
      if (!s) return;
      const built = buildStandaloneSiteFiles(s, this._getExportOpts());
      const blob = new Blob([built.singleFileHtml], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank", "noopener");
      window.OwnerUI.toast("👁️ Live Standalone Website Preview Opened!", "info");
    },

    saveCapturedCk(sid, name, value) {
      const s = findServer(sid);
      if (!s) return;
      const m = new Map(s.cookies.map(c => [c.name, c]));
      m.set(name, { name, value, enabled: true });
      s.cookies = Array.from(m.values());
      quietCloudSync(sid);
      window.OwnerUI.toast(`🍪 Saved "${name}"`, "success");
    },

    copyText(txt, msg = "Copied") {
      try { navigator.clipboard.writeText(txt); window.OwnerUI.toast(`📋 ${msg}`, "success"); } catch {}
    },

    setAdminHelpSearch(q) {
      adminHelpSearch = String(q || "").trim().toLowerCase();
      window.SlideRouter.refresh();
    },

    jumpToSetupHeaders(sid) {
      setupTab = "headers";
      window.SlideRouter.open("studio_setup", { serverId: sid });
    },

    // 1-Tap Variable Fill from Admin Help
    fillVarFromHelp(sid, varName, valEnc) {
      const s = findServer(sid);
      if (!s) return;
      const val = decodeURIComponent(valEnc);
      s.variables = { ...(s.variables || {}), [varName]: val };
      quietCloudSync(sid);
      window.OwnerUI.toast(`⚡ Saved {{${varName}}} = ${val.slice(0, 28)}`, "success");
      window.SlideRouter.refresh();
    },

    // 1-Tap Permanent Field Bind (Fixes Video URL / Lesson ID / PDF / Thumb fetching permanently!)
    bindRawField(sid, epId, targetSlot, itemKeyEnc, jsonPathEnc, sampleValEnc) {
      const s = findServer(sid);
      if (!s) return;
      const ep = (s.endpoints || []).find(e => e.id === epId);
      if (!ep) return;
      const itemKey = decodeURIComponent(itemKeyEnc);
      const jsonPath = decodeURIComponent(jsonPathEnc);
      const sampleVal = decodeURIComponent(sampleValEnc);

      ep.responseMap = ep.responseMap || { type: "list", rootPath: ep.rootPath || "$.data", fields: {} };
      ep.responseMap.fields = ep.responseMap.fields || {};
      ep.extractVars = ep.extractVars || {};

      // Map ID slots to item "id" for App View + exact variable for extractVars
      const mapSlot = ["course_id", "subject_id", "topic_id", "folder_id", "video_id", "lesson_id"].includes(targetSlot) ? "id" : targetSlot;
      ep.responseMap.fields[mapSlot] = itemKey;
      if (jsonPath.startsWith("$")) {
        ep.extractVars[targetSlot] = jsonPath;
        if (targetSlot === "video_id") ep.extractVars.lesson_id = jsonPath;
        if (targetSlot === "subject_id" || targetSlot === "topic_id") ep.extractVars.folder_id = jsonPath;
      }

      if (sampleVal) {
        s.variables = { ...(s.variables || {}), [targetSlot]: sampleVal };
        if (targetSlot === "video_id") s.variables.lesson_id = sampleVal;
        if (targetSlot === "subject_id" || targetSlot === "topic_id") s.variables.folder_id = sampleVal;
      }

      if (lastBundle && lastBundle.endpointId === epId && Array.isArray(lastBundle.items) && lastBundle.items.length) {
        lastBundle.items = lastBundle.items.map((it, i) => normalizeItem(it._raw || it, i, s, ep.responseMap));
      }

      quietCloudSync(sid);
      window.OwnerUI.toast(`✅ Done! Raw key "${itemKey}" ab {{${targetSlot}}} mein pick hoga — agle endpoint mein {{${targetSlot}}} daalein!`, "success");
      window.SlideRouter.refresh();
    },

    setAdminTargetEp(epId) {
      adminTargetEpId = epId;
      window.SlideRouter.refresh();
    },

    // 1-Tap Insert &param={{varName}} directly into selected Endpoint URL!
    insertVarIntoEndpoint(sid, varName, rawKey) {
      const s = findServer(sid);
      if (!s) return;
      const targetId = adminTargetEpId || (s.endpoints.find(e => e.id !== (lastBundle && lastBundle.endpointId)) || s.endpoints[0] || {}).id;
      const ep = (s.endpoints || []).find(e => e.id === targetId);
      if (!ep) return window.OwnerUI.toast("Pehle 2. APIs mein endpoint banayein!", "warning");

      const defaultParam = varName === "video_url" ? "url" : (rawKey || varName);
      const paramName = prompt(`Endpoint "${ep.name}" ke URL mein query parameter ka naam kya rakhna hai?\n(Example: courseId, folderId, video_id, url)`, defaultParam);
      if (!paramName || !paramName.trim()) return;
      const cleanParam = paramName.trim();
      const placeholder = `{{${varName}}}`;

      // Replace existing param if already present, else append cleanly!
      const re = new RegExp(`([?&])${cleanParam.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}=[^&]*`, "i");
      if (re.test(ep.path)) {
        ep.path = ep.path.replace(re, `$1${cleanParam}=${placeholder}`);
      } else {
        const sep = ep.path.includes("?") ? "&" : "?";
        ep.path = `${ep.path}${sep}${cleanParam}=${placeholder}`;
      }
      quietCloudSync(sid);
      window.OwnerUI.toast(`✅ Added ${cleanParam}=${placeholder} → "${ep.name}"!`, "success");
      window.SlideRouter.refresh();
    },

    // 🪄 PASTE WORKING BROWSER URL -> AUTO-CONVERT REAL IDs TO {{variables}} & SAVE ENDPOINT!
    autoBuildFromWorkingUrl(sid) {
      const s = findServer(sid);
      const rawUrl = (document.getElementById("magicUrlInp")?.value || "").trim();
      if (!s || !rawUrl) return window.OwnerUI.toast("Browser ka working HTTPS URL paste karein!", "warning");
      let u;
      try {
        u = new URL(rawUrl.startsWith("http") ? rawUrl : `https://${rawUrl}`);
      } catch {
        return window.OwnerUI.toast("❌ Valid HTTPS URL paste karein!", "error");
      }

      // Auto-fill baseUrl if empty
      if (!s.server.baseUrl) {
        s.server.baseUrl = u.origin;
        if (!s.identity.portalUrl || s.identity.portalUrl === "https://example.com") s.identity.portalUrl = u.origin;
      }

      // Convert query params into {{variables}} & save real sample values!
      const keepParams = new Set(["action", "type", "mode", "format", "view", "tab", "lang", "v", "ver", "version"]);
      const outParams = [];
      const savedVars = [];

      for (const [k, v] of u.searchParams.entries()) {
        const kl = k.toLowerCase();
        if (keepParams.has(kl) || !v) {
          outParams.push(`${k}=${v}`);
          continue;
        }
        // Match known variable alias or clean key name
        let matchedVar = "";
        if (kl === "url" && /^https?:\/\//i.test(v)) matchedVar = "video_url";
        else {
          for (const [canon, aliases] of Object.entries(VAR_ALIASES)) {
            if (aliases.some(a => a.toLowerCase() === kl)) { matchedVar = canon; break; }
          }
        }
        if (!matchedVar) matchedVar = kl.replace(/[^a-z0-9_]+/g, "_");

        s.variables = { ...(s.variables || {}), [matchedVar]: v };
        if (matchedVar === "video_id") s.variables.lesson_id = v;
        if (matchedVar === "folder_id") s.variables.chapter_id = v;
        outParams.push(`${k}={{${matchedVar}}}`);
        savedVars.push(`${k} → {{${matchedVar}}}`);
      }

      const builtPath = outParams.length ? `${u.pathname}?${outParams.join("&")}` : u.pathname;
      const role = inferRole({ name: "", path: builtPath });
      const actionVal = u.searchParams.get("action") || u.pathname.split("/").filter(Boolean).pop() || "API";
      const niceName = role === "courses_list" ? "1. Courses / Batches"
        : role === "subjects_list" ? "2. Subjects"
        : role === "topics_list" ? "3. Topics"
        : role === "content_list" ? "4. Classes / Lessons"
        : role === "video_play" ? "5. Videos / PDFs"
        : role === "hls_proxy" ? "HLS Stream Proxy"
        : `API (${actionVal})`;

      const ep = {
        id: "ep_" + Date.now().toString(36).slice(-5),
        name: niceName,
        role,
        method: "GET",
        path: builtPath,
        body: null,
        rootPath: ""
      };
      s.endpoints.push(ep);
      selectedEpId = ep.id;
      quietCloudSync(sid);
      window.OwnerUI.toast(
        savedVars.length
          ? `🪄 Auto-Built "${niceName}"! Converted: ${savedVars.join(", ")}`
          : `🪄 Auto-Built "${niceName}" (${builtPath})!`,
        "success"
      );
      window.SlideRouter.refresh();
    },

    // ---- PUBLISH, JSON EXPORT/IMPORT, CLONE & LOGS ----
    exportFormat(sid = "") {
      if (!sid) {
        downloadJson("empty_atoz_server_format_v7.json", makeEmptyAtoZFormat());
        window.OwnerUI.toast("📥 Downloaded 100% Empty A-to-Z Format JSON (Zero Dummy Data)!", "success");
        return;
      }
      const s = findServer(sid);
      if (!s) return;
      const slug = (s.identity && s.identity.slug) || s.id || "server";
      downloadJson(`${slug}_atoz_v7.json`, s);
      window.OwnerUI.toast(`📥 Exported Full A-to-Z JSON: ${slug}_atoz_v7.json`, "success");
    },

    triggerUpload(sid = "") {
      const inp = document.getElementById("ssV6Upload");
      if (!inp) return;
      inp.dataset.sid = sid || "";
      inp.value = "";
      inp.click();
    },

    async onFileUpload(ev) {
      const file = ev.target?.files?.[0];
      if (!file) return;
      const targetSid = ev.target.dataset.sid || "";
      try {
        const parsed = JSON.parse(await file.text());
        if (!parsed || typeof parsed !== "object") throw new Error("Invalid JSON");
        const baseObj = targetSid ? findServer(targetSid) : makeEmptyAtoZFormat();
        const merged = normalizeServer({
          ...baseObj,
          ...parsed,
          identity: { ...(baseObj.identity || {}), ...(parsed.identity || {}) },
          server: { ...(baseObj.server || {}), ...(parsed.server || {}) },
          auth: { ...(baseObj.auth || {}), ...(parsed.auth || {}) },
          variables: { ...(baseObj.variables || {}), ...(parsed.variables || {}) },
          responseContract: { ...(baseObj.responseContract || {}), ...(parsed.responseContract || {}) },
          fieldMapping: parsed.fieldMapping ? {
            course: { ...(baseObj.fieldMapping?.course || {}), ...(parsed.fieldMapping.course || {}) },
            folder: { ...(baseObj.fieldMapping?.folder || {}), ...(parsed.fieldMapping.folder || {}) },
            lesson: { ...(baseObj.fieldMapping?.lesson || {}), ...(parsed.fieldMapping.lesson || {}) }
          } : baseObj.fieldMapping,
          mediaAndPlayer: { ...(baseObj.mediaAndPlayer || {}), ...(parsed.mediaAndPlayer || {}) },
          appAndSecurity: { ...(baseObj.appAndSecurity || {}), ...(parsed.appAndSecurity || {}) },
          paymentsAndStore: { ...(baseObj.paymentsAndStore || {}), ...(parsed.paymentsAndStore || {}) },
          additionalDetails: {
            customFields: { ...(baseObj.additionalDetails?.customFields || {}), ...(parsed.additionalDetails?.customFields || {}) },
            notes: parsed.additionalDetails?.notes !== undefined ? parsed.additionalDetails.notes : (baseObj.additionalDetails?.notes || "")
          },
          publish: { ...(baseObj.publish || {}), ...(parsed.publish || {}) },
          id: targetSid || (parsed.id && String(parsed.id).trim()) || (parsed.identity && parsed.identity.slug) || `srv_${Date.now().toString(36).slice(-4)}`,
          updated_at: nowIst()
        });
        // Auto-add placeholders from uploaded endpoints into variables
        merged.endpoints.forEach(ep => {
          getPlaceholders(merged, ep).forEach(ph => { if (!(ph in merged.variables)) merged.variables[ph] = ""; });
        });
        const idx = servers.findIndex(x => x.id === merged.id);
        if (idx >= 0) servers[idx] = merged;
        else servers.unshift(merged);

        activeServerId = merged.id;
        selectedEpId = (getHomeEp(merged) || {}).id || "";
        quietCloudSync(merged.id);
        window.OwnerUI.toast(`✅ Imported "${merged.identity.name}" (${merged.endpoints.length} APIs)!`, "success");
        window.SlideRouter.replace("studio_hub", { serverId: merged.id });
      } catch (e) {
        window.OwnerUI.toast(`❌ JSON Error: ${e.message}`, "error");
      }
    },

    async publish(sid, flag = true) {
      const s = findServer(sid);
      if (!s) return;
      const spawnFolder = document.getElementById("pubSpawn") ? Boolean(document.getElementById("pubSpawn").checked) : true;
      s.publish = { published: flag, env: flag ? "production" : "draft", spawnFolder, published_at: flag ? nowIst() : "" };
      persist(sid);
      if (window.OwnerAPI.getOwnerKey()) {
        await window.OwnerAPI.coreApi("/api/studio/servers", "POST", s);
        const r = await window.OwnerAPI.coreApi(`/api/studio/servers/${encodeURIComponent(sid)}/publish`, "POST", { published: flag, env: "production", spawnFolder });
        if (r.ok) {
          syncMeta.dirtyIds = syncMeta.dirtyIds.filter(x => x !== sid);
          persist();
          window.OwnerAPI.fetchLiveStats();
        }
      }
      window.OwnerUI.toast(flag ? `🚀 "${s.identity.name}" Published to All Coachings!` : "⏸ Unpublished", "success");
      window.SlideRouter.refresh();
    },

    clone(sid) {
      const orig = findServer(sid);
      if (!orig) return;
      const cp = JSON.parse(JSON.stringify(orig));
      cp.id = `${orig.id}_copy_${Date.now().toString(36).slice(-3)}`;
      cp.identity.name = `${orig.identity.name} (Clone)`;
      cp.identity.slug = `${orig.identity.slug}_copy`;
      cp.publish = { published: false, env: "draft", spawnFolder: false };
      servers.unshift(cp);
      quietCloudSync(cp.id);
      window.SlideRouter.replace("studio_hub", { serverId: cp.id });
    },

    remove(sid) {
      const s = findServer(sid);
      if (!s) return;
      window.OwnerUI.confirmAction({
        title: `Delete "${s.identity.name}"?`,
        message: "Yeh server local aur MongoDB dono se delete ho jayega.",
        confirmLabel: "🗑 Delete",
        danger: true,
        onConfirm: async () => {
          servers = servers.filter(x => x.id !== sid);
          persist();
          if (window.OwnerAPI.getOwnerKey()) await window.OwnerAPI.coreApi(`/api/studio/servers/${encodeURIComponent(sid)}`, "DELETE");
          window.SlideRouter.back();
        }
      });
    },

    exportLogs(sid = "") {
      const rows = sid ? logs.filter(l => l.serverId === sid) : logs;
      downloadJson(`${sid || "studio"}_errors.json`, { schema: "raj_server_logs_v2", total: rows.length, logs: rows });
      window.OwnerUI.toast(`📥 Exported ${rows.length} Logs`, "success");
    },

    clearLogs(sid = "") {
      logs = sid ? logs.filter(l => l.serverId !== sid) : [];
      persist();
      window.SlideRouter.refresh();
    }
  };

  // ==================== SLIDE 0: SERVERS HOME ====================
  window.SlideRouter.register("server_studio_list", {
    title: "🖥️ Server Studio",
    subtitle: "Clean Pro • Only Essential Tools • Zero Kachara",
    headerRight() {
      const d = syncMeta.dirtyIds.length;
      return `
        <button onclick="StudioV3.syncCloud()" class="btn-3d ${d ? "b-amber" : "b-cyan"} py-1.5 px-2.5 text-xs" title="Sync MongoDB">☁️${d ? `(${d})` : ""}</button>
        <button onclick="StudioV3.createNew()" class="btn-3d b-green py-1.5 px-2.5 text-xs">➕ New</button>
      `;
    },
    render() {
      const list = servers.filter(s => {
        const pub = Boolean((s.publish || {}).published);
        if (listFilter === "published" && !pub) return false;
        if (listFilter === "draft" && pub) return false;
        const txt = `${s.id} ${(s.identity || {}).name || ""} ${(s.server || {}).baseUrl || ""}`.toLowerCase();
        return !listSearch || txt.includes(listSearch);
      });
      return `
        <input id="ssV6Upload" type="file" accept="application/json,.json" class="hidden" onchange="StudioV3.onFileUpload(event)">
        <div class="card-3d space-y-2.5 border-sky-500/40 text-xs">
          <div class="flex flex-wrap gap-1.5">
            <button onclick="StudioV3.exportFormat('')" class="btn-3d b-cyan py-1.5 px-3 text-[11px]">📥 Empty A-to-Z Format JSON</button>
            <button onclick="StudioV3.triggerUpload('')" class="btn-3d b-purple py-1.5 px-3 text-[11px]">📤 Upload JSON</button>
            <button onclick="StudioV3.pullCloud()" class="btn-3d b-slate py-1.5 px-3 text-[11px]">⬇️ Pull Cloud</button>
          </div>
          <input type="text" value="${esc(listSearch)}" oninput="StudioV3.setSearch(this.value)" placeholder="🔍 Search server..." class="inp-3d">
          <div class="flex gap-2 overflow-x-auto pb-0.5">
            <button onclick="StudioV3.setFilter('all')" class="chip-3d ${listFilter === "all" ? "active" : ""}">All (${servers.length})</button>
            <button onclick="StudioV3.setFilter('published')" class="chip-3d ${listFilter === "published" ? "active" : ""}">🚀 Published</button>
            <button onclick="StudioV3.setFilter('draft')" class="chip-3d ${listFilter === "draft" ? "active" : ""}">📝 Draft</button>
          </div>
        </div>
        <div class="folders-grid-4d">
          ${list.length ? list.map(s => {
            const id = s.identity || {};
            const pub = s.publish || {};
            return `
              <div class="folder-4d" onclick="StudioV3.openHub('${esc(s.id)}')">
                <span class="folder-badge-4d ${pub.published ? "ok" : ""}">${pub.published ? "LIVE" : `${(s.endpoints || []).length} APIs`}</span>
                <div class="ico-4d g-${esc(id.color || "blue")}">${esc(id.icon || "🏫")}</div>
                <div class="font-black text-sm text-white truncate w-full">${esc(id.name || s.id)}</div>
                <div class="text-[10px] text-slate-400 font-bold truncate w-full">${esc((s.server && s.server.baseUrl) || "Tap to open")}</div>
              </div>`;
          }).join("") : `
            <div class="card-3d col-span-full text-center py-10 space-y-3">
              <div class="text-4xl">🖥️</div>
              <div class="font-black text-sm text-white">Koi Server Nahi Hai</div>
              <div class="flex justify-center gap-2">
                <button onclick="StudioV3.createNew()" class="btn-3d b-green text-xs">➕ Create Server</button>
                <button onclick="StudioV3.triggerUpload('')" class="btn-3d b-purple text-xs">📤 Upload JSON</button>
              </div>
            </div>`}
        </div>`;
    },
    onMount() { pullCloudOnce(); }
  });

  // ==================== SLIDE 1: SINGLE SERVER HUB (ONLY 5 ESSENTIAL 3D FOLDERS!) ====================
  window.SlideRouter.register("studio_hub", {
    title(p) {
      const s = findServer(p.serverId || activeServerId);
      return s ? `${s.identity.icon || "🖥️"} ${s.identity.name || s.id}` : "Server";
    },
    subtitle: "6 Clean 3D Folders • A-to-Z Details & Live Edit",
    headerRight(p) {
      const sid = p.serverId || activeServerId;
      return `
        <button onclick="StudioV3.openDetailsEdit('${esc(sid)}','view','identity')" class="btn-3d b-amber py-1.5 px-2.5 text-xs" title="Full Details & Edit">📋</button>
        <button onclick="StudioV3.exportFormat('${esc(sid)}')" class="btn-3d b-cyan py-1.5 px-2.5 text-xs" title="Export Filled JSON">📥</button>
        <button onclick="StudioV3.triggerUpload('${esc(sid)}')" class="btn-3d b-purple py-1.5 px-2.5 text-xs" title="Upload JSON">📤</button>
      `;
    },
    render(p) {
      const s = findServer(p.serverId || activeServerId);
      if (!s) return `<div class="card-3d text-center py-10 text-rose-400 font-bold">Server nahi mila.</div>`;
      const sid = s.id;
      const errCnt = logs.filter(l => l.serverId === sid).length;
      const pub = s.publish || {};
      const filledVars = Object.entries(s.variables || {}).filter(([, v]) => String(v || "").trim() !== "");

      return `
        <input id="ssV6Upload" type="file" accept="application/json,.json" class="hidden" onchange="StudioV3.onFileUpload(event)">
        <div class="card-3d flex flex-wrap items-center justify-between gap-2.5 border-sky-500/40 text-xs">
          <div class="min-w-0">
            <div class="font-mono font-black text-sky-300 truncate">${esc(s.server.baseUrl || "Base URL set karein")}${esc(s.server.apiPrefix || "")}</div>
            <div class="text-[11px] text-slate-400 font-bold mt-0.5">${s.endpoints.length} APIs • ${filledVars.length} Fetched Vars • ${s.headers.length} Headers • ${s.cookies.length} Cookies</div>
          </div>
          <button onclick="StudioV3.openAppView('${esc(sid)}')" class="btn-3d b-green py-2 px-4 text-xs shrink-0">📱 Open App View</button>
        </div>

        <div class="folders-grid-4d">
          <div class="folder-4d" onclick="SlideRouter.open('studio_setup', { serverId: '${esc(sid)}' })">
            <span class="folder-badge-4d">${s.headers.length}H / ${s.cookies.length}C</span>
            <div class="ico-4d g-blue">⚙️</div>
            <div class="font-black text-sm text-white">1. Setup</div>
            <div class="text-[10.5px] text-slate-400 font-bold">URL, Headers, Cookies</div>
          </div>

          <div class="folder-4d" onclick="SlideRouter.open('studio_apis', { serverId: '${esc(sid)}' })">
            <span class="folder-badge-4d">${s.endpoints.length} APIs</span>
            <div class="ico-4d g-purple">🔗</div>
            <div class="font-black text-sm text-white">2. APIs</div>
            <div class="text-[10.5px] text-slate-400 font-bold">Endpoints & Quick Test</div>
          </div>

          <div class="folder-4d" onclick="StudioV3.openAppView('${esc(sid)}')">
            <span class="folder-badge-4d ok">LIVE</span>
            <div class="ico-4d g-green">📱</div>
            <div class="font-black text-sm text-white">3. App View</div>
            <div class="text-[10.5px] text-slate-400 font-bold">Coaching App + Raw</div>
          </div>

          <div class="folder-4d" onclick="SlideRouter.open('studio_publish', { serverId: '${esc(sid)}' })">
            <span class="folder-badge-4d ${pub.published ? "ok" : ""}">${pub.published ? "LIVE" : "Draft"}</span>
            <div class="ico-4d g-cyan">🚀</div>
            <div class="font-black text-sm text-white">4. Publish</div>
            <div class="text-[10.5px] text-slate-400 font-bold">All Coachings & JSON</div>
          </div>

          <div class="folder-4d" onclick="SlideRouter.open('studio_errors', { serverId: '${esc(sid)}' })">
            <span class="folder-badge-4d ${errCnt ? "warn" : "ok"}">${errCnt ? `${errCnt} Err` : "Clean"}</span>
            <div class="ico-4d g-rose">🚨</div>
            <div class="font-black text-sm text-white">5. Errors</div>
            <div class="text-[10.5px] text-slate-400 font-bold">Logs & Retry</div>
          </div>

          <div class="folder-4d" onclick="StudioV3.openDetailsEdit('${esc(sid)}','view','identity')">
            <span class="folder-badge-4d">${computeServerCompletion(s).pct}%</span>
            <div class="ico-4d g-amber">📋</div>
            <div class="font-black text-sm text-white">6. Details & Edit</div>
            <div class="text-[10.5px] text-slate-400 font-bold">A-to-Z View & Live Edit</div>
          </div>
        </div>`;
    }
  });

  // ==================== FOLDER 1: SETUP (BASE + VARS | HEADERS | COOKIES) ====================
  window.SlideRouter.register("studio_setup", {
    title: "⚙️ 1. Setup",
    subtitle: "Base URL, Proxy, Variables, Headers & Cookies (0ms Auto-Save)",
    render(p) {
      const s = findServer(p.serverId || activeServerId);
      if (!s) return "";
      const sid = s.id;
      let body = "";

      if (setupTab === "base") {
        body = `
          <div class="card-3d space-y-2.5 border-sky-500/40 text-xs">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div><label class="font-bold text-white">Name *</label><input id="sName" type="text" value="${esc(s.identity.name)}" oninput="StudioV3.updateBase('${esc(sid)}')" class="inp-3d mt-1"></div>
              <div><label class="font-bold text-sky-300">Slug</label><input id="sSlug" type="text" value="${esc(s.identity.slug)}" oninput="StudioV3.updateBase('${esc(sid)}')" class="inp-3d mt-1 font-mono"></div>
              <div class="sm:col-span-2"><label class="font-bold text-emerald-300">Base URL (HTTPS) *</label><input id="sBase" type="text" value="${esc(s.server.baseUrl)}" oninput="StudioV3.updateBase('${esc(sid)}')" class="inp-3d mt-1 font-mono"></div>
              <div><label class="font-bold text-slate-300">API Prefix</label><input id="sPref" type="text" value="${esc(s.server.apiPrefix)}" oninput="StudioV3.updateBase('${esc(sid)}')" class="inp-3d mt-1 font-mono"></div>
              <div><label class="font-bold text-amber-300">CF Proxy URL (0% Render)</label><input id="sProxy" type="text" value="${esc(s.server.proxyWorkerUrl)}" oninput="StudioV3.updateBase('${esc(sid)}')" class="inp-3d mt-1 font-mono"></div>
              <div><label class="font-bold text-cyan-300">Portal / Image Base URL</label><input id="sPortal" type="text" value="${esc(s.identity.portalUrl)}" oninput="StudioV3.updateBase('${esc(sid)}')" class="inp-3d mt-1 font-mono"></div>
              <div><label class="font-bold text-purple-300">HLS Video Proxy URL (Optional)</label><input id="sHlsProxy" type="text" value="${esc(s.server.hlsProxyUrl || "")}" oninput="StudioV3.updateBase('${esc(sid)}')" class="inp-3d mt-1 font-mono"></div>
              <div><label class="font-bold text-slate-300">Category</label><input id="sCat" type="text" value="${esc(s.identity.category)}" oninput="StudioV3.updateBase('${esc(sid)}')" class="inp-3d mt-1"></div>
              <div class="grid grid-cols-3 gap-1.5">
                <div><label class="font-bold text-slate-300">Icon</label><input id="sIcon" type="text" value="${esc(s.identity.icon)}" oninput="StudioV3.updateBase('${esc(sid)}')" class="inp-3d mt-1"></div>
                <div><label class="font-bold text-slate-300">Color</label><select id="sColor" onchange="StudioV3.updateBase('${esc(sid)}')" class="inp-3d mt-1">${["blue", "cyan", "indigo", "green", "amber", "purple", "rose", "teal"].map(c => `<option value="${c}" ${s.identity.color === c ? "selected" : ""}>${c}</option>`).join("")}</select></div>
                <div><label class="font-bold text-slate-300">ms</label><input id="sTime" type="number" value="${s.server.timeoutMs || 12000}" oninput="StudioV3.updateBase('${esc(sid)}')" class="inp-3d mt-1"></div>
              </div>
            </div>
          </div>

          <div class="card-3d space-y-2 border-indigo-500/40 text-xs">
            <div class="font-black text-indigo-300">🧩 Variables ({course_id}, {folder_id}, {lesson_id}, {user_id})</div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input id="nVarK" type="text" placeholder="Var Key" class="inp-3d font-mono">
              <input id="nVarV" type="text" placeholder="Value" class="inp-3d font-mono">
              <button onclick="StudioV3.addVar('${esc(sid)}')" class="btn-3d b-blue py-2">➕ Add Var</button>
            </div>
            <div class="space-y-1.5">
              ${Object.entries(s.variables || {}).map(([k, v]) => `
                <div class="row-3d py-2 flex items-center gap-2">
                  <span class="font-mono font-black text-sky-300 shrink-0">{${esc(k)}}</span>
                  <input type="text" value="${esc(v)}" oninput="StudioV3.setVar('${esc(sid)}','${esc(k)}',this.value)" class="inp-3d flex-1 font-mono py-1 text-xs">
                  <button onclick="StudioV3.delVar('${esc(sid)}','${esc(k)}')" class="btn-3d b-rose py-1 px-2 text-[10px]">🗑</button>
                </div>`).join("")}
            </div>
          </div>`;
      } else if (setupTab === "headers") {
        body = `
          <div class="card-3d space-y-2.5 border-indigo-500/40 text-xs">
            <div class="space-y-1.5">
              <div class="flex items-center justify-between gap-2">
                <span class="font-black text-sky-300">⚡ Bulk Paste All Headers / cURL / JSON (Auto-Split + Cookie Sync)</span>
                ${s.headers.length ? `<button onclick="StudioV3.clearAllHdrs('${esc(sid)}')" class="btn-3d b-rose py-1 px-2 text-[10px]">🗑 Clear</button>` : ""}
              </div>
              <textarea id="rawHdrInp" rows="4" placeholder="Saare headers ek saath paste karein (Chrome DevTools, Key: Value, JSON, ya cURL):&#10;User-Agent: Mozilla/5.0...&#10;Referer: https://...&#10;Cookie: PHPSESSID=... (Cookie bhi auto-split ho jayegi!)" class="inp-3d font-mono text-[11px]"></textarea>
              <button onclick="StudioV3.splitRawHdrs('${esc(sid)}')" class="btn-3d b-amber w-full py-2 font-black">⚡ Auto-Split & Save All Headers + Cookies</button>
            </div>

            <div class="flex flex-wrap gap-1.5 pt-2 border-t border-slate-800">
              <button onclick="StudioV3.addHdr('${esc(sid)}','Authorization','Bearer {{user_token}}')" class="chip-3d">+ Bearer</button>
              <button onclick="StudioV3.addHdr('${esc(sid)}','Client-Service','Appx')" class="chip-3d">+ Appx</button>
              <button onclick="StudioV3.addHdr('${esc(sid)}','Auth-Key','appxapi')" class="chip-3d">+ Auth-Key</button>
              <button onclick="StudioV3.addHdr('${esc(sid)}','Referer','${esc(s.identity.portalUrl || "")}')" class="chip-3d">+ Referer</button>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input id="nHdrK" type="text" placeholder="Single Header Key *" class="inp-3d font-mono">
              <input id="nHdrV" type="text" placeholder="Value" class="inp-3d font-mono">
              <button onclick="StudioV3.addHdr('${esc(sid)}')" class="btn-3d b-green py-2">➕ Add Single</button>
            </div>
            <div class="space-y-2">
              ${s.headers.map((h, i) => editHdrIdx === i ? `
                <div class="row-3d space-y-2">
                  <div class="grid grid-cols-2 gap-2"><input id="eHK_${i}" value="${esc(h.key)}" class="inp-3d font-mono"><input id="eHV_${i}" value="${esc(h.value)}" class="inp-3d font-mono"></div>
                  <div class="flex gap-2"><button onclick="StudioV3.saveHdr('${esc(sid)}',${i})" class="btn-3d b-green flex-1 py-1.5">💾 Save</button><button onclick="StudioV3.editHdr(-1)" class="btn-3d b-slate py-1.5 px-3">Cancel</button></div>
                </div>` : `
                <div class="row-3d flex items-center justify-between gap-2 ${h.enabled === false ? "opacity-50" : ""}">
                  <div class="min-w-0 font-mono truncate"><b class="text-sky-300">${esc(h.key)}:</b> ${esc(h.value)}</div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <div onclick="StudioV3.toggleHdr('${esc(sid)}',${i})" class="sw-3d ${h.enabled !== false ? "on" : ""}"></div>
                    <button onclick="StudioV3.editHdr(${i})" class="btn-3d b-blue py-1 px-2 text-[10px]">✏️</button>
                    <button onclick="StudioV3.delHdr('${esc(sid)}',${i})" class="btn-3d b-rose py-1 px-2 text-[10px]">🗑</button>
                  </div>
                </div>`).join("")}
            </div>
          </div>`;
      } else {
        body = `
          <div class="card-3d space-y-2.5 border-amber-500/40 text-xs">
            <div class="flex gap-2">
              <input id="rawCkInp" type="text" placeholder="Paste raw cookies: a=1; b=2..." class="inp-3d flex-1 font-mono">
              <button onclick="StudioV3.splitRawCk('${esc(sid)}')" class="btn-3d b-amber px-3.5">⚡ Split</button>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input id="nCkN" type="text" placeholder="Cookie Name *" class="inp-3d font-mono">
              <input id="nCkV" type="text" placeholder="Value" class="inp-3d font-mono">
              <button onclick="StudioV3.addCk('${esc(sid)}')" class="btn-3d b-green py-2">🍪 Add</button>
            </div>
            <div class="space-y-2">
              ${s.cookies.map((c, i) => editCkIdx === i ? `
                <div class="row-3d space-y-2">
                  <div class="grid grid-cols-2 gap-2"><input id="eCN_${i}" value="${esc(c.name)}" class="inp-3d font-mono"><input id="eCV_${i}" value="${esc(c.value)}" class="inp-3d font-mono"></div>
                  <div class="flex gap-2"><button onclick="StudioV3.saveCk('${esc(sid)}',${i})" class="btn-3d b-green flex-1 py-1.5">💾 Save</button><button onclick="StudioV3.editCk(-1)" class="btn-3d b-slate py-1.5 px-3">Cancel</button></div>
                </div>` : `
                <div class="row-3d flex items-center justify-between gap-2 ${c.enabled === false ? "opacity-50" : ""}">
                  <div class="min-w-0 font-mono truncate"><b class="text-amber-300">${esc(c.name)}</b> = ${esc(c.value)}</div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <div onclick="StudioV3.toggleCk('${esc(sid)}',${i})" class="sw-3d ${c.enabled !== false ? "on" : ""}"></div>
                    <button onclick="StudioV3.editCk(${i})" class="btn-3d b-blue py-1 px-2 text-[10px]">✏️</button>
                    <button onclick="StudioV3.delCk('${esc(sid)}',${i})" class="btn-3d b-rose py-1 px-2 text-[10px]">🗑</button>
                  </div>
                </div>`).join("")}
            </div>
          </div>`;
      }

      return `
        <div class="flex gap-2 overflow-x-auto pb-1">
          <button onclick="StudioV3.setSetupTab('base')" class="chip-3d ${setupTab === "base" ? "active" : ""}">🌐 Base & Vars</button>
          <button onclick="StudioV3.setSetupTab('headers')" class="chip-3d ${setupTab === "headers" ? "active" : ""}">🧾 Headers (${s.headers.length})</button>
          <button onclick="StudioV3.setSetupTab('cookies')" class="chip-3d ${setupTab === "cookies" ? "active" : ""}">🍪 Cookies (${s.cookies.length})</button>
        </div>
        ${body}`;
    }
  });

  // ==================== FOLDER 2: APIs ====================
  window.SlideRouter.register("studio_apis", {
    title: "🔗 2. APIs",
    subtitle: "Add, Edit, Reorder & 1-Tap Test Any Endpoint",
    render(p) {
      const s = findServer(p.serverId || activeServerId);
      if (!s) return "";
      const sid = s.id;
      const eps = s.endpoints || [];
      return `
        <div class="card-3d space-y-2 border-emerald-500/45 text-xs">
          <div class="font-black text-emerald-300">🪄 Paste Working Browser URL (Auto-Creates {{variables}} & Endpoint!)</div>
          <div class="text-[10.5px] text-slate-300">Browser mein jo link chal raha hai use seedha paste karo (e.g. <code>https://site.com/play.php?course_id=647&video_id=9981</code>) — Studio khud <code>{{course_id}}</code>, <code>{{video_id}}</code> bana kar save kar dega!</div>
          <div class="flex gap-2">
            <input id="magicUrlInp" type="text" placeholder="Paste full working https://... URL here" class="inp-3d flex-1 font-mono text-xs">
            <button onclick="StudioV3.autoBuildFromWorkingUrl('${esc(sid)}')" class="btn-3d b-green px-3.5 shrink-0">🪄 Auto-Build</button>
          </div>
        </div>

        <div class="card-3d space-y-2 border-purple-500/40 text-xs">
          <div class="font-black text-purple-300">➕ Add API Endpoint (Manual)</div>
          <div class="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input id="nEpN" type="text" placeholder="Name * e.g. Courses" class="inp-3d">
            <select id="nEpM" class="inp-3d"><option>GET</option><option>POST</option><option>PUT</option><option>DELETE</option></select>
            <input id="nEpP" type="text" placeholder="/api.php?action=folder&courseId={{course_id}}" class="inp-3d font-mono sm:col-span-2">
            <select id="nEpR" class="inp-3d sm:col-span-2">${Object.entries(ROLES).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join("")}</select>
            <input id="nEpRt" type="text" placeholder="Optional JSON Path e.g. $.data" class="inp-3d font-mono sm:col-span-2">
            <select id="nEpNext" class="inp-3d sm:col-span-2">
              <option value="__auto__">Click Flow: ⚡ Auto Forward</option>
              <option value="__same__">Click Flow: 🔁 Same API (Nested Folder)</option>
              ${eps.map(e => `<option value="${esc(e.id)}">Click Flow: ➔ ${esc(e.name)}</option>`).join("")}
              <option value="__none__">Click Flow: ⛔ Stay Here</option>
            </select>
            <select id="nEpPass" class="inp-3d sm:col-span-2">
              <option value="__auto__">Pass ID Var: ⚡ Auto</option>
              ${["course_id", "subject_id", "topic_id", "folder_id", "video_id", "user_id"].map(v => `<option value="${v}">Pass ID Var: {{${v}}}</option>`).join("")}
            </select>
          </div>
          <textarea id="nEpB" rows="1" placeholder="Optional POST Body JSON" class="inp-3d font-mono text-[11px]"></textarea>
          <button onclick="StudioV3.saveEp('${esc(sid)}')" class="btn-3d b-green w-full py-2">➕ Save API</button>
        </div>

        <div class="space-y-2">
          ${eps.map((ep, i) => {
            const st = epStatusMap[ep.id];
            const phs = getPlaceholders(s, ep);
            if (editEpId === ep.id) {
              return `
                <div class="card-3d space-y-2 border-sky-400 text-xs">
                  <div class="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <input id="edEpN" value="${esc(ep.name)}" class="inp-3d">
                    <select id="edEpM" class="inp-3d">${["GET", "POST", "PUT", "DELETE"].map(m => `<option ${ep.method === m ? "selected" : ""}>${m}</option>`).join("")}</select>
                    <input id="edEpP" value="${esc(ep.path)}" class="inp-3d font-mono sm:col-span-2">
                    <select id="edEpR" class="inp-3d sm:col-span-2">${Object.entries(ROLES).map(([k, v]) => `<option value="${k}" ${ep.role === k ? "selected" : ""}>${esc(v)}</option>`).join("")}</select>
                    <input id="edEpRt" value="${esc(ep.rootPath || "")}" placeholder="Root Path e.g. $.data" class="inp-3d font-mono sm:col-span-2">
                    <select id="edEpNext" class="inp-3d sm:col-span-2">
                      <option value="__auto__" ${(ep.nextEndpointId || "__auto__") === "__auto__" ? "selected" : ""}>Click Flow: ⚡ Auto Forward</option>
                      <option value="__same__" ${ep.nextEndpointId === "__same__" ? "selected" : ""}>Click Flow: 🔁 Same API (Nested Folder)</option>
                      ${eps.map(e => `<option value="${esc(e.id)}" ${ep.nextEndpointId === e.id ? "selected" : ""}>Click Flow: ➔ ${esc(e.name)}</option>`).join("")}
                      <option value="__none__" ${ep.nextEndpointId === "__none__" ? "selected" : ""}>Click Flow: ⛔ Stay Here</option>
                    </select>
                    <select id="edEpPass" class="inp-3d sm:col-span-2">
                      <option value="__auto__" ${(ep.passVar || "__auto__") === "__auto__" ? "selected" : ""}>Pass ID Var: ⚡ Auto</option>
                      ${["course_id", "subject_id", "topic_id", "folder_id", "video_id", "user_id"].map(v => `<option value="${v}" ${ep.passVar === v ? "selected" : ""}>Pass ID Var: {{${v}}}</option>`).join("")}
                    </select>
                  </div>
                  <textarea id="edEpB" rows="2" class="inp-3d font-mono text-[11px]">${esc(ep.body ? (typeof ep.body === "string" ? ep.body : JSON.stringify(ep.body, null, 2)) : "")}</textarea>
                  <div class="flex gap-2"><button onclick="StudioV3.saveEp('${esc(sid)}','${esc(ep.id)}')" class="btn-3d b-green flex-1 py-2">💾 Save</button><button onclick="StudioV3.startEditEp('')" class="btn-3d b-slate py-2 px-4">Cancel</button></div>
                </div>`;
            }
            return `
              <div class="card-3d space-y-1.5 border-purple-500/30 text-xs">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="min-w-0">
                    <span class="px-1.5 py-0.5 rounded bg-indigo-500/25 text-indigo-300 font-black text-[10px]">${esc(ep.method)}</span>
                    <b class="text-white ml-1">${esc(ep.name)}</b>
                    <span class="ml-1 px-1.5 py-0.5 rounded bg-cyan-500/15 text-[10px] font-bold text-cyan-300">${esc(roleLabel(ep.role))}</span>
                    ${st ? `<span class="ml-1 px-1.5 py-0.5 rounded-full text-[9.5px] font-black ${st.ok ? "bg-emerald-500/20 text-emerald-300" : "bg-rose-500/20 text-rose-300"}">${st.ok ? `🟢 ${st.status_code}` : `🔴 ${st.status_code || "ERR"}`}</span>` : ""}
                  </div>
                  <div class="flex gap-1 shrink-0">
                    <button onclick="StudioV3.openAppView('${esc(sid)}','${esc(ep.id)}')" class="btn-3d b-green py-1 px-2.5 text-[10.5px]">⚡ Test</button>
                    <button onclick="StudioV3.moveEp('${esc(sid)}',${i},-1)" class="btn-3d b-slate py-1 px-1.5 text-[10px]" ${i === 0 ? "disabled" : ""}>⬆️</button>
                    <button onclick="StudioV3.moveEp('${esc(sid)}',${i},1)" class="btn-3d b-slate py-1 px-1.5 text-[10px]" ${i === eps.length - 1 ? "disabled" : ""}>⬇️</button>
                    <button onclick="StudioV3.startEditEp('${esc(ep.id)}')" class="btn-3d b-blue py-1 px-2 text-[10px]">✏️</button>
                    <button onclick="StudioV3.delEp('${esc(sid)}','${esc(ep.id)}')" class="btn-3d b-rose py-1 px-2 text-[10px]">🗑</button>
                  </div>
                </div>
                <div class="font-mono text-[10.5px] text-sky-400 break-all bg-[#071022] px-2 py-1 rounded-lg">${esc(buildUrl(s, ep))}</div>
                <div class="text-[10px] font-bold text-purple-300">🎯 Flow: ${esc(flowSummaryText(s, ep))}</div>
                ${phs.length ? `<div class="flex flex-wrap gap-1">${phs.map(k => { const v = lookupVar(s.variables || {}, k); return `<span class="px-2 py-0.5 rounded-full text-[9.5px] font-mono ${v ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-300"}">${v ? `✅ ${esc(k)}=${esc(v.slice(0, 16))}` : `⏳ ${esc(k)}`}</span>`; }).join("")}</div>` : ""}
              </div>`;
          }).join("")}
        </div>`;
    }
  });

  // ==================== FOLDER 3: APP VIEW & LIVE TESTER ====================
  window.SlideRouter.register("studio_app_test", {
    title(p) {
      const s = findServer(p.serverId || activeServerId);
      return s ? `📱 ${s.identity.name}` : "App View";
    },
    subtitle: "Coaching App View + Raw Inspector (0% Render CF Edge)",
    headerRight(p) {
      const sid = p.serverId || activeServerId;
      return `<button onclick="StudioV3.setViewMode('${viewMode === "app" ? "raw" : "app"}')" class="btn-3d ${viewMode === "app" ? "b-blue" : "b-purple"} py-1.5 px-3 text-xs">${viewMode === "app" ? "🔧 Raw" : "📱 App"}</button>`;
    },
    render(p) {
      const s = findServer(p.serverId || activeServerId);
      if (!s) return "";
      const sid = s.id;
      const b = lastBundle;

      const modeBar = `
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div class="flex gap-1.5">
            <button onclick="StudioV3.setExecMode('cf_edge')" class="chip-3d ${execMode === "cf_edge" ? "active" : ""}">☁️ CF Edge</button>
            <button onclick="StudioV3.setExecMode('direct')" class="chip-3d ${execMode === "direct" ? "active" : ""}">⚡ Direct</button>
            <button onclick="StudioV3.setExecMode('render')" class="chip-3d ${execMode === "render" ? "active" : ""}">🐍 Render</button>
          </div>
          ${b && !b.preflightBlocked ? `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-black ${b.ok ? "bg-emerald-500/20 text-emerald-300" : "bg-rose-500/20 text-rose-300"}">${b.ok ? "🟢" : "🔴"} ${b.status_code} • ${b.latency_ms}ms • ${esc(b.via)}</span>` : ""}
        </div>`;

      if (viewMode === "app") {
        return `${modeBar}${renderAppBody(s, b)}`;
      }

      // RAW / HEADERS / COOKIES INSPECTOR VIEW
      const harvested = (b && b.harvested) ? Object.entries(b.harvested) : [];
      return `
        ${modeBar}
        ${b ? `
          <div class="card-3d space-y-3 border-sky-500/40 text-xs">
            <div class="font-mono text-[11px] text-sky-300 break-all bg-[#071022] p-2 rounded-xl">[${esc(b.method)}] ${esc(b.url)}</div>
            ${harvested.length ? `
              <div class="flex flex-wrap gap-1.5">
                ${harvested.map(([k, v]) => `<span class="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono text-[10.5px]">✅ ${esc(k)}=${esc(String(v).slice(0, 32))}</span>`).join("")}
              </div>` : ""}
            ${(b.captured_cookies || []).length ? `
              <div class="space-y-1">
                <div class="font-black text-amber-300">🍪 Captured Cookies (Tap to Save)</div>
                ${b.captured_cookies.map(c => `<div class="row-3d py-1.5 flex items-center justify-between gap-2"><span class="font-mono truncate">${esc(c.name)}=${esc(c.value)}</span><button onclick="StudioV3.saveCapturedCk('${esc(sid)}','${esc(c.name)}','${esc(c.value)}')" class="btn-3d b-amber py-1 px-2 text-[10px]">+ Save</button></div>`).join("")}
              </div>` : ""}
            <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
              <div><div class="font-bold text-slate-400 mb-1">Sent Headers</div><pre class="p-2 rounded-xl bg-[#050a16] text-[10px] text-sky-300 overflow-x-auto max-h-32 m-0">${esc(JSON.stringify(b.sent_headers || {}, null, 2))}</pre></div>
              <div><div class="font-bold text-slate-400 mb-1">Response Headers</div><pre class="p-2 rounded-xl bg-[#050a16] text-[10px] text-emerald-300 overflow-x-auto max-h-32 m-0">${esc(JSON.stringify(b.response_headers || {}, null, 2))}</pre></div>
            </div>
            <div>
              <div class="flex justify-between items-center mb-1"><span class="font-bold text-slate-400">Raw Response</span><button onclick="StudioV3.copyText(document.getElementById('v6Raw').textContent,'Copied')" class="btn-3d b-slate py-1 px-2 text-[10px]">📋 Copy</button></div>
              <pre id="v6Raw" class="p-2.5 rounded-xl bg-[#050a16] text-[10.5px] text-slate-200 overflow-x-auto max-h-72 m-0">${esc(b.raw_body || "(Empty)")}</pre>
            </div>
          </div>

          <!-- 🧠 ADMIN HELP PANEL BELOW RAW DATA (VISUAL RAW KEY -> ENDPOINT VARIABLE MAPPER!) -->
          <div class="card-3d space-y-3 border-emerald-500/45 text-xs">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div class="font-black text-sm text-emerald-300">🧠 Admin Help — Raw Data Se Kaunsa Variable Endpoint Mein Daalein</div>
                <div class="text-[11px] text-slate-300 font-semibold">Seedha samjhein: Left mein <b>Raw Data ki Key/Value</b> hai ➔ Right mein wahi <b>Variable</b> jo aapko agle Endpoint mein daalna hai!</div>
              </div>
              <span class="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-black text-[10px]">${(b.adminHints || []).length} Fields</span>
            </div>

            <!-- 1-GLANCE CHEAT SHEET: TOP PICKABLE IDs & LINKS -->
            ${((b.adminHints || []).filter(h => h.priority <= 2)).length ? `
              <div class="row-3d space-y-2 border-amber-400/45 bg-amber-950/20">
                <div class="font-black text-amber-300 text-[11px]">🎯 Quick Map: Is Response Se Yeh IDs / Links Pick Kar Sakte Hain</div>
                <div class="space-y-1.5">
                  ${(b.adminHints || []).filter(h => h.priority <= 2).slice(0, 6).map(h => `
                    <div class="flex flex-wrap items-center justify-between gap-1.5 bg-[#060d1f] px-2.5 py-1.5 rounded-xl border border-slate-800">
                      <div class="min-w-0 font-mono text-[10.5px]">
                        <span class="text-amber-300 font-black">${esc(h.badge)}</span>
                        <span class="text-white ml-1">"${esc(h.key)}":</span>
                        <span class="text-emerald-300 ml-1">"${esc(h.sample.slice(0, 26))}${h.sample.length > 26 ? "..." : ""}"</span>
                      </div>
                      <div class="flex items-center gap-1.5 shrink-0">
                        <span class="text-slate-400 font-black">➔</span>
                        <button onclick="StudioV3.copyText('{{${esc(h.varName)}}}','Copied {{${esc(h.varName)}}}')" class="px-2 py-0.5 rounded-lg bg-sky-500/25 border border-sky-400/40 text-sky-200 font-mono font-black text-[10.5px] cursor-pointer">{{${esc(h.varName)}}}</button>
                        ${h.paramSample ? `<button onclick="StudioV3.copyText('${esc(h.paramSample)}','Copied ${esc(h.paramSample)}')" class="px-2 py-0.5 rounded-lg bg-indigo-500/20 text-indigo-200 font-mono text-[10px] cursor-pointer" title="Copy URL param">📋 ${esc(h.paramSample)}</button>` : ""}
                      </div>
                    </div>`).join("")}
                </div>
              </div>` : ""}

            <!-- TARGET ENDPOINT SELECTOR FOR 1-TAP DIRECT INSERT -->
            <div class="row-3d flex flex-wrap items-center gap-2 border-indigo-500/35">
              <span class="font-black text-indigo-300 text-[10.5px] shrink-0">🔗 Insert Target Endpoint:</span>
              <select onchange="StudioV3.setAdminTargetEp(this.value)" class="inp-3d flex-1 py-1 text-xs font-bold">
                ${(s.endpoints || []).map(e => {
                  const defaultTgt = adminTargetEpId || (s.endpoints.find(x => x.id !== b.endpointId) || s.endpoints[0] || {}).id;
                  return `<option value="${esc(e.id)}" ${defaultTgt === e.id ? "selected" : ""}>[${esc(e.method)}] ${esc(e.name)} (${esc(e.path.slice(0, 32))})</option>`;
                }).join("")}
              </select>
            </div>

            <!-- Active Saved Variables Bar -->
            <div class="row-3d space-y-1.5 border-sky-500/35">
              <div class="font-black text-sky-300 text-[10px] uppercase">⚡ Saved Variables (Tap to Copy)</div>
              <div class="flex flex-wrap gap-1.5">
                ${["course_id", "subject_id", "topic_id", "folder_id", "video_id", "video_url", "pdf_url", "user_id", "user_token"].map(vk => {
                  const vv = lookupVar(s.variables || {}, vk);
                  return `<button onclick="StudioV3.copyText('{{${vk}}}','Copied {{${vk}}}')" class="px-2 py-1 rounded-lg font-mono text-[10px] font-bold border cursor-pointer ${vv ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300" : "bg-slate-900 border-slate-700 text-slate-400"}">{{${vk}}}${vv ? ` = ${esc(vv.slice(0, 16))}` : ""}</button>`;
                }).join("")}
              </div>
              ${lookupVar(s.variables || {}, "video_url") ? `
                <div class="pt-1 flex flex-wrap items-center gap-2">
                  <button onclick="StudioV3.setViewMode('app'); StudioV3.playVideo('${esc(sid)}','Video Preview','${esc(lookupVar(s.variables || {}, "video_url"))}','${esc(lookupVar(s.variables || {}, "pdf_url"))}')" class="btn-3d b-green py-1.5 px-3 text-[11px]">▶️ Play {{video_url}}</button>
                  <span class="font-mono text-[10px] text-sky-300 truncate flex-1">${esc(lookupVar(s.variables || {}, "video_url"))}</span>
                </div>` : ""}
            </div>

            <input type="text" value="${esc(adminHelpSearch)}" oninput="StudioV3.setAdminHelpSearch(this.value)" placeholder="🔍 Filter key ya value (e.g. id, video, url, thumb, pdf)..." class="inp-3d py-1.5 text-xs">

            <div class="space-y-2 max-h-96 overflow-y-auto pr-0.5">
              ${((b.adminHints || []).filter(h => !adminHelpSearch || `${h.key} ${h.varName} ${h.sample} ${h.badge}`.toLowerCase().includes(adminHelpSearch))).map(h => {
                const encKey = encodeURIComponent(h.itemFieldKey);
                const encPath = encodeURIComponent(h.jsonPath);
                const encVal = encodeURIComponent(h.sample);
                const isHot = h.priority === 1;
                return `
                  <div class="row-3d space-y-1.5 ${isHot ? "border-emerald-400/55" : ""}">
                    <div class="flex flex-wrap items-center justify-between gap-1.5">
                      <div class="min-w-0">
                        <span class="px-1.5 py-0.5 rounded bg-indigo-500/25 text-indigo-200 font-black text-[9.5px]">${esc(h.badge)}</span>
                        <b class="font-mono text-white ml-1">"${esc(h.key)}"</b>
                        <span class="font-mono text-[10px] text-slate-400 ml-1">(${esc(h.jsonPath)})</span>
                      </div>
                      <span class="px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 font-mono font-black text-[10px]">➔ {{${esc(h.varName)}}}</span>
                    </div>
                    <div class="font-mono text-[10.5px] text-emerald-300 bg-[#050a16] px-2 py-1 rounded-lg break-all">${esc(h.sample.slice(0, 140))}${h.sample.length > 140 ? "..." : ""}</div>
                    <div class="text-[10.5px] text-amber-200">💡 ${esc(h.explain)}</div>
                    <div class="flex flex-wrap gap-1.5 pt-0.5">
                      <button onclick="StudioV3.insertVarIntoEndpoint('${esc(sid)}','${esc(h.varName)}','${esc(h.key)}')" class="btn-3d b-green py-1 px-2.5 text-[10px]">➕ Add to Endpoint</button>
                      <button onclick="StudioV3.copyText('{{${esc(h.varName)}}}','Copied {{${esc(h.varName)}}}')" class="btn-3d b-slate py-1 px-2 text-[10px]">📋 {{${esc(h.varName)}}}</button>
                      <button onclick="StudioV3.bindRawField('${esc(sid)}','${esc(b.endpointId)}','course_id','${encKey}','${encPath}','${encVal}')" class="btn-3d b-blue py-1 px-2 text-[10px]">🎓 1.Course</button>
                      <button onclick="StudioV3.bindRawField('${esc(sid)}','${esc(b.endpointId)}','subject_id','${encKey}','${encPath}','${encVal}')" class="btn-3d b-cyan py-1 px-2 text-[10px]">📚 2.Subject</button>
                      <button onclick="StudioV3.bindRawField('${esc(sid)}','${esc(b.endpointId)}','topic_id','${encKey}','${encPath}','${encVal}')" class="btn-3d b-amber py-1 px-2 text-[10px]">🗂️ 3.Topic</button>
                      <button onclick="StudioV3.bindRawField('${esc(sid)}','${esc(b.endpointId)}','video_id','${encKey}','${encPath}','${encVal}')" class="btn-3d b-purple py-1 px-2 text-[10px]">🆔 4.Class ID</button>
                      <button onclick="StudioV3.bindRawField('${esc(sid)}','${esc(b.endpointId)}','video_url','${encKey}','${encPath}','${encVal}')" class="btn-3d b-green py-1 px-2 text-[10px]">🎬 Video URL</button>
                      <button onclick="StudioV3.bindRawField('${esc(sid)}','${esc(b.endpointId)}','pdf_url','${encKey}','${encPath}','${encVal}')" class="btn-3d b-amber py-1 px-2 text-[10px]">📄 PDF</button>
                      <button onclick="StudioV3.bindRawField('${esc(sid)}','${esc(b.endpointId)}','thumbnail','${encKey}','${encPath}','${encVal}')" class="btn-3d b-slate py-1 px-2 text-[10px]">🖼️ Thumb</button>
                    </div>
                  </div>`;
              }).join("") || `<div class="text-center py-4 text-slate-400">Is filter mein koi field nahi mila.</div>`}
            </div>
          </div>` : `<div class="card-3d text-center py-8 text-xs text-slate-400"><button onclick="StudioV3.runTest('${esc(sid)}')" class="btn-3d b-green">▶ Run Fetch</button></div>`}`;
    },
    onMount(p) {
      startStudioIstTicker();
      const sid = p.serverId || activeServerId;
      if (sid && !lastBundle) window.StudioV3.runTest(sid);
    }
  });

  // ==================== FOLDER 4: PUBLISH, LIVE WEBSITE CODE DOWNLOAD & JSON ====================
  window.SlideRouter.register("studio_publish", {
    title: "🚀 4. Publish & Live Code",
    subtitle: "Publish to All Coachings + Download Ready Website Code (Host Anywhere)",
    render(p) {
      const s = findServer(p.serverId || activeServerId);
      if (!s) return "";
      const sid = s.id;
      const pub = s.publish || {};
      return `
        <input id="ssV6Upload" type="file" accept="application/json,.json" class="hidden" onchange="StudioV3.onFileUpload(event)">

        <div class="card-3d space-y-3 border-emerald-500/40 text-xs">
          <div class="font-black text-sm text-emerald-300">🚀 Owner OS Publish & Sync</div>
          <label class="flex items-center gap-2 font-bold text-emerald-300 cursor-pointer"><input id="pubSpawn" type="checkbox" ${pub.spawnFolder !== false ? "checked" : ""} class="accent-emerald-500"><span>Home Dashboard par bhi 3D Folder banayein</span></label>
          <div class="flex flex-wrap gap-2">
            <button onclick="StudioV3.publish('${esc(sid)}', true)" class="btn-3d b-green flex-1 py-3 text-sm">🚀 Publish to All Coachings</button>
            ${pub.published ? `<button onclick="StudioV3.publish('${esc(sid)}', false)" class="btn-3d b-amber py-3 px-4">⏸ Unpublish</button>` : ""}
          </div>
        </div>

        <div class="card-3d space-y-3 border-sky-400/50 text-xs">
          <div>
            <div class="font-black text-sm text-sky-300">🌐 Download Live Website Code (Kahin Bhi Host Karein!)</div>
            <div class="text-[11px] text-slate-300 font-semibold mt-0.5">
              Jo server aapne yahan set & publish kiya hai, uska exact <b>Batches-Only Flagship UI</b> (Fixed Top IST Timing Bar + Sky-Blue/Dark Mode + HLS Video Player + Borderless PDF Viewer) download karke sidha <b>GitHub Pages, Netlify, Vercel, Cloudflare Pages ya Android APK</b> mein live kar sakte hain!
            </div>
          </div>

          <div class="flex flex-wrap gap-4">
            <label class="flex items-center gap-2 font-bold text-amber-300 cursor-pointer"><input id="expIncAuth" type="checkbox" checked class="accent-amber-500"><span>🔐 Include Headers & Cookies</span></label>
            <label class="flex items-center gap-2 font-bold text-sky-300 cursor-pointer"><input id="expSkyTheme" type="checkbox" checked class="accent-sky-500"><span>☀️ Default Sky-Blue Theme</span></label>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button onclick="StudioV3.downloadSingleFileSite('${esc(sid)}')" class="btn-3d b-green py-3 text-xs font-black">🌐 1-File Live Site (index.html)</button>
            <button onclick="StudioV3.downloadModularSiteZip('${esc(sid)}')" class="btn-3d b-cyan py-3 text-xs font-black">📦 Modular 4-File ZIP</button>
            <button onclick="StudioV3.previewStandaloneSite('${esc(sid)}')" class="btn-3d b-purple py-3 text-xs font-black">👁️ Live Preview</button>
          </div>

          <div class="row-3d text-[10.5px] text-slate-300 space-y-0.5 border-sky-500/25">
            <div><b>• 1-File Site:</b> Sirf <code>index.html</code> upload karein — turant live!</div>
            <div><b>• Modular ZIP:</b> Clean separate <code>index.html</code> + <code>style.css</code> + <code>app.js</code> + <code>config.json</code> (GitHub/Termux par edit karna super easy).</div>
          </div>
        </div>

        <div class="card-3d space-y-2.5 border-slate-700/80 text-xs">
          <div class="font-black text-slate-300">📂 JSON Backup & Server Actions</div>
          <div class="grid grid-cols-2 sm:grid-cols-5 gap-2">
            <button onclick="StudioV3.exportFormat('${esc(sid)}')" class="btn-3d b-cyan py-2">📥 Export Filled</button>
            <button onclick="StudioV3.exportFormat('')" class="btn-3d b-blue py-2">📄 Empty Format</button>
            <button onclick="StudioV3.triggerUpload('${esc(sid)}')" class="btn-3d b-purple py-2">📤 Import JSON</button>
            <button onclick="StudioV3.clone('${esc(sid)}')" class="btn-3d b-slate py-2">📋 Clone</button>
            <button onclick="StudioV3.remove('${esc(sid)}')" class="btn-3d b-rose py-2">🗑 Delete</button>
          </div>
        </div>`;
    }
  });

  // ==================== FOLDER 5: ERRORS ====================
  window.SlideRouter.register("studio_errors", {
    title: "🚨 5. Error Logs",
    subtitle: "Real Failed Requests Only • 1-Tap Retry & JSON Export",
    headerRight(p) {
      const sid = p.serverId || activeServerId;
      return `<button onclick="StudioV3.exportLogs('${esc(sid)}')" class="btn-3d b-cyan py-1.5 px-2.5 text-xs">📥 JSON</button><button onclick="StudioV3.clearLogs('${esc(sid)}')" class="btn-3d b-rose py-1.5 px-2.5 text-xs">🗑</button>`;
    },
    render(p) {
      const sid = p.serverId || activeServerId;
      const rows = logs.filter(l => l.serverId === sid);
      return `
        <div class="space-y-2.5">
          ${rows.length ? rows.map(l => `
            <div class="card-3d space-y-1.5 border-rose-500/40 text-xs">
              <div class="flex items-center justify-between gap-2">
                <b class="text-rose-400">[${esc(l.method)}] HTTP ${esc(l.status)} • ${esc(l.latencyMs)}ms</b>
                <div class="flex items-center gap-1.5"><span class="text-[10px] text-slate-400">${esc(l.at)}</span><button onclick="StudioV3.openAppView('${esc(sid)}','${esc(l.endpointId)}')" class="btn-3d b-blue py-1 px-2 text-[10px]">🔁 Retry</button></div>
              </div>
              <div class="font-mono text-[10.5px] text-sky-400 break-all">${esc(l.url)}</div>
              <div class="text-amber-200 text-[11px]">💡 ${esc(l.hint || l.errorMessage)}</div>
              ${l.preview ? `<pre class="p-2 rounded-xl bg-[#050a16] text-[10px] text-slate-300 overflow-x-auto max-h-24 m-0">${esc(l.preview)}</pre>` : ""}
            </div>`).join("") : `<div class="card-3d text-center py-10 text-xs text-emerald-400 font-bold">✅ Zero Errors!</div>`}
        </div>`;
    }
  });

  // ==================== FOLDER 6: ADVANCED A-TO-Z DETAILS & LIVE EDITOR ====================
  window.SlideRouter.register("studio_details_edit", {
    title(p) {
      const s = findServer(p.serverId || activeServerId);
      return s ? `📋 ${s.identity.name || s.id}` : "Details & Edit";
    },
    subtitle: "A-to-Z Full Details Inspector + Advanced Visual & JSON Editor",
    headerRight(p) {
      const sid = p.serverId || activeServerId;
      return `
        <button onclick="StudioV3.setDetailsMode('${detailsMode === "view" ? "edit" : "view"}')" class="btn-3d ${detailsMode === "view" ? "b-amber" : "b-blue"} py-1.5 px-3 text-xs">${detailsMode === "view" ? "✏️ Edit" : "👁️ Details"}</button>
        <button onclick="StudioV3.exportFormat('${esc(sid)}')" class="btn-3d b-cyan py-1.5 px-2.5 text-xs" title="Export Filled JSON">📥</button>
      `;
    },
    render(p) {
      const s = findServer(p.serverId || activeServerId);
      if (!s) return `<div class="card-3d text-center py-10 text-rose-400 font-bold">Server nahi mila.</div>`;
      const sid = s.id;
      const comp = computeServerCompletion(s);
      const q = detailsSearch;

      const inp = (label, dotPath, val, ph = "", mono = false, type = "text") => `
        <div>
          <label class="font-bold text-slate-300 text-[10.5px]">${esc(label)}</label>
          <input type="${type}" value="${esc(val ?? "")}" placeholder="${esc(ph)}" oninput="StudioV3.setPathVal('${escJs(sid)}','${dotPath}',this.value,${type === "number"})" class="inp-3d mt-0.5 py-1.5 text-xs ${mono ? "font-mono" : ""}">
        </div>`;

      const chk = (label, dotPath, val, color = "text-emerald-300") => `
        <label class="flex items-center gap-2 font-bold ${color} cursor-pointer">
          <input type="checkbox" ${val ? "checked" : ""} onchange="StudioV3.setPathVal('${escJs(sid)}','${dotPath}',this.checked,false)" class="w-4 h-4 accent-emerald-500">
          <span>${esc(label)}</span>
        </label>`;

      const renderKvSection = (title, icon, editAction, pairs) => {
        const filteredPairs = pairs.filter(([k, v]) => !q || `${title} ${k} ${v}`.toLowerCase().includes(q));
        if (q && !filteredPairs.length) return "";
        const filledCnt = pairs.filter(([, v]) => String(v ?? "").trim() !== "" && v !== false && v !== 0).length;
        return `
          <div class="card-3d space-y-2.5 border-sky-500/35 text-xs">
            <div class="flex items-center justify-between gap-2">
              <div class="font-black text-sm text-sky-300">${icon} ${esc(title)} <span class="text-[10px] text-slate-400 font-bold">(${filledCnt}/${pairs.length})</span></div>
              <button onclick="${editAction}" class="btn-3d b-amber py-1 px-2.5 text-[10.5px]">✏️ Edit</button>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
              ${filteredPairs.map(([k, v]) => {
                const isSet = String(v ?? "").trim() !== "" && v !== false && v !== 0;
                const disp = typeof v === "boolean" ? (v ? "ON" : "OFF") : (Array.isArray(v) ? (v.length ? v.join(", ") : "—") : (String(v ?? "").trim() || "—"));
                return `
                  <div class="row-3d py-1.5 px-2.5 ${isSet ? "border-emerald-500/30" : "opacity-65"}">
                    <div class="text-[9.5px] font-mono font-black text-slate-400">${esc(k)}</div>
                    <div class="font-mono text-[11px] ${isSet ? "text-white font-bold" : "text-slate-500"} break-all mt-0.5">${esc(disp.slice(0, 140))}</div>
                  </div>`;
              }).join("")}
            </div>
          </div>`;
      };

      // TOP BAR (Shared in View & Edit modes)
      const topBar = `
        <input id="ssV6Upload" type="file" accept="application/json,.json" class="hidden" onchange="StudioV3.onFileUpload(event)">
        <div class="card-3d space-y-2.5 border-amber-400/45 text-xs">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div class="font-black text-sm text-white">${esc(s.identity.icon || "🖥️")} ${esc(s.identity.name || "Untitled Blank Server")} <span class="font-mono text-[10.5px] text-sky-300">(${esc(sid)})</span></div>
              <div class="text-[11px] text-slate-300 font-bold mt-0.5">A-to-Z Progress: <b class="text-emerald-400">${comp.filled}/${comp.total} (${comp.pct}%)</b> • ${s.endpoints.length} APIs • ${s.headers.length} Hdrs • ${s.cookies.length} Cks</div>
            </div>
            <div class="flex flex-wrap gap-1.5">
              <button onclick="StudioV3.setDetailsMode('view')" class="chip-3d ${detailsMode === "view" ? "active" : ""}">👁️ Full Details</button>
              <button onclick="StudioV3.setDetailsMode('edit')" class="chip-3d ${detailsMode === "edit" ? "active" : ""}">✏️ A-to-Z Edit</button>
            </div>
          </div>
          <div class="w-full h-2 bg-[#050a16] rounded-full overflow-hidden border border-slate-700">
            <div class="h-full bg-gradient-to-r from-sky-400 to-emerald-400" style="width:${Math.max(comp.pct, 2)}%"></div>
          </div>
          <div class="flex flex-wrap gap-1.5">
            <button onclick="StudioV3.exportFormat('')" class="btn-3d b-blue py-1.5 px-2.5 text-[10.5px]">📄 Empty A-to-Z Format</button>
            <button onclick="StudioV3.exportFormat('${esc(sid)}')" class="btn-3d b-cyan py-1.5 px-2.5 text-[10.5px]">📥 Export This Server</button>
            <button onclick="StudioV3.triggerUpload('${esc(sid)}')" class="btn-3d b-purple py-1.5 px-2.5 text-[10.5px]">📤 Upload & Auto-Fill</button>
            <button onclick="StudioV3.openAppView('${esc(sid)}')" class="btn-3d b-green py-1.5 px-2.5 text-[10.5px]">📱 App View</button>
          </div>
        </div>`;

      // ==================== MODE 1: FULL A-TO-Z DETAILS VIEW ====================
      if (detailsMode === "view") {
        const fmFlat = [
          ...Object.entries(s.fieldMapping.course || {}).map(([k, v]) => [`course.${k}`, v]),
          ...Object.entries(s.fieldMapping.folder || {}).map(([k, v]) => [`folder.${k}`, v]),
          ...Object.entries(s.fieldMapping.lesson || {}).map(([k, v]) => [`lesson.${k}`, v])
        ];
        const rcPairs = [
          ["format", s.responseContract.format],
          ["successKey", s.responseContract.successKey],
          ["successValues", s.responseContract.successValues],
          ["dataWrapperPaths", s.responseContract.dataWrapperPaths],
          ["errorMessagePaths", s.responseContract.errorMessagePaths],
          ["pagination.enabled", s.responseContract.pagination.enabled],
          ["pagination.pageParam", s.responseContract.pagination.pageParam],
          ["pagination.limitParam", s.responseContract.pagination.limitParam],
          ["pagination.nextCursorPath", s.responseContract.pagination.nextCursorPath],
          ["pagination.totalPath", s.responseContract.pagination.totalPath]
        ];

        return `
          ${topBar}
          <input type="text" value="${esc(detailsSearch)}" oninput="StudioV3.setDetailsSearch(this.value)" placeholder="🔍 Filter A-to-Z details (e.g. upi, proxy, aes, video, apk, token)..." class="inp-3d text-xs">

          ${renderKvSection("1. Identity & Social Links", "🪪", "StudioV3.setDetailsTab('identity')", Object.entries(s.identity || {}))}
          ${renderKvSection("2. Server, Proxy & Encryption", "🌐", "StudioV3.setDetailsTab('server')", Object.entries(s.server || {}))}
          ${renderKvSection("3. Auth & Token Capture", "🔐", "StudioV3.setDetailsTab('auth')", Object.entries(s.auth || {}))}
          ${renderKvSection("4. Variables", "🧩", `StudioV3.setSetupTab('base'); SlideRouter.open('studio_setup',{serverId:'${escJs(sid)}'})`, Object.entries(s.variables || {}))}

          <!-- Headers, Cookies & Endpoints Summary -->
          <div class="card-3d space-y-2 border-indigo-500/40 text-xs">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="font-black text-sm text-indigo-300">🔗 5. Headers (${s.headers.length}) • Cookies (${s.cookies.length}) • APIs (${s.endpoints.length})</div>
              <div class="flex gap-1.5">
                <button onclick="StudioV3.setSetupTab('headers'); SlideRouter.open('studio_setup',{serverId:'${escJs(sid)}'})" class="btn-3d b-blue py-1 px-2 text-[10px]">✏️ Headers/Cookies</button>
                <button onclick="SlideRouter.open('studio_apis',{serverId:'${escJs(sid)}'})" class="btn-3d b-purple py-1 px-2 text-[10px]">✏️ APIs</button>
              </div>
            </div>
            ${s.endpoints.length ? s.endpoints.map(e => `
              <div class="row-3d py-1.5 flex flex-wrap items-center justify-between gap-2">
                <div class="min-w-0 font-mono text-[10.5px]"><b class="text-indigo-300">[${esc(e.method)}]</b> <b class="text-white">${esc(e.name)}</b> <span class="text-sky-400">${esc(e.path)}</span></div>
                <span class="text-[10px] text-purple-300 font-bold">${esc(flowSummaryText(s, e))}</span>
              </div>`).join("") : `<div class="text-slate-400">Abhi koi API endpoint added nahi hai.</div>`}
          </div>

          ${renderKvSection("6. Response Contract & Pagination", "📦", "StudioV3.setDetailsTab('mapping')", rcPairs)}
          ${renderKvSection("7. Field Mapping (Course / Folder / Lesson)", "🗺️", "StudioV3.setDetailsTab('mapping')", fmFlat)}
          ${renderKvSection("8. Media & Video Player", "🎬", "StudioV3.setDetailsTab('media')", Object.entries(s.mediaAndPlayer || {}))}
          ${renderKvSection("9. App & Security Controls", "📱", "StudioV3.setDetailsTab('appsec')", Object.entries(s.appAndSecurity || {}))}
          ${renderKvSection("10. Payments, UPI & Store", "💰", "StudioV3.setDetailsTab('payments')", Object.entries(s.paymentsAndStore || {}))}
          ${renderKvSection("11. Custom Fields, Notes & Publish", "🧩", "StudioV3.setDetailsTab('payments')", [
            ...Object.entries(s.additionalDetails.customFields || {}).map(([k, v]) => [`custom.${k}`, v]),
            ["notes", s.additionalDetails.notes],
            ...Object.entries(s.publish || {}).map(([k, v]) => [`publish.${k}`, v])
          ])}
        `;
      }

      // ==================== MODE 2: ADVANCED A-TO-Z LIVE EDITOR ====================
      const TABS = [
        ["identity", "🪪 Identity"],
        ["server", "🌐 Server"],
        ["auth", "🔐 Auth"],
        ["mapping", "🗺️ Contract & Map"],
        ["media", "🎬 Media"],
        ["appsec", "📱 App & Sec"],
        ["payments", "💰 Pay & Extra"],
        ["rawjson", "{ } Live JSON"]
      ];

      let editorBody = "";
      if (detailsEditTab === "identity") {
        editorBody = `
          <div class="card-3d space-y-2.5 border-sky-500/40 text-xs">
            <div class="font-black text-sm text-sky-300">🪪 Identity, Branding & Social Links (0ms Auto-Save)</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              ${inp("Name *", "identity.name", s.identity.name, "Coaching / App Name")}
              ${inp("Slug", "identity.slug", s.identity.slug, "url_slug", true)}
              ${inp("Tagline", "identity.tagline", s.identity.tagline, "Short subtitle")}
              ${inp("Category", "identity.category", s.identity.category, "SSC / Police / State")}
              ${inp("Type", "identity.type", s.identity.type, "coaching_website / android_app")}
              ${inp("Icon Emoji", "identity.icon", s.identity.icon, "🏫")}
              <div>
                <label class="font-bold text-slate-300 text-[10.5px]">3D Folder Color</label>
                <select onchange="StudioV3.setPathVal('${escJs(sid)}','identity.color',this.value,false)" class="inp-3d mt-0.5 py-1.5 text-xs">
                  <option value="">-- Select --</option>
                  ${["blue", "cyan", "indigo", "green", "amber", "purple", "rose", "teal"].map(c => `<option value="${c}" ${s.identity.color === c ? "selected" : ""}>${c.toUpperCase()}</option>`).join("")}
                </select>
              </div>
              ${inp("Logo URL", "identity.logoUrl", s.identity.logoUrl, "https://...", true)}
              ${inp("Banner URL", "identity.bannerUrl", s.identity.bannerUrl, "https://...", true)}
              ${inp("Portal Website URL", "identity.portalUrl", s.identity.portalUrl, "https://...", true)}
              ${inp("Asset / Image Base URL", "identity.assetBaseUrl", s.identity.assetBaseUrl, "https://...", true)}
              ${inp("APK Download URL", "identity.appDownloadUrl", s.identity.appDownloadUrl, "https://...", true)}
              ${inp("Share URL", "identity.shareUrl", s.identity.shareUrl, "https://...", true)}
              ${inp("Telegram URL", "identity.telegramUrl", s.identity.telegramUrl, "https://t.me/...", true)}
              ${inp("WhatsApp URL", "identity.whatsappUrl", s.identity.whatsappUrl, "https://wa.me/...", true)}
              ${inp("Support Phone", "identity.supportPhone", s.identity.supportPhone, "")}
              ${inp("Support Email", "identity.supportEmail", s.identity.supportEmail, "")}
            </div>
          </div>`;
      } else if (detailsEditTab === "server") {
        editorBody = `
          <div class="card-3d space-y-2.5 border-emerald-500/40 text-xs">
            <div class="font-black text-sm text-emerald-300">🌐 Server, Proxy & Crypto Settings</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              ${inp("API Base URL (HTTPS) *", "server.baseUrl", s.server.baseUrl, "https://...", true)}
              ${inp("API Prefix", "server.apiPrefix", s.server.apiPrefix, "/api/v1", true)}
              ${inp("CF Proxy Worker URL", "server.proxyWorkerUrl", s.server.proxyWorkerUrl, "https://...workers.dev/proxy", true)}
              ${inp("HLS Stream Proxy URL", "server.hlsProxyUrl", s.server.hlsProxyUrl, "https://...", true)}
              ${inp("Timeout (ms)", "server.timeoutMs", s.server.timeoutMs, "12000", true, "number")}
              ${inp("Retries", "server.retries", s.server.retries, "1", true, "number")}
              <div>
                <label class="font-bold text-slate-300 text-[10.5px]">Decrypt / Decode Mode</label>
                <select onchange="StudioV3.setPathVal('${escJs(sid)}','server.decryptMode',this.value,false)" class="inp-3d mt-0.5 py-1.5 text-xs">
                  <option value="" ${!s.server.decryptMode ? "selected" : ""}>Plain JSON / Text</option>
                  <option value="base64_json" ${s.server.decryptMode === "base64_json" ? "selected" : ""}>Base64 → JSON</option>
                  <option value="aes_cbc" ${s.server.decryptMode === "aes_cbc" ? "selected" : ""}>AES-CBC</option>
                </select>
              </div>
              ${inp("AES Key", "server.aesKey", s.server.aesKey, "", true)}
              ${inp("AES IV", "server.aesIv", s.server.aesIv, "", true)}
              ${inp("HMAC Secret", "server.hmacSecret", s.server.hmacSecret, "", true)}
            </div>
            <div class="flex flex-wrap gap-4 pt-1">
              ${chk("Use CF Proxy By Default", "server.useProxyByDefault", s.server.useProxyByDefault, "text-amber-300")}
              ${chk("SSL Verify", "server.sslVerify", s.server.sslVerify, "text-sky-300")}
            </div>
          </div>`;
      } else if (detailsEditTab === "auth") {
        editorBody = `
          <div class="card-3d space-y-2.5 border-indigo-500/40 text-xs">
            <div class="font-black text-sm text-indigo-300">🔐 Auth, Session Capture & HP11 Binding</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              ${inp("Auth Type", "auth.type", s.auth.type, "bearer / cookie / api_key / none")}
              <div>
                <label class="font-bold text-slate-300 text-[10.5px]">Login / Verify Endpoint</label>
                <select onchange="StudioV3.setPathVal('${escJs(sid)}','auth.loginEndpointId',this.value,false)" class="inp-3d mt-0.5 py-1.5 text-xs">
                  <option value="">-- Select Endpoint --</option>
                  ${s.endpoints.map(e => `<option value="${esc(e.id)}" ${s.auth.loginEndpointId === e.id ? "selected" : ""}>${esc(e.name)}</option>`).join("")}
                </select>
              </div>
              ${inp("Token Header", "auth.tokenHeader", s.auth.tokenHeader, "Authorization", true)}
              ${inp("Token Prefix", "auth.tokenPrefix", s.auth.tokenPrefix, "Bearer ", true)}
              ${inp("Extract Token JSONPath", "auth.extractTokenPath", s.auth.extractTokenPath, "$.data.token", true)}
              ${inp("Save Token To Variable", "auth.saveToVar", s.auth.saveToVar, "user_token", true)}
              ${inp("HP11 Hub URL (Optional)", "auth.hp11Url", s.auth.hp11Url, "https://...", true)}
            </div>
            <div class="flex flex-wrap gap-4 pt-1">
              ${chk("Auto-Capture Set-Cookie", "auth.autoCaptureCookies", s.auth.autoCaptureCookies)}
              ${chk("Auto-Retry on 401/403", "auth.autoRetryOn401", s.auth.autoRetryOn401, "text-amber-300")}
              ${chk("HP11 User Hub Enabled", "auth.hp11Enabled", s.auth.hp11Enabled, "text-sky-300")}
            </div>
          </div>`;
      } else if (detailsEditTab === "mapping") {
        editorBody = `
          <div class="card-3d space-y-2.5 border-cyan-500/40 text-xs">
            <div class="font-black text-sm text-cyan-300">📦 Response Contract & Pagination</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              ${inp("Response Format", "responseContract.format", s.responseContract.format, "json / html / text")}
              ${inp("Success Key", "responseContract.successKey", s.responseContract.successKey, "status / ok", true)}
              <div>
                <label class="font-bold text-slate-300 text-[10.5px]">Success Values (comma separated)</label>
                <input type="text" value="${esc((s.responseContract.successValues || []).join(", "))}" placeholder="200, true, ok" oninput="StudioV3.setPathCsv('${escJs(sid)}','responseContract.successValues',this.value)" class="inp-3d mt-0.5 py-1.5 text-xs font-mono">
              </div>
              <div>
                <label class="font-bold text-slate-300 text-[10.5px]">Data Wrapper Paths (comma separated)</label>
                <input type="text" value="${esc((s.responseContract.dataWrapperPaths || []).join(", "))}" placeholder="$.data, $.courses" oninput="StudioV3.setPathCsv('${escJs(sid)}','responseContract.dataWrapperPaths',this.value)" class="inp-3d mt-0.5 py-1.5 text-xs font-mono">
              </div>
              <div>
                <label class="font-bold text-slate-300 text-[10.5px]">Error Message Paths (comma separated)</label>
                <input type="text" value="${esc((s.responseContract.errorMessagePaths || []).join(", "))}" placeholder="$.error, $.msg" oninput="StudioV3.setPathCsv('${escJs(sid)}','responseContract.errorMessagePaths',this.value)" class="inp-3d mt-0.5 py-1.5 text-xs font-mono">
              </div>
              ${inp("Page Param", "responseContract.pagination.pageParam", s.responseContract.pagination.pageParam, "page", true)}
              ${inp("Limit Param", "responseContract.pagination.limitParam", s.responseContract.pagination.limitParam, "limit", true)}
              ${inp("Next Cursor Path", "responseContract.pagination.nextCursorPath", s.responseContract.pagination.nextCursorPath, "$.next", true)}
              ${inp("Total Count Path", "responseContract.pagination.totalPath", s.responseContract.pagination.totalPath, "$.total", true)}
            </div>
            ${chk("Pagination Enabled", "responseContract.pagination.enabled", s.responseContract.pagination.enabled)}
          </div>

          <div class="card-3d space-y-2.5 border-purple-500/40 text-xs">
            <div class="font-black text-sm text-purple-300">🗺️ Exact Raw Key Mapping (Blank chhodo toh auto-detect chalega)</div>
            <div class="font-bold text-sky-300">🎓 Course Fields</div>
            <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
              ${Object.entries(s.fieldMapping.course || {}).map(([k, v]) => inp(k, `fieldMapping.course.${k}`, v, "raw key", true)).join("")}
            </div>
            <div class="font-bold text-amber-300 pt-2">📂 Folder / Subject / Topic Fields</div>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
              ${Object.entries(s.fieldMapping.folder || {}).map(([k, v]) => inp(k, `fieldMapping.folder.${k}`, v, "raw key", true)).join("")}
            </div>
            <div class="font-bold text-emerald-300 pt-2">🎬 Lesson / Video / PDF Fields</div>
            <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
              ${Object.entries(s.fieldMapping.lesson || {}).map(([k, v]) => inp(k, `fieldMapping.lesson.${k}`, v, "raw key", true)).join("")}
            </div>
          </div>`;
      } else if (detailsEditTab === "media") {
        editorBody = `
          <div class="card-3d space-y-2.5 border-cyan-500/40 text-xs">
            <div class="font-black text-sm text-cyan-300">🎬 Media, Video Player & PDF Engine</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              ${inp("HLS Stream Proxy URL", "mediaAndPlayer.hlsProxyUrl", s.mediaAndPlayer.hlsProxyUrl, "https://...", true)}
              ${inp("Video Referer", "mediaAndPlayer.videoReferer", s.mediaAndPlayer.videoReferer, "https://...", true)}
              ${inp("Video Origin", "mediaAndPlayer.videoOrigin", s.mediaAndPlayer.videoOrigin, "https://...", true)}
              ${inp("Video User-Agent", "mediaAndPlayer.videoUserAgent", s.mediaAndPlayer.videoUserAgent, "", true)}
              ${inp("Default Quality", "mediaAndPlayer.defaultQuality", s.mediaAndPlayer.defaultQuality, "720p / 360p")}
              ${inp("Overlay Transparency (%)", "mediaAndPlayer.overlayTransparency", s.mediaAndPlayer.overlayTransparency, "95", true, "number")}
              ${inp("Watermark Text", "mediaAndPlayer.watermarkText", s.mediaAndPlayer.watermarkText, "")}
            </div>
            <div class="flex flex-wrap gap-4 pt-1">
              ${chk("Landscape Fullscreen", "mediaAndPlayer.landscapeFullscreen", s.mediaAndPlayer.landscapeFullscreen)}
              ${chk("Allow PDF Download", "mediaAndPlayer.pdfDownloadAllowed", s.mediaAndPlayer.pdfDownloadAllowed, "text-sky-300")}
            </div>
          </div>`;
      } else if (detailsEditTab === "appsec") {
        editorBody = `
          <div class="card-3d space-y-2.5 border-rose-500/40 text-xs">
            <div class="font-black text-sm text-rose-300">📱 Android App & Security Controls</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              ${inp("Android Package Name", "appAndSecurity.androidPackageName", s.appAndSecurity.androidPackageName, "com.example.app", true)}
              ${inp("Min APK Version", "appAndSecurity.minApkVersion", s.appAndSecurity.minApkVersion, "1.0.0", true)}
              ${inp("APK Update URL", "appAndSecurity.apkUpdateUrl", s.appAndSecurity.apkUpdateUrl, "https://...", true)}
              ${inp("Maintenance Message", "appAndSecurity.maintenanceMessage", s.appAndSecurity.maintenanceMessage, "")}
            </div>
            <div class="flex flex-wrap gap-4 pt-1">
              ${chk("Force Update", "appAndSecurity.forceUpdate", s.appAndSecurity.forceUpdate, "text-amber-300")}
              ${chk("Screenshot Guard", "appAndSecurity.screenshotGuard", s.appAndSecurity.screenshotGuard)}
              ${chk("VPN Blocker", "appAndSecurity.vpnBlocker", s.appAndSecurity.vpnBlocker, "text-rose-300")}
              ${chk("Root Check", "appAndSecurity.rootCheck", s.appAndSecurity.rootCheck, "text-rose-300")}
              ${chk("Maintenance Mode", "appAndSecurity.maintenanceMode", s.appAndSecurity.maintenanceMode, "text-amber-400")}
            </div>
          </div>`;
      } else if (detailsEditTab === "payments") {
        editorBody = `
          <div class="card-3d space-y-2.5 border-emerald-500/40 text-xs">
            <div class="font-black text-sm text-emerald-300">💰 Payments, Dual UPI & Demo Store</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              ${inp("UPI ID 1", "paymentsAndStore.upi1", s.paymentsAndStore.upi1, "")}
              ${inp("UPI ID 2", "paymentsAndStore.upi2", s.paymentsAndStore.upi2, "")}
              ${inp("UPI Rotation Mode", "paymentsAndStore.upiRotation", s.paymentsAndStore.upiRotation, "rotate / upi1 / upi2")}
              ${inp("QR Image URL", "paymentsAndStore.qrUrl", s.paymentsAndStore.qrUrl, "https://...", true)}
              ${inp("Default Demo Classes Count", "paymentsAndStore.defaultDemoCount", s.paymentsAndStore.defaultDemoCount, "0", true, "number")}
            </div>
            <div class="flex flex-wrap gap-4 pt-1">
              ${chk("UTR Checkout Enabled", "paymentsAndStore.utrEnabled", s.paymentsAndStore.utrEnabled)}
              ${chk("Free Demo Enabled", "paymentsAndStore.demoEnabled", s.paymentsAndStore.demoEnabled, "text-amber-300")}
              ${chk("Coupons Enabled", "paymentsAndStore.couponsEnabled", s.paymentsAndStore.couponsEnabled, "text-sky-300")}
            </div>
          </div>

          <div class="card-3d space-y-2.5 border-purple-500/40 text-xs">
            <div class="font-black text-sm text-purple-300">🧩 Unlimited Custom Fields (Also usable as {{key}}) & Notes</div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input id="dtCfK" type="text" placeholder="Field Key" class="inp-3d font-mono py-1.5 text-xs">
              <input id="dtCfV" type="text" placeholder="Value" class="inp-3d font-mono py-1.5 text-xs">
              <button onclick="StudioV3.addCustomField('${esc(sid)}')" class="btn-3d b-blue py-1.5">➕ Add Field</button>
            </div>
            <div class="space-y-1.5">
              ${Object.entries(s.additionalDetails.customFields || {}).map(([k, v]) => `
                <div class="row-3d py-1.5 flex items-center gap-2">
                  <span class="font-mono font-black text-sky-300 shrink-0">{{${esc(k)}}}</span>
                  <input type="text" value="${esc(v)}" oninput="StudioV3.setCustomField('${escJs(sid)}','${escJs(k)}',this.value)" class="inp-3d flex-1 font-mono py-1 text-xs">
                  <button onclick="StudioV3.delCustomField('${escJs(sid)}','${escJs(k)}')" class="btn-3d b-rose py-1 px-2 text-[10px]">🗑</button>
                </div>`).join("")}
            </div>
            <div>
              <label class="font-bold text-slate-300 text-[10.5px]">Admin / Developer Notes</label>
              <textarea rows="3" oninput="StudioV3.setPathVal('${escJs(sid)}','additionalDetails.notes',this.value,false)" class="inp-3d mt-0.5 text-xs">${esc(s.additionalDetails.notes || "")}</textarea>
            </div>
          </div>`;
      } else {
        editorBody = `
          <div class="card-3d space-y-2.5 border-amber-400/50 text-xs">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="font-black text-sm text-amber-300">{ } Live Full A-to-Z JSON Editor</div>
              <div class="flex flex-wrap gap-1.5">
                <button onclick="StudioV3.formatLiveJsonBox()" class="btn-3d b-blue py-1 px-2.5 text-[10.5px]">✨ Format</button>
                <button onclick="StudioV3.copyText(document.getElementById('dtRawJsonBox').value,'JSON Copied')" class="btn-3d b-slate py-1 px-2.5 text-[10.5px]">📋 Copy</button>
                <button onclick="StudioV3.loadEmptyIntoJsonBox()" class="btn-3d b-rose py-1 px-2.5 text-[10.5px]">🧹 Empty Reset</button>
              </div>
            </div>
            <textarea id="dtRawJsonBox" rows="18" class="inp-3d font-mono text-[11px] leading-relaxed">${esc(JSON.stringify(s, null, 2))}</textarea>
            <button onclick="StudioV3.applyLiveJsonBox('${esc(sid)}')" class="btn-3d b-green w-full py-3 text-sm font-black">✅ Apply & Save Full JSON</button>
          </div>`;
      }

      return `
        ${topBar}
        <div class="flex gap-1.5 overflow-x-auto pb-1">
          ${TABS.map(([k, lbl]) => `<button onclick="StudioV3.setDetailsTab('${k}')" class="chip-3d ${detailsEditTab === k ? "active" : ""}">${esc(lbl)}</button>`).join("")}
        </div>
        ${editorBody}
      `;
    }
  });

  window.OwnerOS.registerFolder({
    id: "server_studio_v2",
    name: "Server Studio",
    subtitle: "Clean 5-Folder Engine",
    icon: "🖥️",
    color: "cyan",
    order: 2,
    badge: () => (servers.length ? `${servers.length} Srvs` : null),
    open: () => window.SlideRouter.open("server_studio_list")
  });
  spawnPublishedFolders();
})();
