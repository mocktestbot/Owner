// =========================================================================
// UNIVERSAL SERVER STUDIO v5.0 — HYPER-ADVANCED A-TO-Z ENGINE + REAL APP VIEW
// (modules/mod-server-studio.js)
// Features:
//  1. Self-Describing A-to-Z Schema (`raj_server_studio_v5`):
//     Explicit Response Contract, Field Dictionary (35+ Course/Folder/Video/PDF
//     fields), Auto-Variable Extraction, Recursive Folder/Video/PDF Routing,
//     Auth/Cookies/Headers, Media/Player, App/Security, Payments, Additional.
//  2. 🧠 Auto-Learn Schema Engine: Scans live server JSON responses & records
//     exact keys, wrapper paths, sample values & data dictionary automatically!
//  3. 📱 Original Coaching App View (Full-Screen + Post-Test):
//     - Smart Screen Auto-Detection (even if endpoint role = custom)
//     - Relative Image URL Auto-Resolver (thumbnails NEVER break!)
//     - Store Grid (16:9 HD Thumb, Price/MRP/%Off, Teacher, Counts, Category Filter)
//     - Full Course Detail Page (A-to-Z all metadata, description, syllabus, CTA)
//     - Mixed Recursive Folder + Video + PDF Classroom (Folders inside Folders
//       never misroute to play.php / lesson_id!)
//     - Breadcrumb Navigation + Inline HLS.js / MP4 Player + PDF Viewer
//  4. 10 Clean 3D Sub-Folders + 0ms Local-First Auto-Save + 0% Render CF Edge
// =========================================================================
(function registerServerStudioV5() {
  const esc = window.OwnerUI.esc;
  const LS_SERVERS = "raj_studio_v3_servers";
  const LS_LOGS = "raj_studio_v3_logs";
  const LS_SYNC_META = "raj_studio_v3_sync_meta";

  const ROLE_EXPLANATIONS = {
    auth_login: "Login / Auth API: Email/Phone/Password ya Token se login karke user_id, token aur session cookies laati hai.",
    courses_list: "Courses / Batches Store API: Saare Free/Paid courses (thumbnail, title, price, mrp, description, id) laati hai. Isse course_id auto-fetch hoti hai.",
    subjects_list: "Folders / Chapters / Subjects API (Recursive): Selected {course_id} (ya nested {folder_id}) ke andar ke subfolders + classes + PDFs laati hai.",
    content_list: "Videos & PDFs Classroom API: Selected {chapter_id}/{folder_id} ki video classes aur PDF notes laati hai.",
    video_play: "Video Stream Resolver API: {course_id} aur {lesson_id} se playable .m3u8 / .mp4 stream URL nikal kar inline player mein chalati hai.",
    hls_proxy: "HLS Stream Proxy API: {video_url} ko custom Referer/Origin/Cookies ke saath stream karti hai.",
    pdf_viewer: "PDF Notes API: Lecture/Batch ke PDF download ya view links resolve karti hai.",
    test_series: "Test Series / CBT API: Mock tests list, questions aur scorecards fetch karti hai.",
    user_profile: "User Profile & Tokens API (e.g. HP11): Student profile, enrolled courses, phone aur JWT tokens laati hai.",
    banners_notices: "Home Banners & Notices API: App ke top slider banners aur announcements laati hai.",
    live_classes: "Live Classes API: Aaj ki live / upcoming classes aur stream links laati hai.",
    health: "Health / Ping API: Server online status aur response latency (ms) check karti hai.",
    custom: "Additional / Custom API: Kisi bhi extra portal feature ke liye custom endpoint."
  };

  // Exhaustive A-to-Z alias registry so ANY Indian coaching API (Appx, TeachX, StudyBeePro, Vidyagram, Classplus, PW, Custom PHP) maps automatically!
  const VAR_ALIASES = {
    course_id: ["course_id", "courseId", "courseid", "batch_id", "batchId", "cid"],
    folder_id: ["folder_id", "folderId", "folderid", "chapter_id", "chapterId", "subject_id", "subjectid", "subjectId", "topic_id", "topicId", "parent_id", "parentId", "fid"],
    chapter_id: ["chapter_id", "chapterId", "folder_id", "folderId", "subject_id", "subjectid", "subjectId", "topic_id", "topicId"],
    lesson_id: ["lesson_id", "lessonId", "lessonid", "video_id", "videoId", "videoid", "content_id", "contentId", "class_id", "classId", "lecture_id", "material_id"],
    user_id: ["user_id", "userId", "userid", "uid", "student_id", "studentId"],
    video_url: ["video_url", "videoUrl", "play_url", "playUrl", "stream_url", "streamUrl", "m3u8_url", "m3u8", "hls_url", "hlsUrl", "download_link", "video_link", "video_src", "media_url", "file_url"],
    pdf_url: ["pdf_url", "pdfUrl", "pdf_link", "pdfLink", "notes_url", "pdf_file", "pdf", "doc_url", "document_url"],
    user_token: ["user_token", "token", "access_token", "accessToken", "auth_token", "jwt", "session_token"],
    test_series_id: ["test_series_id", "testSeriesId", "series_id", "seriesId"],
    test_id: ["test_id", "testId", "quiz_id", "quizId"]
  };

  const DEFAULT_DATA_DICTIONARY = {
    course: {
      id: ["id", "_id", "course_id", "courseId", "courseid", "batch_id", "slug"],
      title: ["course_name", "courseName", "title", "Title", "name", "batch_name", "heading"],
      subtitle: ["subtitle", "short_desc", "short_description", "tagline", "exam", "exam_name", "category_name"],
      description: ["description", "desc", "course_description", "about", "details", "summary", "overview"],
      thumbnail: ["course_thumbnail", "thumbnail", "thumb", "image", "image_url", "img", "banner", "banner_url", "poster", "cover", "cover_image", "photo", "pic", "logo"],
      banner: ["banner", "banner_url", "cover_image", "course_banner", "course_thumbnail", "thumbnail", "image"],
      price: ["price", "offer_price", "selling_price", "final_price", "sale_price", "discounted_price", "cost", "amount", "fee"],
      mrp: ["mrp", "actual_price", "original_price", "strike_price", "old_price", "list_price"],
      discount: ["discount", "discount_percent", "off", "save_percent"],
      isFree: ["is_free", "isFree", "free"],
      validity: ["validity", "validity_days", "expiry", "duration", "course_validity"],
      startDate: ["start_date", "startDate", "launch_date", "created_at", "date"],
      endDate: ["end_date", "endDate", "expiry_date"],
      language: ["language", "medium", "lang"],
      category: ["category", "category_name", "exam_category", "exam", "tag", "badge", "type"],
      teacher: ["teacher", "teacher_name", "instructor", "faculty", "author", "educator", "by"],
      rating: ["rating", "avg_rating", "stars"],
      enrolledCount: ["students", "enrolled", "enrolled_count", "total_students", "learners"],
      videoCount: ["total_videos", "video_count", "videos", "classes_count", "lectures"],
      pdfCount: ["total_pdfs", "pdf_count", "pdfs", "notes_count"],
      testCount: ["total_tests", "test_count", "tests", "quizzes"],
      demoCount: ["demo_count", "free_demo", "demo_videos"],
      syllabus: ["syllabus", "features", "highlights", "tags", "subjects"]
    },
    folder: {
      id: ["id", "folder_id", "folderId", "chapter_id", "chapterId", "subjectid", "subject_id", "topic_id"],
      title: ["name", "title", "Title", "folder_name", "subject_name", "chapter_name", "topic_name"],
      thumbnail: ["icon", "thumbnail", "image", "img", "thumb", "logo"],
      count: ["count", "total", "total_items", "items_count", "video_count", "lessons_count", "child_count"],
      itemType: ["type", "item_type", "content_type", "material_type", "kind"],
      isFolder: ["is_folder", "isFolder", "has_children", "hasSubfolders"]
    },
    lesson: {
      id: ["id", "lesson_id", "lessonId", "video_id", "videoId", "content_id", "class_id"],
      title: ["title", "Title", "name", "lesson_name", "video_title", "class_title", "topic"],
      thumbnail: ["thumbnail", "thumb", "image", "poster", "video_thumb"],
      videoUrl: ["video_url", "videoUrl", "play_url", "playUrl", "stream_url", "m3u8_url", "m3u8", "hls_url", "download_link", "video_link", "video_src", "media_url", "file_url", "url", "link"],
      pdfUrl: ["pdf_url", "pdfUrl", "pdf_link", "pdfLink", "notes_url", "pdf_file", "pdf", "doc_url", "document_url"],
      duration: ["duration", "video_duration", "length", "time"],
      date: ["date", "date_and_time", "created_at", "published_at", "live_at"],
      teacher: ["teacher", "instructor", "faculty", "author"],
      isLive: ["is_live", "isLive", "live"],
      isLocked: ["is_locked", "isLocked", "locked", "is_paid"]
    }
  };

  let servers = readJson(LS_SERVERS, []);
  let logs = readJson(LS_LOGS, []);
  let syncMeta = readJson(LS_SYNC_META, { dirtyIds: [], lastCloudSync: "" });

  let activeServerId = "";
  let selectedEpId = "";
  let editEpId = "";
  let editHdrIdx = -1;
  let editCkIdx = -1;
  let execMode = "cf_edge";
  let autoHarvestEnabled = true;
  let testViewMode = "app"; // app | dev
  let addDetailsTab = "extra"; // extra | contract | media | appsec | payments
  let appSearch = "";
  let appCategory = "ALL";
  let appFilter = "all"; // all | free | paid | folders | videos | pdfs
  let appBreadcrumbs = []; // [{ label, epId, bundle, varsSnapshot }]
  let selectedCourseDetail = null; // Full A-to-Z Course Detail view inside App Mode!
  let activePlayer = null; // { title, url, rawUrl, pdfUrl }
  let lastTestBundle = null;
  let batchResults = {};
  let listFilter = "all";
  let listSearch = "";
  let syncTimer = null;
  let pulledOnce = false;
  let hlsJsInstance = null;

  function readJson(key, fallback) {
    try {
      const v = JSON.parse(localStorage.getItem(key));
      return v !== null && v !== undefined ? v : fallback;
    } catch { return fallback; }
  }

  function nowIst() {
    try {
      return new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true });
    } catch { return new Date().toLocaleTimeString(); }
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

  // ==================== HYPER-ADVANCED A-TO-Z SELF-DESCRIBING SCHEMA v5 ====================
  function makeFullFormatTemplate(name = "New Coaching Platform") {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "custom_coaching";
    const defaultProxy = (window.RAJ_OS_CONFIG && window.RAJ_OS_CONFIG.CF_STUDIO_PROXY) || "https://apna.tmock730.workers.dev/proxy";
    return {
      schema: "raj_server_studio_v5",
      schemaDescription: "Complete A-to-Z Coaching & API Blueprint: Response Contracts, Field Dictionary, Recursive Folder/Video Routing, Auth, Headers, Cookies, Media, App Security & Payments.",
      id: `${slug}_${Date.now().toString(36).slice(-4)}`,
      identity: {
        id: slug,
        name,
        slug,
        tagline: "Live Classes, Recorded Batches, PDF Notes & Test Series",
        category: "SSC / Police / State Exams",
        type: "coaching_website",
        icon: "🏫",
        logoUrl: "",
        bannerUrl: "",
        color: "blue",
        portalUrl: "https://example.com",
        assetBaseUrl: "https://example.com",
        appDownloadUrl: "",
        shareUrl: "",
        telegramUrl: "",
        whatsappUrl: "",
        supportPhone: "",
        supportEmail: ""
      },
      server: {
        baseUrl: "https://api.example.com",
        apiPrefix: "",
        proxyWorkerUrl: defaultProxy,
        useProxyByDefault: true,
        timeoutMs: 12000,
        retries: 1,
        decryptMode: "none",
        aesKey: "",
        aesIv: "",
        hmacSecret: "",
        sslVerify: true
      },
      // EXPLICIT SERVER RESPONSE CONTRACT — HOW THE SERVER TALKS!
      responseContract: {
        format: "json",
        successKey: "status",
        successValues: [200, true, "success", "ok", 1],
        dataWrapperPaths: ["$.data", "$.courses", "$.folders", "$.items", "$.result", "$"],
        errorMessagePaths: ["$.msg", "$.message", "$.error", "$.detail"],
        pagination: {
          enabled: false,
          pageParam: "page",
          limitParam: "limit",
          nextCursorPath: "$.next_cursor",
          totalPath: "$.total"
        },
        learnedSchemas: {} // Automatically populated by 🧠 Auto-Learn From Response!
      },
      // EXPLICIT DATA DICTIONARY — WHAT COMES IN WHICH FIELD NAME!
      dataDictionary: JSON.parse(JSON.stringify(DEFAULT_DATA_DICTIONARY)),
      // EXPLICIT APP WORKFLOW & RECURSIVE ROUTING — WHICH CLICK OPENS WHICH API!
      appWorkflow: {
        homeEndpointId: "ep_courses",
        folderEndpointId: "ep_chapters",
        lessonsEndpointId: "ep_lessons",
        playEndpointId: "ep_play",
        hlsProxyEndpointId: "ep_hls",
        testsEndpointId: "ep_tests",
        profileEndpointId: "ep_profile",
        recursiveFolders: true,
        folderItemTypeValues: ["folder", "subject", "chapter", "topic", "section", "module"],
        videoItemTypeValues: ["video", "class", "live", "lecture", "recorded"],
        pdfItemTypeValues: ["pdf", "notes", "document", "ebook", "sheet"]
      },
      auth: {
        type: "bearer",
        loginEndpointId: "ep_login",
        tokenHeader: "Authorization",
        tokenPrefix: "Bearer ",
        extractTokenPath: "$.data.token",
        saveToVar: "user_token",
        autoCaptureCookies: true,
        autoRetryOn401: true,
        hp11Enabled: false,
        hp11Url: "https://rwaweb-hp11.onrender.com"
      },
      captureAuth: {
        enabled: true,
        loginEndpointId: "ep_login",
        extractTokenPath: "$.data.token",
        saveToVar: "user_token",
        autoCaptureCookies: true,
        autoRetryOn401: true
      },
      headers: [
        { key: "User-Agent", value: "Mozilla/5.0 (Android 14; Mobile)", type: "static", enabled: true, note: "Mobile UA" },
        { key: "Accept", value: "application/json, text/plain, */*", type: "static", enabled: true, note: "JSON response" },
        { key: "Authorization", value: "Bearer {{user_token}}", type: "dynamic", enabled: false, note: "Auto-filled after login" },
        { key: "Referer", value: "https://example.com/", type: "static", enabled: false, note: "Origin/Referer guard" }
      ],
      cookies: [
        { name: "PHPSESSID", value: "", domain: "", path: "/", expires: "", enabled: false }
      ],
      variables: {
        user_id: "",
        user_token: "",
        email: "",
        phone: "",
        password: "",
        course_id: "",
        folder_id: "",
        chapter_id: "",
        subject_id: "",
        lesson_id: "",
        video_id: "",
        video_url: "",
        pdf_url: "",
        test_series_id: "",
        test_id: "",
        page: "1",
        limit: "50"
      },
      endpoints: [
        {
          id: "ep_courses",
          name: "1. Batches / Courses List",
          role: "courses_list",
          explanation: ROLE_EXPLANATIONS.courses_list,
          method: "GET",
          path: "/api.php?action=courses",
          body: null,
          requiredVars: [],
          producesVars: ["course_id"],
          extractVars: { course_id: "$.data.0.id" },
          responseMap: {
            type: "list",
            rootPath: "$.data",
            fields: {
              id: "id", title: "title", subtitle: "subtitle", description: "description",
              thumbnail: "thumbnail", price: "price", mrp: "mrp", category: "category",
              teacher: "teacher", validity: "validity"
            }
          },
          onClickOpenEndpoint: "ep_chapters",
          passParam: { course_id: "id" },
          enabled: true
        },
        {
          id: "ep_chapters",
          name: "2. Course Folders / Chapters (Recursive)",
          role: "subjects_list",
          explanation: ROLE_EXPLANATIONS.subjects_list,
          method: "GET",
          path: "/api.php?action=folder&courseId={{course_id}}&folderId={{folder_id}}&userId={{user_id}}",
          body: null,
          requiredVars: ["course_id"],
          producesVars: ["folder_id", "chapter_id", "lesson_id", "video_url", "pdf_url"],
          extractVars: { folder_id: "$.data.0.id", chapter_id: "$.data.0.id" },
          responseMap: {
            type: "list",
            rootPath: "$.data",
            fields: { id: "id", title: "name", thumbnail: "thumbnail", itemType: "type", video_url: "video_url", pdf_url: "pdf_url" }
          },
          onClickOpenEndpoint: "ep_lessons",
          passParam: { folder_id: "id", chapter_id: "id" },
          enabled: true
        },
        {
          id: "ep_lessons",
          name: "3. Videos & PDFs Classroom",
          role: "content_list",
          explanation: ROLE_EXPLANATIONS.content_list,
          method: "GET",
          path: "/api.php?action=content&courseId={{course_id}}&folderId={{folder_id}}",
          body: null,
          requiredVars: ["course_id", "folder_id"],
          producesVars: ["lesson_id", "video_url", "pdf_url"],
          extractVars: { lesson_id: "$.data.0.id", video_url: "$.data.0.video_url", pdf_url: "$.data.0.pdf_url" },
          responseMap: {
            type: "list",
            rootPath: "$.data",
            fields: { id: "id", title: "title", thumbnail: "thumbnail", video_url: "video_url", pdf_url: "pdf_url", duration: "duration", date: "date", teacher: "teacher" }
          },
          onClickOpenEndpoint: "ep_play",
          passParam: { lesson_id: "id", video_url: "video_url" },
          enabled: true
        },
        {
          id: "ep_play",
          name: "4. Resolve Video Play URL",
          role: "video_play",
          explanation: ROLE_EXPLANATIONS.video_play,
          method: "GET",
          path: "/play.php?course_id={{course_id}}&video_id={{lesson_id}}",
          body: null,
          requiredVars: ["course_id", "lesson_id"],
          producesVars: ["video_url"],
          extractVars: { video_url: "$.url" },
          responseMap: { type: "single", rootPath: "$", fields: { video_url: "url", title: "title" } },
          onClickOpenEndpoint: "ep_hls",
          passParam: { video_url: "url" },
          enabled: true
        },
        {
          id: "ep_hls",
          name: "5. HLS Stream Proxy",
          role: "hls_proxy",
          explanation: ROLE_EXPLANATIONS.hls_proxy,
          method: "GET",
          path: "/hlsproxy.php?url={{video_url}}",
          body: null,
          requiredVars: ["video_url"],
          producesVars: [],
          extractVars: {},
          responseMap: { type: "single", rootPath: "$", fields: {} },
          onClickOpenEndpoint: "",
          passParam: {},
          enabled: true
        },
        {
          id: "ep_login",
          name: "6. User Login / Token Capture",
          role: "auth_login",
          explanation: ROLE_EXPLANATIONS.auth_login,
          method: "POST",
          path: "/api.php?action=login",
          body: { email: "{{email}}", password: "{{password}}" },
          requiredVars: ["email", "password"],
          producesVars: ["user_token", "user_id"],
          extractVars: { user_token: "$.data.token", user_id: "$.data.userid" },
          responseMap: { type: "single", rootPath: "$.data", fields: { user_id: "userid", token: "token", name: "name" } },
          onClickOpenEndpoint: "ep_courses",
          passParam: {},
          enabled: true
        },
        {
          id: "ep_tests",
          name: "7. Test Series / Mock Tests",
          role: "test_series",
          explanation: ROLE_EXPLANATIONS.test_series,
          method: "GET",
          path: "/api.php?action=tests&courseId={{course_id}}",
          body: null,
          requiredVars: ["course_id"],
          producesVars: ["test_series_id", "test_id"],
          extractVars: { test_series_id: "$.data.0.id" },
          responseMap: { type: "list", rootPath: "$.data", fields: { id: "id", title: "title", count: "total_questions", duration: "duration" } },
          onClickOpenEndpoint: "",
          passParam: { test_series_id: "id" },
          enabled: true
        },
        {
          id: "ep_profile",
          name: "8. User Profile & Enrolled Courses",
          role: "user_profile",
          explanation: ROLE_EXPLANATIONS.user_profile,
          method: "GET",
          path: "/api.php?action=profile&userId={{user_id}}",
          body: null,
          requiredVars: ["user_id"],
          producesVars: ["user_id"],
          extractVars: { user_id: "$.data.id" },
          responseMap: { type: "single", rootPath: "$.data", fields: { id: "id", name: "name", phone: "phone", email: "email" } },
          onClickOpenEndpoint: "",
          passParam: {},
          enabled: true
        }
      ],
      mediaAndPlayer: {
        hlsProxyUrl: "",
        videoReferer: "https://example.com/",
        videoOrigin: "https://example.com",
        videoUserAgent: "Mozilla/5.0 (Android 14; Mobile)",
        defaultQuality: "720p",
        overlayTransparency: 92,
        landscapeFullscreen: true,
        pdfDownloadAllowed: true,
        watermarkText: ""
      },
      appAndSecurity: {
        androidPackageName: `com.coaching.${slug}`,
        minApkVersion: "1.0.0",
        forceUpdate: false,
        apkUpdateUrl: "",
        screenshotGuard: true,
        vpnBlocker: false,
        rootCheck: false,
        maintenanceMode: false,
        maintenanceMessage: "Platform upgrade chal raha hai. Thodi der mein wapas live hoga."
      },
      paymentsAndStore: {
        utrEnabled: true,
        upi1: "",
        upi2: "",
        upiRotation: "rotate",
        qrUrl: "",
        demoEnabled: true,
        defaultDemoCount: 3,
        couponsEnabled: true
      },
      additionalDetails: {
        extraEndpoints: [
          {
            id: "extra_banners",
            name: "Home Banners & Notices",
            role: "banners_notices",
            method: "GET",
            path: "/api.php?action=banners",
            explanation: ROLE_EXPLANATIONS.banners_notices,
            body: null,
            notes: "Home slider banners & ticker announcements"
          }
        ],
        customFields: {
          org_code: "",
          cdn_host: "",
          app_id: ""
        },
        notes: "Yahan koi bhi extra API notes ya platform instructions likh sakte hain."
      },
      publish: {
        published: false,
        env: "draft",
        spawnFolder: true,
        publishToCoachings: true,
        appViewDefault: true
      },
      updated_at: nowIst()
    };
  }

  // Smartly infer an endpoint's TRUE role even if uploaded JSON left role = "custom" or empty!
  function inferEndpointRole(ep) {
    if (!ep) return "custom";
    const explicit = String(ep.role || "").toLowerCase();
    if (explicit && explicit !== "custom" && ROLE_EXPLANATIONS[explicit]) return explicit;
    const text = `${ep.name || ""} ${ep.path || ""}`.toLowerCase();
    if (/hlsproxy|m3u8.*proxy|stream.*proxy/.test(text)) return "hls_proxy";
    if (/play\.php|video_play|get_video|stream_url|video_id|lesson_id/.test(text)) return "video_play";
    if (/course.*list|batches|mycourse|all_courses|action=courses|action=batches|get_courses/.test(text)) return "courses_list";
    if (/folder|chapter|subject|nested|topic|module/.test(text)) return "subjects_list";
    if (/content|lesson|video|lecture|class|material|pdf/.test(text)) return "content_list";
    if (/test|quiz|exam|mock|cbt/.test(text)) return "test_series";
    if (/login|signin|auth|otp|token/.test(text)) return "auth_login";
    if (/profile|user_info|me|account/.test(text)) return "user_profile";
    if (/banner|notice|announcement|slider/.test(text)) return "banners_notices";
    if (/health|ping|status/.test(text)) return "health";
    return "custom";
  }

  function ensureServerDefaults(s) {
    if (!s) return null;
    const def = makeFullFormatTemplate((s.identity && s.identity.name) || "Platform");
    s.identity = { ...def.identity, ...(s.identity || {}) };
    s.server = { ...def.server, ...(s.server || {}) };
    s.responseContract = {
      ...def.responseContract,
      ...(s.responseContract || {}),
      pagination: { ...def.responseContract.pagination, ...(s.responseContract?.pagination || {}) },
      learnedSchemas: { ...(s.responseContract?.learnedSchemas || {}) }
    };
    s.dataDictionary = {
      course: { ...def.dataDictionary.course, ...(s.dataDictionary?.course || {}) },
      folder: { ...def.dataDictionary.folder, ...(s.dataDictionary?.folder || {}) },
      lesson: { ...def.dataDictionary.lesson, ...(s.dataDictionary?.lesson || {}) }
    };
    s.appWorkflow = { ...def.appWorkflow, ...(s.appWorkflow || {}) };
    s.auth = { ...def.auth, ...(s.auth || {}), ...(s.captureAuth || {}) };
    s.captureAuth = { ...def.captureAuth, ...(s.captureAuth || {}), ...(s.auth || {}) };
    s.mediaAndPlayer = { ...def.mediaAndPlayer, ...(s.mediaAndPlayer || {}) };
    s.appAndSecurity = { ...def.appAndSecurity, ...(s.appAndSecurity || {}) };
    s.paymentsAndStore = { ...def.paymentsAndStore, ...(s.paymentsAndStore || {}) };
    s.additionalDetails = {
      extraEndpoints: Array.isArray(s.additionalDetails?.extraEndpoints) ? s.additionalDetails.extraEndpoints : [],
      customFields: { ...(s.additionalDetails?.customFields || {}) },
      notes: String(s.additionalDetails?.notes || "")
    };
    s.publish = { ...def.publish, ...(s.publish || {}) };
    s.variables = { ...(s.variables || {}) };
    s.headers = Array.isArray(s.headers) ? s.headers : [];
    s.cookies = Array.isArray(s.cookies) ? s.cookies : [];
    s.endpoints = (Array.isArray(s.endpoints) ? s.endpoints : []).map(ep => ({
      ...ep,
      role: inferEndpointRole(ep)
    }));
    return s;
  }

  function findServer(sid) {
    const found = servers.find(s => String(s.id) === String(sid)) || null;
    return found ? ensureServerDefaults(found) : null;
  }

  // Find the right endpoint in a server by workflow config or inferred role!
  function findRoleEndpoint(s, roleKey, workflowField) {
    const eps = (s && s.endpoints) || [];
    const wfId = s && s.appWorkflow && s.appWorkflow[workflowField];
    if (wfId) {
      const hit = eps.find(e => e.id === wfId);
      if (hit) return hit;
    }
    return eps.find(e => inferEndpointRole(e) === roleKey) || null;
  }

  function getHomeCoursesEndpoint(s) {
    return findRoleEndpoint(s, "courses_list", "homeEndpointId")
      || (s.endpoints || []).find(e => getRequiredPlaceholders(s, e).length === 0)
      || (s.endpoints || [])[0]
      || null;
  }

  function getAllVars(s, runtimeVars = {}) {
    return {
      ...((s && s.additionalDetails && s.additionalDetails.customFields) || {}),
      ...((s && s.variables) || {}),
      ...(runtimeVars || {})
    };
  }

  function lookupVarValue(varsMap, key) {
    if (!varsMap || !key) return "";
    if (varsMap[key] !== undefined && varsMap[key] !== null && String(varsMap[key]).trim() !== "") return String(varsMap[key]);
    const lower = String(key).toLowerCase();
    for (const [k, v] of Object.entries(varsMap)) {
      if (k.toLowerCase() === lower && v !== undefined && v !== null && String(v).trim() !== "") return String(v);
    }
    for (const [canon, aliases] of Object.entries(VAR_ALIASES)) {
      if (aliases.some(a => a.toLowerCase() === lower)) {
        if (varsMap[canon] !== undefined && String(varsMap[canon]).trim() !== "") return String(varsMap[canon]);
        for (const al of aliases) {
          if (varsMap[al] !== undefined && String(varsMap[al]).trim() !== "") return String(varsMap[al]);
        }
      }
    }
    return "";
  }

  function resolveVars(str, varsMap, urlEncodeValues = false) {
    let out = String(str || "");
    out = out.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (m, key) => {
      const val = lookupVarValue(varsMap, key);
      if (val === "") return m;
      return urlEncodeValues ? encodeURIComponent(val) : val;
    });
    out = out.replace(/\{([a-zA-Z_][a-zA-Z0-9_-]{0,40})\}/g, (m, key) => {
      const val = lookupVarValue(varsMap, key);
      if (val === "") return m;
      return urlEncodeValues ? encodeURIComponent(val) : val;
    });
    return out;
  }

  function getRequiredPlaceholders(s, ep) {
    const found = new Set();
    const scan = (txt) => {
      const str = String(txt || "");
      let m;
      const reDouble = /\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g;
      while ((m = reDouble.exec(str)) !== null) found.add(m[1]);
      const reSingle = /(?<!\{)\{([a-zA-Z_][a-zA-Z0-9_-]{0,40})\}(?!\})/g;
      while ((m = reSingle.exec(str)) !== null) found.add(m[1]);
    };
    if (ep) {
      scan(ep.path);
      if (ep.body) scan(typeof ep.body === "string" ? ep.body : JSON.stringify(ep.body));
    }
    (s.headers || []).forEach(h => { if (h && h.enabled !== false) scan(h.value); });
    return Array.from(found);
  }

  // Resolve relative image / media URLs using server's assetBaseUrl / portalUrl / baseUrl so thumbnails NEVER break!
  function resolveAssetUrl(rawUrl, s) {
    const v = String(rawUrl || "").trim();
    if (!v || v === "null" || v === "undefined") return "";
    if (/^https?:\/\//i.test(v) || v.startsWith("data:")) return v;
    if (v.startsWith("//")) return "https:" + v;
    const base = String((s && s.identity && (s.identity.assetBaseUrl || s.identity.portalUrl)) || (s && s.server && s.server.baseUrl) || "").trim().replace(/\/+$/, "");
    if (!base) return "";
    return v.startsWith("/") ? `${base}${v}` : `${base}/${v}`;
  }

  function buildFinalUrl(s, ep, extraVars = {}) {
    const vars = getAllVars(s, extraVars);
    const base = resolveVars((s.server && s.server.baseUrl) || "", vars, false).trim().replace(/\/+$/, "");
    const prefix = resolveVars((s.server && s.server.apiPrefix) || "", vars, false).trim();
    const rawPath = String((ep && ep.path) || "/").trim();

    const qIdx = rawPath.indexOf("?");
    let pathPart = qIdx >= 0 ? rawPath.slice(0, qIdx) : rawPath;
    let queryPart = qIdx >= 0 ? rawPath.slice(qIdx + 1) : "";

    pathPart = resolveVars(pathPart, vars, false);
    if (queryPart) {
      // Drop optional empty query params like folderId={{folder_id}} ONLY if folder_id/user_id is optional and blank!
      const optionalParams = ["folder_id", "folderid", "parent_id", "parentid", "chapter_id", "userid", "user_id", "uid", "page", "limit"];
      const pairs = queryPart.split("&").map(seg => {
        const eq = seg.indexOf("=");
        if (eq < 0) return resolveVars(seg, vars, true);
        const k = seg.slice(0, eq);
        const rawV = seg.slice(eq + 1);
        const resolvedV = resolveVars(rawV, vars, true);
        // If placeholder remained unresolved and it's an optional param, pass empty instead of literal {user_id}!
        if (/^\{+[a-zA-Z0-9_.-]+\}+$/.test(resolvedV)) {
          const cleanName = resolvedV.replace(/[{}]/g, "").toLowerCase();
          if (optionalParams.includes(cleanName)) return `${k}=`;
        }
        return `${k}=${resolvedV}`;
      });
      queryPart = pairs.join("&");
    }

    const rebuilt = queryPart ? `${pathPart}?${queryPart}` : pathPart;
    if (/^https?:\/\//i.test(rebuilt)) return rebuilt;
    const norm = rebuilt.startsWith("/") ? rebuilt : `/${rebuilt}`;
    return `${base}${prefix}${norm}`;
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

  function pickByKeys(row, keyList) {
    if (!row || typeof row !== "object" || !Array.isArray(keyList)) return "";
    for (const k of keyList) {
      if (row[k] !== undefined && row[k] !== null && String(row[k]).trim() !== "") return row[k];
    }
    const lowerMap = {};
    Object.keys(row).forEach(rk => { lowerMap[rk.toLowerCase()] = row[rk]; });
    for (const k of keyList) {
      const v = lowerMap[String(k).toLowerCase()];
      if (v !== undefined && v !== null && String(v).trim() !== "") return v;
    }
    return "";
  }

  // ==================== FULL A-TO-Z ITEM NORMALIZER (35+ FIELDS!) ====================
  function normalizeCoachingItem(row, fieldsMap, idx, s) {
    const raw = (row && typeof row === "object") ? row : { title: String(row) };
    const dd = (s && s.dataDictionary) || DEFAULT_DATA_DICTIONARY;
    const mapped = {};
    Object.entries(fieldsMap || {}).forEach(([outK, srcP]) => {
      const v = extractJsonPath(raw, srcP);
      if (v !== null && v !== undefined && String(v).trim() !== "") mapped[outK] = v;
    });

    const id = String(mapped.id || pickByKeys(raw, [...dd.course.id, ...dd.folder.id, ...dd.lesson.id]) || `${idx + 1}`);
    const title = String(mapped.title || pickByKeys(raw, [...dd.course.title, ...dd.folder.title, ...dd.lesson.title]) || `Item #${idx + 1}`);
    const subtitle = String(mapped.subtitle || pickByKeys(raw, dd.course.subtitle) || "");
    const description = String(mapped.description || pickByKeys(raw, dd.course.description) || "");

    const rawThumb = mapped.thumbnail || mapped.thumb || pickByKeys(raw, [...dd.course.thumbnail, ...dd.folder.thumbnail, ...dd.lesson.thumbnail]);
    const thumbnail = resolveAssetUrl(rawThumb, s);
    const banner = resolveAssetUrl(mapped.banner || pickByKeys(raw, dd.course.banner) || rawThumb, s);

    const rawPrice = mapped.price ?? pickByKeys(raw, dd.course.price);
    const rawMrp = mapped.mrp ?? pickByKeys(raw, dd.course.mrp);
    let discount = String(mapped.discount || pickByKeys(raw, dd.course.discount) || "");
    if (!discount && rawPrice !== "" && rawMrp !== "" && Number(rawMrp) > Number(rawPrice) && Number(rawMrp) > 0) {
      discount = `${Math.round(((Number(rawMrp) - Number(rawPrice)) / Number(rawMrp)) * 100)}% OFF`;
    }

    const freeVal = pickByKeys(raw, dd.course.isFree);
    const isFree = freeVal === true || freeVal === 1 || String(freeVal).toLowerCase() === "true" || String(raw.type || "").toLowerCase() === "free" || (rawPrice !== "" && Number(rawPrice) === 0);

    const validity = String(mapped.validity || pickByKeys(raw, dd.course.validity) || "");
    const startDate = String(mapped.startDate || pickByKeys(raw, dd.course.startDate) || "");
    const endDate = String(mapped.endDate || pickByKeys(raw, dd.course.endDate) || "");
    const language = String(mapped.language || pickByKeys(raw, dd.course.language) || "");
    const category = String(mapped.category || mapped.badge || pickByKeys(raw, dd.course.category) || "");
    const teacher = String(mapped.teacher || pickByKeys(raw, [...dd.course.teacher, ...dd.lesson.teacher]) || "");
    const rating = String(pickByKeys(raw, dd.course.rating) || "");
    const enrolledCount = String(pickByKeys(raw, dd.course.enrolledCount) || "");
    const videoCount = String(pickByKeys(raw, dd.course.videoCount) || "");
    const pdfCount = String(pickByKeys(raw, dd.course.pdfCount) || "");
    const testCount = String(pickByKeys(raw, dd.course.testCount) || "");
    const demoCount = String(pickByKeys(raw, dd.course.demoCount) || "");
    const syllabus = pickByKeys(raw, dd.course.syllabus);

    const duration = String(mapped.duration || pickByKeys(raw, dd.lesson.duration) || "");
    const date = String(mapped.date || pickByKeys(raw, dd.lesson.date) || "");
    const count = pickByKeys(raw, dd.folder.count);

    let videoUrl = resolveAssetUrl(mapped.video_url || mapped.videoUrl || pickByKeys(raw, dd.lesson.videoUrl), s);
    let pdfUrl = resolveAssetUrl(mapped.pdf_url || mapped.pdfUrl || pickByKeys(raw, dd.lesson.pdfUrl), s);
    if (videoUrl && /\.pdf(\?|$)/i.test(videoUrl)) {
      if (!pdfUrl) pdfUrl = videoUrl;
      videoUrl = "";
    }

    const wf = (s && s.appWorkflow) || {};
    const itemTypeRaw = String(mapped.itemType || pickByKeys(raw, dd.folder.itemType) || "").toLowerCase();
    const isFolderFlag = pickByKeys(raw, dd.folder.isFolder);
    const folderTypes = (wf.folderItemTypeValues || ["folder", "subject", "chapter", "topic", "section", "module"]).map(x => String(x).toLowerCase());
    const videoTypes = (wf.videoItemTypeValues || ["video", "class", "live", "lecture", "recorded"]).map(x => String(x).toLowerCase());
    const pdfTypes = (wf.pdfItemTypeValues || ["pdf", "notes", "document", "ebook"]).map(x => String(x).toLowerCase());

    const isFolder = isFolderFlag === true || isFolderFlag === 1 || String(isFolderFlag).toLowerCase() === "true" || folderTypes.includes(itemTypeRaw) || (Boolean(raw.folder_id || raw.folderId || raw.subjectid) && !videoUrl && !pdfUrl);
    const isPdf = !isFolder && (Boolean(pdfUrl) || pdfTypes.includes(itemTypeRaw));
    const isVideo = !isFolder && (Boolean(videoUrl) || videoTypes.includes(itemTypeRaw) || Boolean(raw.lesson_id || raw.video_id));
    const isLive = pickByKeys(raw, dd.lesson.isLive) === true || String(pickByKeys(raw, dd.lesson.isLive)).toLowerCase() === "true" || itemTypeRaw === "live";
    const isLocked = pickByKeys(raw, dd.lesson.isLocked) === true || String(pickByKeys(raw, dd.lesson.isLocked)).toLowerCase() === "true";

    // Build clean A-to-Z extra metadata list for Full Course Detail Screen
    const extraMeta = {};
    Object.entries(raw).forEach(([k, v]) => {
      if (v === null || v === undefined || typeof v === "object") return;
      const sv = String(v).trim();
      if (!sv || sv.length > 400) return;
      extraMeta[k] = sv;
    });

    return {
      ...mapped,
      id, title, subtitle, description, thumbnail, banner,
      price: rawPrice !== "" ? rawPrice : "",
      mrp: rawMrp !== "" ? rawMrp : "",
      discount, isFree, validity, startDate, endDate, language, category,
      teacher, rating, enrolledCount, videoCount, pdfCount, testCount, demoCount, syllabus,
      duration, date, count, videoUrl, pdfUrl, itemType: itemTypeRaw,
      isFolder, isVideo, isPdf, isLive, isLocked,
      extraMeta, _raw: raw
    };
  }

  // ==================== 🧠 AUTO-LEARN RESPONSE SCHEMA ENGINE ====================
  // Inspects any live server response and records exact wrapper path, keys & sample values into JSON!
  function learnSchemaFromResponse(s, ep, parsedJson) {
    if (!s || !ep || !parsedJson || typeof parsedJson !== "object") return null;
    const topKeys = Array.isArray(parsedJson) ? ["(root_array)"] : Object.keys(parsedJson);
    const primaryArr = findPrimaryArray(parsedJson);
    let arrayPath = "$";
    if (!Array.isArray(parsedJson) && primaryArr) {
      for (const k of Object.keys(parsedJson)) {
        if (parsedJson[k] === primaryArr) { arrayPath = `$.${k}`; break; }
        if (parsedJson[k] && typeof parsedJson[k] === "object") {
          for (const k2 of Object.keys(parsedJson[k])) {
            if (parsedJson[k][k2] === primaryArr) { arrayPath = `$.${k}.${k2}`; break; }
          }
        }
      }
    }
    const sampleObj = Array.isArray(primaryArr) && primaryArr.length && typeof primaryArr[0] === "object"
      ? primaryArr[0]
      : (!Array.isArray(parsedJson) ? parsedJson : {});

    const detectedFields = {};
    Object.entries(sampleObj || {}).forEach(([k, v]) => {
      const t = Array.isArray(v) ? `array[${v.length}]` : (v === null ? "null" : typeof v);
      detectedFields[k] = { type: t, sample: typeof v === "object" ? "[object]" : String(v).slice(0, 70) };
    });

    const schemaEntry = {
      endpointId: ep.id,
      endpointName: ep.name,
      role: inferEndpointRole(ep),
      topLevelKeys: topKeys,
      detectedListPath: arrayPath,
      itemsCount: Array.isArray(primaryArr) ? primaryArr.length : 1,
      itemFields: detectedFields,
      learnedAt: nowIst()
    };
    s.responseContract.learnedSchemas[ep.id] = schemaEntry;
    // Also upgrade endpoint's responseMap.rootPath if it was generic
    if (arrayPath && arrayPath !== "$") {
      ep.responseMap = { ...(ep.responseMap || {}), type: Array.isArray(primaryArr) ? "list" : "single", rootPath: arrayPath };
    }
    scheduleQuietCloudSync(s.id);
    return schemaEntry;
  }

  // ==================== SMART AUTO-HARVESTER FROM SERVER RESPONSE ====================
  function harvestFromResponse(parsedJson, rawText, ep) {
    const harvested = {};
    const putIfValid = (canonKey, val) => {
      if (val === null || val === undefined || typeof val === "object") return;
      const sv = String(val).trim();
      if (!sv || sv === "null" || sv === "undefined" || sv.length > 1200) return;
      if (!harvested[canonKey]) harvested[canonKey] = sv;
    };

    if (parsedJson && ep && ep.extractVars && typeof ep.extractVars === "object") {
      Object.entries(ep.extractVars).forEach(([varKey, jPath]) => {
        putIfValid(varKey, extractJsonPath(parsedJson, jPath));
      });
    }

    const role = inferEndpointRole(ep);
    const walkObj = (node, depth = 0) => {
      if (!node || depth > 5) return;
      if (Array.isArray(node)) {
        for (let i = 0; i < Math.min(node.length, 4); i++) walkObj(node[i], depth + 1);
        return;
      }
      if (typeof node !== "object") return;

      for (const [k, v] of Object.entries(node)) {
        if (v === null || v === undefined) continue;
        if (typeof v === "object") { walkObj(v, depth + 1); continue; }
        const kl = k.toLowerCase();
        const sv = String(v).trim();
        if (!sv) continue;

        for (const [canon, aliases] of Object.entries(VAR_ALIASES)) {
          if (aliases.some(a => a.toLowerCase() === kl)) {
            if ((canon === "video_url" || canon === "pdf_url") && !/^https?:\/\//i.test(sv)) continue;
            putIfValid(canon, sv);
          }
        }
        if (kl === "id" || kl === "_id") {
          const itemType = String(node.type || node.item_type || "").toLowerCase();
          if (role === "courses_list") putIfValid("course_id", sv);
          else if (role === "subjects_list") {
            if (["video", "class", "live", "lecture"].includes(itemType)) putIfValid("lesson_id", sv);
            else { putIfValid("folder_id", sv); putIfValid("chapter_id", sv); }
          } else if (role === "content_list" || role === "video_play") putIfValid("lesson_id", sv);
          else if (role === "user_profile" || role === "auth_login") putIfValid("user_id", sv);
          else if (role === "test_series") putIfValid("test_series_id", sv);
        }
        if ((kl === "url" || kl === "link" || kl === "src" || kl === "file") && /^https?:\/\//i.test(sv)) {
          if (/\.m3u8|\.mp4|\.mpd|playlist|master/i.test(sv)) putIfValid("video_url", sv);
          else if (/\.pdf(\?|$)/i.test(sv)) putIfValid("pdf_url", sv);
        }
      }
    };

    if (parsedJson) walkObj(parsedJson, 0);

    const txt = String(rawText || "");
    if (!harvested.video_url) {
      const mVid = txt.match(/https?:\/\/[^\s"'<>\\]+\.(?:m3u8|mp4|mpd)(?:[^\s"'<>\\]*)?/i);
      if (mVid) putIfValid("video_url", mVid[0]);
    }
    if (!harvested.pdf_url) {
      const mPdf = txt.match(/https?:\/\/[^\s"'<>\\]+\.pdf(?:[^\s"'<>\\]*)?/i);
      if (mPdf) putIfValid("pdf_url", mPdf[0]);
    }
    return harvested;
  }

  function applyHarvestedVars(s, harvested) {
    if (!s || !harvested || !Object.keys(harvested).length) return 0;
    s.variables = { ...(s.variables || {}) };
    let cnt = 0;
    Object.entries(harvested).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "") {
        s.variables[k] = String(v);
        cnt++;
      }
    });
    return cnt;
  }

  function harvestFromSingleItem(itemObj, role) {
    const raw = (itemObj && itemObj._raw && typeof itemObj._raw === "object") ? itemObj._raw : (itemObj || {});
    const h = harvestFromResponse(raw, JSON.stringify(raw), { role });
    if (itemObj && itemObj.id) {
      if (role === "courses_list") { h.course_id = String(itemObj.id); h.folder_id = ""; h.chapter_id = ""; }
      else if (itemObj.isFolder || role === "subjects_list") {
        if (itemObj.isVideo && !itemObj.isFolder) h.lesson_id = String(itemObj.id);
        else { h.folder_id = String(itemObj.id); h.chapter_id = String(itemObj.id); }
      } else if (itemObj.isVideo || role === "content_list" || role === "video_play") {
        h.lesson_id = String(itemObj.id);
      } else if (role === "test_series") {
        h.test_series_id = String(itemObj.id);
      }
    }
    if (itemObj && itemObj.videoUrl) h.video_url = itemObj.videoUrl;
    if (itemObj && itemObj.pdfUrl) h.pdf_url = itemObj.pdfUrl;
    return h;
  }

  function findPrimaryArray(obj, depth = 0) {
    if (!obj || depth > 4) return null;
    if (Array.isArray(obj)) return obj;
    if (typeof obj !== "object") return null;
    const priorityKeys = ["data", "courses", "batches", "folders", "chapters", "subjects", "videos", "lessons", "classes", "content", "contents", "items", "list", "result", "results", "tests", "series", "banners"];
    for (const pk of priorityKeys) {
      if (Array.isArray(obj[pk]) && obj[pk].length) return obj[pk];
    }
    for (const pk of priorityKeys) {
      if (obj[pk] && typeof obj[pk] === "object") {
        const deeper = findPrimaryArray(obj[pk], depth + 1);
        if (deeper) return deeper;
      }
    }
    for (const val of Object.values(obj)) {
      if (Array.isArray(val) && val.length && typeof val[0] === "object") return val;
    }
    return null;
  }

  function mapResponseBody(parsedBody, respMap, s) {
    const rm = respMap || {};
    const type = String(rm.type || "auto").toLowerCase();
    const rootPath = String(rm.rootPath || "$").trim();
    const fields = rm.fields && typeof rm.fields === "object" ? rm.fields : {};

    let target = extractJsonPath(parsedBody, rootPath);
    if (target === null || target === undefined || (!Array.isArray(target) && type === "list")) {
      const smartArr = findPrimaryArray(target || parsedBody);
      if (smartArr) target = smartArr;
    }
    if (target === null || target === undefined) return { matched: false, items: [], record: null };

    if (Array.isArray(target)) {
      const items = target.slice(0, 150).map((row, idx) => normalizeCoachingItem(row, fields, idx, s));
      return { matched: true, type: "list", count: target.length, items };
    }
    if (typeof target === "object") {
      const nestedArr = findPrimaryArray(target, 1);
      const rec = normalizeCoachingItem(target, fields, 0, s);
      const items = nestedArr ? nestedArr.slice(0, 150).map((row, idx) => normalizeCoachingItem(row, fields, idx, s)) : [];
      return { matched: true, type: items.length ? "list" : "single", count: items.length || 1, record: rec, items };
    }
    return { matched: true, type: "scalar", value: target, items: [] };
  }

  function diagnoseError(status, errMsg, via, missingPlaceholders = []) {
    if (missingPlaceholders.length) {
      return `Missing Variables (${missingPlaceholders.join(", ")}): Pehle Courses / Batches List open karein taaki IDs auto-fill ho jayein, ya neeche boxes mein value daal dein!`;
    }
    if (status === 400) return "400 Bad Request: URL mein koi parameter missing ya galat format ka hai (jaise course_id / lesson_id). Neeche inline boxes check karein.";
    if (status === 401) return "401 Unauthorized: Token/Session expire ho gaya hai. Folder 5 mein Login/Capture run karein.";
    if (status === 403) return "403 Forbidden: Target server ne block kiya hai. CF Edge Proxy Worker (/studio-exec) deploy karein aur Headers/Cookies check karein.";
    if (status === 404) return "404 Not Found: Base URL + Prefix + Path galat URL bana rahe hain.";
    if (status >= 500) return `HTTP ${status} Server Error: Target server overload hua hai. 2 sec baad retry karein.`;
    if (status === 0 && via === "direct_browser") return "CORS Block: '☁️ CF Edge Proxy' mode select karein!";
    return errMsg || `HTTP ${status} Error`;
  }

  function logLocalError(s, ep, bundle, missingVars = []) {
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
      diagnosis: diagnoseError(bundle.status_code, bundle.error_message, bundle.via, missingVars),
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
        subtitle: ident.category || "Live Coaching App",
        icon: ident.icon || "🏫",
        color: ident.color || "indigo",
        order: 30,
        badge: () => (pub.env ? pub.env.toUpperCase() : "LIVE"),
        open: () => window.StudioV3.openFullCoachingApp(s.id)
      });
    });
  }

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
        if (!syncMeta.dirtyIds.includes(cs.id)) localMap.set(cs.id, ensureServerDefaults(cs));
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

  function attachHlsPlayer(videoEl, streamUrl) {
    if (!videoEl || !streamUrl) return;
    if (hlsJsInstance) { try { hlsJsInstance.destroy(); } catch {} hlsJsInstance = null; }
    const isHls = /\.m3u8|playlist|master/i.test(streamUrl);
    if (!isHls || videoEl.canPlayType("application/vnd.apple.mpegurl")) {
      videoEl.src = streamUrl;
      videoEl.play().catch(() => {});
      return;
    }
    const initHls = () => {
      if (window.Hls && window.Hls.isSupported()) {
        hlsJsInstance = new window.Hls();
        hlsJsInstance.loadSource(streamUrl);
        hlsJsInstance.attachMedia(videoEl);
        hlsJsInstance.on(window.Hls.Events.MANIFEST_PARSED, () => videoEl.play().catch(() => {}));
      } else {
        videoEl.src = streamUrl;
        videoEl.play().catch(() => {});
      }
    };
    if (window.Hls) return initHls();
    const sc = document.createElement("script");
    sc.src = "https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js";
    sc.onload = initHls;
    document.head.appendChild(sc);
  }

  // ==================== 3-MODE EXECUTOR + AUTO-HARVEST + AUTO-SCHEMA LEARN ====================
  async function runSingleEndpointTest(s, ep, runtimeVars = {}, mode = execMode, autoSaveCaptured = false) {
    const vars = getAllVars(s, runtimeVars);
    const optionalSet = new Set(["folder_id", "folderid", "parent_id", "user_id", "userid", "uid", "page", "limit"]);
    const reqKeys = getRequiredPlaceholders(s, ep);
    const missingVars = reqKeys.filter(k => !lookupVarValue(vars, k) && !optionalSet.has(k.toLowerCase()));
    const finalUrl = buildFinalUrl(s, ep, runtimeVars);
    const method = String(ep.method || "GET").toUpperCase();
    const inferredRole = inferEndpointRole(ep);

    if (!/^https:\/\//i.test(finalUrl)) {
      return {
        ok: false, status_code: 400, latency_ms: 0, size_bytes: 0, method, url: finalUrl,
        via: mode, error_message: "Valid HTTPS Base URL + Path required hai",
        diagnosis: diagnoseError(400, "", mode, missingVars),
        missingVars, endpointId: ep.id, endpointName: ep.name, endpointRole: inferredRole,
        sent_headers: {}, response_headers: {}, captured_cookies: [], harvested: {},
        raw_body: "", mapped: { matched: false, items: [] }
      };
    }

    const sentHeaders = {};
    (s.headers || []).forEach(h => {
      if (h && h.enabled !== false && h.key) {
        sentHeaders[resolveVars(h.key, vars, false).trim()] = resolveVars(h.value || "", vars, false).trim();
      }
    });
    const ckPairs = (s.cookies || [])
      .filter(c => c && c.enabled !== false && c.name)
      .map(c => `${resolveVars(c.name, vars, false).trim()}=${resolveVars(c.value || "", vars, false).trim()}`);
    if (ckPairs.length && !sentHeaders.Cookie && !sentHeaders.cookie) {
      sentHeaders.Cookie = ckPairs.join("; ");
    }

    let reqBody = null;
    if (method !== "GET" && ep.body !== null && ep.body !== undefined && ep.body !== "") {
      const rawStr = typeof ep.body === "string" ? resolveVars(ep.body, vars, false) : resolveVars(JSON.stringify(ep.body), vars, false);
      try { reqBody = JSON.parse(rawStr); } catch { reqBody = rawStr; }
    }

    const t0 = performance.now();
    let bundle = null;

    if (mode === "cf_edge") {
      const proxyBase = resolveVars((s.server && s.server.proxyWorkerUrl) || (window.RAJ_OS_CONFIG && window.RAJ_OS_CONFIG.CF_STUDIO_PROXY) || "", vars, false).trim().replace(/\/+$/, "");
      if (!proxyBase) return runSingleEndpointTest(s, ep, runtimeVars, "direct", autoSaveCaptured);

      const execUrl = proxyBase.replace(/\/proxy$/i, "") + "/studio-exec";
      try {
        const r = await fetch(execUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ method, url: finalUrl, headers: sentHeaders, body: reqBody, timeoutMs: (s.server && s.server.timeoutMs) || 12000 })
        });
        const j = await r.json().catch(() => null);
        if (r.ok && j && typeof j.status_code === "number") {
          bundle = { ...j, via: "cloudflare_edge", sent_headers: sentHeaders, method, url: finalUrl };
        }
      } catch {}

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
    } else if (mode === "direct") {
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
    } else {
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

    const rawOriginal = String(bundle.raw_body || "");
    let parsedJson = null;
    try {
      let txt = rawOriginal;
      if ((s.server && s.server.decryptMode) === "base64_json") txt = atob(txt.trim());
      parsedJson = JSON.parse(txt);
      bundle.raw_body = JSON.stringify(parsedJson, null, 2);
      bundle.is_json = true;
    } catch {
      bundle.is_json = false;
    }

    bundle.parsedJson = parsedJson;
    bundle.mapped = parsedJson ? mapResponseBody(parsedJson, ep.responseMap, s) : { matched: false, items: [] };
    bundle.harvested = bundle.ok ? harvestFromResponse(parsedJson, rawOriginal, ep) : {};
    bundle.missingVars = missingVars;
    bundle.diagnosis = bundle.ok ? "" : diagnoseError(bundle.status_code, bundle.error_message, bundle.via, missingVars);
    bundle.endpointId = ep.id;
    bundle.endpointName = ep.name;
    bundle.endpointRole = inferredRole;
    bundle.endpointExplanation = ep.explanation || ROLE_EXPLANATIONS[inferredRole] || "";
    bundle.timestamp_ist = nowIst();

    let updatedCloud = false;
    if (bundle.ok && parsedJson) {
      // Automatically learn schema silently so A-to-Z JSON stays enriched!
      learnSchemaFromResponse(s, ep, parsedJson);
    }
    if (bundle.ok && autoHarvestEnabled && Object.keys(bundle.harvested).length) {
      applyHarvestedVars(s, bundle.harvested);
      updatedCloud = true;
    }
    if (autoSaveCaptured && bundle.ok) {
      if (Array.isArray(bundle.captured_cookies) && bundle.captured_cookies.length) {
        const map = new Map((s.cookies || []).map(c => [c.name, c]));
        bundle.captured_cookies.forEach(cc => map.set(cc.name, { name: cc.name, value: cc.value, domain: cc.domain || "", path: "/", enabled: true }));
        s.cookies = Array.from(map.values());
        updatedCloud = true;
      }
      if (parsedJson && s.captureAuth && s.captureAuth.extractTokenPath) {
        const tok = extractJsonPath(parsedJson, s.captureAuth.extractTokenPath);
        if (tok) {
          s.variables = { ...(s.variables || {}), [s.captureAuth.saveToVar || "user_token"]: String(tok) };
          updatedCloud = true;
        }
      }
    }
    if (updatedCloud) scheduleQuietCloudSync(s.id);

    batchResults[ep.id] = { ok: bundle.ok, status_code: bundle.status_code, latency_ms: bundle.latency_ms, at: bundle.timestamp_ist };
    if (!bundle.ok) logLocalError(s, ep, bundle, missingVars);
    return bundle;
  }

  // ==================== ORIGINAL COACHING APP VIEW RENDERER (A-TO-Z REAL APP!) ====================
  function renderCoachingAppUI(s, b, isFullAppMode = false) {
    const sid = s.id;
    const ident = s.identity || {};
    const eps = s.endpoints || [];
    const curEp = eps.find(e => e.id === (b ? b.endpointId : selectedEpId)) || getHomeCoursesEndpoint(s);
    const role = (b && b.endpointRole) || inferEndpointRole(curEp);
    const allItems = (b && b.mapped && Array.isArray(b.mapped.items)) ? b.mapped.items : [];

    // Smart Auto-Detect if these items are Courses (even if role was "custom"!)
    const looksLikeCourses = role === "courses_list"
      || (allItems.length > 0 && allItems.some(it => it.thumbnail && (it.price !== "" || it.mrp !== "" || it.validity || it.description || it.videoCount)));

    const folderItems = !looksLikeCourses ? allItems.filter(it => it.isFolder) : [];
    const mediaItems = !looksLikeCourses ? allItems.filter(it => !it.isFolder && (it.isVideo || it.isPdf || it.videoUrl || it.pdfUrl)) : [];
    const otherItems = !looksLikeCourses ? allItems.filter(it => !it.isFolder && !it.isVideo && !it.isPdf && !it.videoUrl && !it.pdfUrl) : [];

    const hasMixedContent = !looksLikeCourses && (folderItems.length > 0 || mediaItems.length > 0);
    const CARD_GRADS = ["g-blue", "g-indigo", "g-purple", "g-cyan", "g-green", "g-amber", "g-teal", "g-rose"];

    // 1. FULL A-TO-Z COURSE DETAIL PAGE (When user taps "👁️ Full Details" on any course!)
    if (selectedCourseDetail) {
      const c = selectedCourseDetail;
      const encC = encodeURIComponent(JSON.stringify(c));
      const extraPairs = Object.entries(c.extraMeta || {});
      return `
        <div class="space-y-3.5 text-xs">
          <div class="flex items-center justify-between gap-2">
            <button onclick="StudioV3.closeCourseDetail()" class="btn-3d b-amber py-2 px-3.5 text-xs">← Back to Courses</button>
            <button onclick="StudioV3.appSmartOpenItem('${esc(sid)}','courses_list','${encC}')" class="btn-3d b-green py-2 px-4 text-xs">📚 Open Course Content →</button>
          </div>

          <div class="rounded-3xl overflow-hidden bg-gradient-to-b from-[#162850] to-[#0a1328] border border-sky-400/35 shadow-2xl">
            <div class="relative aspect-video w-full bg-[#050a16] flex items-center justify-center overflow-hidden">
              ${c.banner || c.thumbnail
                ? `<img src="${esc(c.banner || c.thumbnail)}" class="w-full h-full object-cover" onerror="this.style.display='none'">`
                : `<div class="text-5xl">🎓</div>`}
              <div class="absolute top-3 left-3 flex flex-wrap gap-1.5">
                ${c.category ? `<span class="px-2.5 py-1 rounded-full bg-slate-950/85 text-sky-300 font-black text-[10px] border border-sky-400/40">${esc(c.category)}</span>` : ""}
                ${c.language ? `<span class="px-2.5 py-1 rounded-full bg-indigo-950/85 text-indigo-200 font-black text-[10px]">🌐 ${esc(c.language)}</span>` : ""}
                ${c.discount ? `<span class="px-2.5 py-1 rounded-full bg-rose-600 text-white font-black text-[10px]">🔥 ${esc(c.discount)}</span>` : ""}
              </div>
              <div class="absolute bottom-3 right-3">
                ${c.isFree || c.price === 0 || String(c.price) === "0"
                  ? `<span class="px-3.5 py-1.5 rounded-full bg-emerald-500 text-white font-black text-sm shadow-lg">🆓 FREE</span>`
                  : (c.price !== "" ? `<span class="px-3.5 py-1.5 rounded-full bg-amber-400 text-slate-950 font-black text-sm shadow-lg">₹${esc(c.price)}${c.mrp ? ` <s class="opacity-70 text-xs">₹${esc(c.mrp)}</s>` : ""}</span>` : "")}
              </div>
            </div>

            <div class="p-4 sm:p-5 space-y-4">
              <div>
                <h2 class="text-lg sm:text-xl font-black text-white m-0 leading-snug">${esc(c.title)}</h2>
                ${c.subtitle ? `<div class="text-sky-300 font-bold mt-1">${esc(c.subtitle)}</div>` : ""}
              </div>

              <!-- Key Course Stats Strip -->
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div class="row-3d py-2"><div class="text-[9.5px] text-slate-400 font-black">COURSE ID</div><b class="font-mono text-sky-300">#${esc(c.id)}</b></div>
                <div class="row-3d py-2"><div class="text-[9.5px] text-slate-400 font-black">VALIDITY</div><b class="text-emerald-300">${esc(c.validity || "Full Validity")}</b></div>
                <div class="row-3d py-2"><div class="text-[9.5px] text-slate-400 font-black">VIDEOS / PDFs</div><b class="text-amber-300">${esc(c.videoCount || "--")} / ${esc(c.pdfCount || "--")}</b></div>
                <div class="row-3d py-2"><div class="text-[9.5px] text-slate-400 font-black">FACULTY / START</div><b class="text-indigo-300 truncate block">${esc(c.teacher || c.startDate || "Live")}</b></div>
              </div>

              ${c.description ? `
                <div class="row-3d space-y-1">
                  <div class="font-black text-sky-300 text-[11px] uppercase">📝 Course Description & Highlights</div>
                  <div class="text-slate-200 leading-relaxed whitespace-pre-line">${esc(c.description)}</div>
                </div>` : ""}

              <button onclick="StudioV3.appSmartOpenItem('${esc(sid)}','courses_list','${encC}')" class="btn-3d b-green w-full py-3.5 text-sm font-black">🚀 Start Learning / Open Batches & Classes →</button>

              <!-- COMPLETE A-TO-Z SERVER DETAILS FOR THIS COURSE (NOTHING HIDDEN!) -->
              <div class="space-y-2 pt-2 border-t border-slate-800">
                <div class="font-black text-sky-300 uppercase text-[10.5px]">📋 A-to-Z All Server Fields (${extraPairs.length})</div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  ${extraPairs.map(([k, v]) => `
                    <div class="row-3d py-2">
                      <div class="text-[9.5px] font-mono font-black text-slate-400 uppercase">${esc(k)}</div>
                      <div class="text-white font-semibold break-all mt-0.5">${esc(v)}</div>
                    </div>`).join("")}
                </div>
              </div>
            </div>
          </div>
        </div>`;
    }

    // 2. INLINE VIDEO PLAYER
    const playerHtml = activePlayer ? `
      <div class="card-3d space-y-2.5 border-emerald-400/60 text-xs">
        <div class="flex items-center justify-between gap-2">
          <div class="min-w-0">
            <span class="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-black text-[9.5px]">▶️ NOW PLAYING</span>
            <div class="font-black text-sm text-white truncate mt-0.5">${esc(activePlayer.title)}</div>
          </div>
          <button onclick="StudioV3.closeAppPlayer()" class="btn-3d b-rose py-1 px-2.5 text-[10.5px] shrink-0">✕ Close</button>
        </div>
        <div class="rounded-2xl overflow-hidden bg-black border border-slate-700 aspect-video relative">
          <video id="studioAppVideoEl" controls playsinline class="w-full h-full object-contain"></video>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex gap-1.5">
            ${[1, 1.25, 1.5, 2].map(sp => `<button onclick="StudioV3.setPlayerSpeed(${sp})" class="chip-3d py-1 px-2.5 text-[10.5px]">${sp}x</button>`).join("")}
          </div>
          <div class="flex gap-1.5">
            ${activePlayer.pdfUrl ? `<a href="${esc(activePlayer.pdfUrl)}" target="_blank" rel="noopener" class="btn-3d b-amber no-underline py-1 px-3 text-[10.5px]">📄 PDF</a>` : ""}
            <a href="${esc(activePlayer.rawUrl || activePlayer.url)}" target="_blank" rel="noopener" class="btn-3d b-blue no-underline py-1 px-3 text-[10.5px]">🌐 Open Link</a>
            <button onclick="StudioV3.copyText('${esc(activePlayer.rawUrl || activePlayer.url)}','Video Link Copied')" class="btn-3d b-slate py-1 px-2.5 text-[10.5px]">📋 Copy</button>
          </div>
        </div>
      </div>` : "";

    // 3. COACHING APP HEADER + BREADCRUMBS + CATEGORY CHIPS + SEARCH
    const homeEp = getHomeCoursesEndpoint(s);
    const categories = looksLikeCourses
      ? ["ALL", ...Array.from(new Set(allItems.map(x => x.category).filter(Boolean))).slice(0, 8)]
      : [];

    const appHeaderHtml = `
      <div class="rounded-3xl overflow-hidden border border-sky-400/35 bg-gradient-to-br from-[#182d5e] via-[#0e1b3c] to-[#081024] p-4 space-y-3 shadow-xl">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            ${ident.logoUrl
              ? `<img src="${esc(resolveAssetUrl(ident.logoUrl, s))}" class="w-12 h-12 rounded-2xl object-cover border border-sky-300/40 shrink-0" alt="logo">`
              : `<div class="ico-4d g-${esc(ident.color || "blue")}" style="width:48px;height:48px;font-size:22px;border-radius:15px;">${esc(ident.icon || "🏫")}</div>`}
            <div class="min-w-0">
              <div class="font-black text-base text-white truncate">${esc(ident.name || "Coaching App")}</div>
              <div class="text-[11px] text-sky-300 font-bold truncate">${esc(ident.tagline || ident.category || "Live Coaching Portal")}</div>
            </div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            ${appBreadcrumbs.length ? `<button onclick="StudioV3.appStepBack('${esc(sid)}')" class="btn-3d b-amber py-1.5 px-3 text-[11px]">← Back Screen</button>` : ""}
            ${!isFullAppMode ? `<button onclick="StudioV3.openFullCoachingApp('${esc(sid)}')" class="btn-3d b-purple py-1.5 px-3 text-[11px]">⛶ Full App</button>` : ""}
          </div>
        </div>

        ${appBreadcrumbs.length ? `
          <div class="flex items-center gap-1.5 flex-wrap text-[10.5px] font-bold bg-[#071022]/80 px-3 py-1.5 rounded-xl border border-slate-800">
            <span onclick="StudioV3.appJumpBreadcrumb('${esc(sid)}', 0)" class="text-sky-300 cursor-pointer hover:underline">🏠 Home</span>
            ${appBreadcrumbs.map((bc, bi) => `<span class="text-slate-500">›</span><span onclick="StudioV3.appJumpBreadcrumb('${esc(sid)}', ${bi + 1})" class="text-emerald-300 cursor-pointer hover:underline truncate max-w-[140px]">${esc(bc.label)}</span>`).join("")}
          </div>` : ""}

        <!-- Smart App Navigation Tabs (Only primary browsing screens + any others!) -->
        <div class="flex gap-1.5 overflow-x-auto pb-0.5">
          ${eps.map(e => {
            const er = inferEndpointRole(e);
            const ico = er === "courses_list" ? "🎓" : (er === "subjects_list" ? "📂" : (er === "content_list" ? "🎬" : (er === "video_play" ? "▶️" : (er === "test_series" ? "📝" : (er === "user_profile" ? "👤" : (er === "banners_notices" ? "📢" : "⚡"))))));
            return `<button onclick="StudioV3.appOpenEndpoint('${esc(sid)}','${esc(e.id)}')" class="chip-3d ${(curEp && curEp.id === e.id) ? "active" : ""}">${ico} ${esc(e.name.replace(/^\d+\.\s*/, ""))}</button>`;
          }).join("")}
        </div>

        ${allItems.length ? `
          <div class="space-y-2">
            <div class="flex flex-wrap gap-2 items-center">
              <input type="text" value="${esc(appSearch)}" oninput="StudioV3.setAppSearch(this.value)" placeholder="🔍 Search batch, subject, chapter, class ya teacher..." class="inp-3d flex-1 min-w-[180px] py-2 text-xs">
              <div class="flex gap-1 overflow-x-auto">
                <button onclick="StudioV3.setAppFilter('all')" class="chip-3d ${appFilter === "all" ? "active" : ""}">All (${allItems.length})</button>
                ${looksLikeCourses ? `
                  <button onclick="StudioV3.setAppFilter('free')" class="chip-3d ${appFilter === "free" ? "active" : ""}">🆓 Free</button>
                  <button onclick="StudioV3.setAppFilter('paid')" class="chip-3d ${appFilter === "paid" ? "active" : ""}">💎 Paid</button>
                ` : ""}
                ${folderItems.length ? `<button onclick="StudioV3.setAppFilter('folders')" class="chip-3d ${appFilter === "folders" ? "active" : ""}">📂 Folders (${folderItems.length})</button>` : ""}
                ${mediaItems.some(x => x.isVideo || x.videoUrl) ? `<button onclick="StudioV3.setAppFilter('videos')" class="chip-3d ${appFilter === "videos" ? "active" : ""}">🎬 Videos</button>` : ""}
                ${mediaItems.some(x => x.isPdf || x.pdfUrl) ? `<button onclick="StudioV3.setAppFilter('pdfs')" class="chip-3d ${appFilter === "pdfs" ? "active" : ""}">📄 PDFs</button>` : ""}
              </div>
            </div>
            ${categories.length > 1 ? `
              <div class="flex gap-1.5 overflow-x-auto pb-0.5">
                ${categories.map(cat => `<button onclick="StudioV3.setAppCategory('${esc(cat)}')" class="chip-3d ${appCategory === cat ? "active" : ""}">${esc(cat)}</button>`).join("")}
              </div>` : ""}
          </div>` : ""}
      </div>`;

    // 4. NO RESPONSE YET
    if (!b) {
      return `
        ${appHeaderHtml}
        <div class="card-3d text-center py-10 space-y-3 border-sky-500/35">
          <div class="text-4xl">🏫</div>
          <div class="font-black text-sm text-white">Coaching App Live Ready Hai!</div>
          <button onclick="StudioV3.appOpenEndpoint('${esc(sid)}','${esc(homeEp ? homeEp.id : "")}')" class="btn-3d b-green py-2.5 px-5 text-xs">🚀 Load Courses / Batches Now</button>
        </div>`;
    }

    // 5. FRIENDLY ERROR RECOVERY INSIDE APP VIEW (WITH INLINE VARIABLE FIX + 1-TAP COURSES RESET!)
    if (!b.ok) {
      const mVars = b.missingVars || [];
      return `
        ${appHeaderHtml}
        <div class="card-3d space-y-3 border-rose-500/50 text-xs">
          <div class="font-black text-sm text-rose-400">🔴 ${esc(b.endpointName || "API")} Failed (HTTP ${esc(b.status_code)})</div>
          <div class="text-amber-200 font-semibold leading-relaxed">💡 ${esc(b.diagnosis || b.error_message || "")}</div>
          ${mVars.length ? `
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              ${mVars.map(k => `
                <div>
                  <label class="font-mono font-bold text-amber-300">{${esc(k)}}</label>
                  <input type="text" value="${esc(lookupVarValue(getAllVars(s), k))}" placeholder="Enter ${esc(k)}..." oninput="StudioV3.updateVariableInline('${esc(sid)}','${esc(k)}',this.value)" class="inp-3d mt-0.5 font-mono py-1.5 text-xs">
                </div>`).join("")}
            </div>` : ""}
          <div class="flex flex-wrap gap-2 pt-1">
            ${homeEp && homeEp.id !== b.endpointId ? `<button onclick="StudioV3.appOpenEndpoint('${esc(sid)}','${esc(homeEp.id)}')" class="btn-3d b-green py-2 px-4">🎓 Open Courses First</button>` : ""}
            <button onclick="StudioV3.runLiveTest('${esc(sid)}')" class="btn-3d b-blue py-2 px-4">🔁 Retry Now</button>
            <button onclick="StudioV3.setTestViewMode('dev')" class="btn-3d b-slate py-2 px-4">🔧 Dev / Raw View</button>
          </div>
        </div>`;
    }

    // 6. FILTER ITEMS FOR DISPLAY
    const applyFilters = (arr) => arr.filter(it => {
      if (appSearch && !`${it.title} ${it.subtitle} ${it.description} ${it.teacher} ${it.category} ${it.id}`.toLowerCase().includes(appSearch)) return false;
      if (looksLikeCourses && appCategory !== "ALL" && it.category !== appCategory) return false;
      if (appFilter === "free") return it.isFree || Number(it.price || 0) === 0;
      if (appFilter === "paid") return !it.isFree && Number(it.price || 0) > 0;
      if (appFilter === "folders") return it.isFolder;
      if (appFilter === "videos") return it.isVideo || Boolean(it.videoUrl);
      if (appFilter === "pdfs") return it.isPdf || Boolean(it.pdfUrl);
      return true;
    });

    const visibleItems = applyFilters(allItems);

    // 7. SINGLE OBJECT / VIDEO RESOLVER / PROFILE SCREEN
    if (!visibleItems.length) {
      const rec = (b.mapped && b.mapped.record) || {};
      const harvestedVid = (b.harvested && b.harvested.video_url) || rec.videoUrl || "";
      const harvestedPdf = (b.harvested && b.harvested.pdf_url) || rec.pdfUrl || "";
      const kvPairs = Object.entries(rec.extraMeta || {}).slice(0, 24);
      return `
        ${appHeaderHtml}
        ${playerHtml}
        <div class="card-3d space-y-3 border-emerald-500/40 text-xs">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-black text-[10px]">🟢 LIVE • ${esc(b.latency_ms)}ms</span>
              <div class="font-black text-base text-white mt-1">${esc(rec.title || b.endpointName || "Details")}</div>
            </div>
            <div class="flex flex-wrap gap-2">
              ${harvestedVid ? `<button onclick="StudioV3.playVideoInApp('${esc(sid)}','${esc(rec.title || "Class")}','${esc(harvestedVid)}','${esc(harvestedPdf)}')" class="btn-3d b-green py-2 px-4">▶️ Watch Video</button>` : ""}
              ${harvestedPdf ? `<a href="${esc(harvestedPdf)}" target="_blank" rel="noopener" class="btn-3d b-amber no-underline py-2 px-4">📄 Open PDF</a>` : ""}
            </div>
          </div>
          ${kvPairs.length ? `
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              ${kvPairs.map(([k, v]) => `
                <div class="row-3d py-2">
                  <div class="text-[9.5px] font-mono font-black uppercase text-sky-300">${esc(k)}</div>
                  <div class="text-white font-bold break-all mt-0.5">${esc(v)}</div>
                </div>`).join("")}
            </div>` : `<div class="row-3d text-slate-300">Koi item match nahi hua — <b>🔧 Dev / Raw View</b> mein raw server response dekhein.</div>`}
        </div>`;
    }

    // 8A. ORIGINAL COACHING COURSES STORE GRID (HD 16:9 Thumbnails + A-to-Z Full Details!)
    if (looksLikeCourses) {
      return `
        ${appHeaderHtml}
        ${playerHtml}
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          ${visibleItems.map((it, idx) => {
            const grad = CARD_GRADS[idx % CARD_GRADS.length];
            const encIt = encodeURIComponent(JSON.stringify(it));
            const priceBadge = it.isFree || it.price === 0 || String(it.price) === "0"
              ? `<span class="px-2.5 py-1 rounded-full bg-emerald-500 text-white font-black text-[10.5px] shadow">🆓 FREE</span>`
              : (it.price !== "" ? `<span class="px-2.5 py-1 rounded-full bg-amber-400 text-slate-950 font-black text-[11px] shadow">₹${esc(it.price)}${it.mrp ? ` <s class="opacity-70 text-[9.5px]">₹${esc(it.mrp)}</s>` : ""}</span>` : "");

            return `
              <div class="rounded-2xl overflow-hidden bg-gradient-to-b from-[#162850] to-[#0a142a] border border-sky-400/30 shadow-[0_6px_0_#040915] flex flex-col">
                <div onclick="StudioV3.openCourseDetail('${encIt}')" class="cursor-pointer relative aspect-video w-full overflow-hidden ${it.thumbnail ? "bg-[#050b18]" : grad} flex items-center justify-center">
                  ${it.thumbnail
                    ? `<img src="${esc(it.thumbnail)}" loading="lazy" class="w-full h-full object-cover" onerror="this.style.display='none'">`
                    : `<div class="text-4xl">🎓</div>`}
                  <div class="absolute top-2 left-2 flex flex-wrap gap-1 max-w-[68%]">
                    ${it.category ? `<span class="px-2 py-0.5 rounded-full bg-slate-950/85 text-sky-300 font-black text-[9.5px] border border-sky-400/35 truncate">${esc(it.category)}</span>` : ""}
                    ${it.discount ? `<span class="px-2 py-0.5 rounded-full bg-rose-600 text-white font-black text-[9.5px]">${esc(it.discount)}</span>` : ""}
                  </div>
                  <div class="absolute top-2 right-2">${priceBadge}</div>
                  ${it.language ? `<span class="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-black/75 text-white font-bold text-[9.5px]">🌐 ${esc(it.language)}</span>` : ""}
                </div>

                <div class="p-3.5 flex-1 flex flex-col justify-between gap-2.5 text-xs">
                  <div class="space-y-1.5">
                    <div onclick="StudioV3.openCourseDetail('${encIt}')" class="cursor-pointer font-black text-sm text-white leading-snug hover:text-sky-300 transition">${esc(it.title)}</div>
                    ${it.subtitle || it.description ? `<div class="text-[11px] text-slate-300 line-clamp-2">${esc(it.subtitle || it.description)}</div>` : ""}
                    <div class="flex flex-wrap gap-1.5 text-[10px] font-bold pt-0.5">
                      <span class="px-2 py-0.5 rounded-lg bg-slate-900/90 text-sky-300 font-mono">#${esc(it.id)}</span>
                      ${it.teacher ? `<span class="px-2 py-0.5 rounded-lg bg-slate-900/90 text-indigo-300">👨‍🏫 ${esc(it.teacher)}</span>` : ""}
                      ${it.validity ? `<span class="px-2 py-0.5 rounded-lg bg-slate-900/90 text-emerald-300">⏳ ${esc(it.validity)}</span>` : ""}
                      ${it.videoCount ? `<span class="px-2 py-0.5 rounded-lg bg-slate-900/90 text-amber-300">🎬 ${esc(it.videoCount)}</span>` : ""}
                      ${it.pdfCount ? `<span class="px-2 py-0.5 rounded-lg bg-slate-900/90 text-cyan-300">📄 ${esc(it.pdfCount)}</span>` : ""}
                    </div>
                  </div>
                  <div class="flex gap-2 pt-1">
                    <button onclick="StudioV3.appSmartOpenItem('${esc(sid)}','courses_list','${encIt}')" class="btn-3d b-blue flex-1 py-2 text-xs">📚 Open Batch →</button>
                    <button onclick="StudioV3.openCourseDetail('${encIt}')" class="btn-3d b-purple py-2 px-3 text-xs" title="A-to-Z Full Details">👁️ Details</button>
                  </div>
                </div>
              </div>`;
          }).join("")}
        </div>`;
    }

    // 8B. MIXED RECURSIVE FOLDERS + VIDEOS + PDFs CLASSROOM SCREEN!
    const visFolders = visibleItems.filter(it => it.isFolder);
    const visMedia = visibleItems.filter(it => !it.isFolder && (it.isVideo || it.isPdf || it.videoUrl || it.pdfUrl));
    const visOthers = visibleItems.filter(it => !it.isFolder && !it.isVideo && !it.isPdf && !it.videoUrl && !it.pdfUrl);

    return `
      ${appHeaderHtml}
      ${playerHtml}

      ${visFolders.length ? `
        <div class="space-y-2.5">
          <div class="font-black text-xs text-sky-300 uppercase tracking-wider">📂 Folders / Chapters (${visFolders.length})</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            ${visFolders.map((it, idx) => {
              const grad = CARD_GRADS[idx % CARD_GRADS.length];
              const encIt = encodeURIComponent(JSON.stringify(it));
              return `
                <div onclick="StudioV3.appSmartOpenItem('${esc(sid)}','subjects_list','${encIt}')" class="card-3d cursor-pointer flex items-center gap-3 hover:border-sky-400 transition text-xs">
                  ${it.thumbnail
                    ? `<img src="${esc(it.thumbnail)}" class="w-12 h-12 rounded-2xl object-cover shrink-0 border border-sky-400/30">`
                    : `<div class="ico-4d ${grad}" style="width:48px;height:48px;font-size:22px;border-radius:14px;">📂</div>`}
                  <div class="min-w-0 flex-1">
                    <div class="font-black text-sm text-white truncate">${esc(it.title)}</div>
                    <div class="text-[10.5px] text-sky-300 font-bold mt-0.5 truncate">
                      ${it.count !== "" ? `📦 ${esc(it.count)} Items • ` : ""}ID: #${esc(it.id)}
                    </div>
                  </div>
                  <span class="btn-3d b-blue py-1.5 px-2.5 text-[11px] shrink-0">Open →</span>
                </div>`;
            }).join("")}
          </div>
        </div>` : ""}

      ${visMedia.length ? `
        <div class="space-y-2.5">
          <div class="font-black text-xs text-emerald-300 uppercase tracking-wider">🎬 Classes & PDF Notes (${visMedia.length})</div>
          <div class="space-y-2.5">
            ${visMedia.map((it, idx) => {
              const encIt = encodeURIComponent(JSON.stringify(it));
              return `
                <div class="card-3d flex flex-wrap sm:flex-nowrap items-center gap-3 border-sky-500/35 text-xs">
                  <div class="relative w-28 h-16 rounded-xl overflow-hidden bg-[#060d1f] border border-slate-700 shrink-0 flex items-center justify-center">
                    ${it.thumbnail
                      ? `<img src="${esc(it.thumbnail)}" class="w-full h-full object-cover" onerror="this.style.display='none'">`
                      : `<span class="text-2xl">${it.isPdf && !it.isVideo ? "📄" : "🎬"}</span>`}
                    ${it.isLive ? `<span class="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-rose-600 text-[8.5px] font-black text-white">LIVE</span>` : ""}
                    <span class="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/80 text-[9px] font-black text-white">${it.duration ? esc(it.duration) : `#${idx + 1}`}</span>
                  </div>
                  <div class="min-w-0 flex-1 space-y-1">
                    <div class="font-black text-sm text-white leading-snug">${esc(it.title)}</div>
                    <div class="flex flex-wrap gap-2 text-[10.5px] text-slate-400 font-bold">
                      ${it.teacher ? `<span>👨‍🏫 ${esc(it.teacher)}</span>` : ""}
                      ${it.date ? `<span>📅 ${esc(it.date)}</span>` : ""}
                      <span class="font-mono text-sky-400">#${esc(it.id)}</span>
                    </div>
                  </div>
                  <div class="flex flex-wrap gap-1.5 w-full sm:w-auto shrink-0">
                    ${it.videoUrl
                      ? `<button onclick="StudioV3.playVideoInApp('${esc(sid)}','${esc(it.title)}','${esc(it.videoUrl)}','${esc(it.pdfUrl || "")}')" class="btn-3d b-green flex-1 sm:flex-none py-2 px-3 text-[11px]">▶️ Watch</button>`
                      : (it.isVideo ? `<button onclick="StudioV3.appSmartOpenItem('${esc(sid)}','content_list','${encIt}')" class="btn-3d b-green flex-1 sm:flex-none py-2 px-3 text-[11px]">▶️ Play</button>` : "")}
                    ${it.pdfUrl ? `<a href="${esc(it.pdfUrl)}" target="_blank" rel="noopener" class="btn-3d b-amber no-underline flex-1 sm:flex-none py-2 px-3 text-[11px]">📄 PDF</a>` : ""}
                    <button onclick="StudioV3.openCourseDetail('${encIt}')" class="btn-3d b-slate py-2 px-2.5 text-[11px]" title="All Details">👁️</button>
                  </div>
                </div>`;
            }).join("")}
          </div>
        </div>` : ""}

      ${visOthers.length ? `
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          ${visOthers.map((it, idx) => {
            const encIt = encodeURIComponent(JSON.stringify(it));
            return `
              <div class="card-3d space-y-2 border-indigo-500/35 text-xs">
                <div class="flex items-center gap-3">
                  ${it.thumbnail ? `<img src="${esc(it.thumbnail)}" class="w-14 h-14 rounded-xl object-cover shrink-0 border border-sky-400/30">` : `<div class="ico-4d ${CARD_GRADS[idx % CARD_GRADS.length]}" style="width:46px;height:46px;font-size:20px;border-radius:13px;">📦</div>`}
                  <div class="min-w-0 flex-1">
                    <div class="font-black text-sm text-white truncate">${esc(it.title)}</div>
                    <div class="text-[10.5px] font-mono text-sky-300">ID: #${esc(it.id)}${it.price !== "" ? ` • ₹${esc(it.price)}` : ""}</div>
                  </div>
                </div>
                <div class="flex gap-2">
                  <button onclick="StudioV3.appSmartOpenItem('${esc(sid)}','${esc(role)}','${encIt}')" class="btn-3d b-blue flex-1 py-1.5 text-[11px]">Open →</button>
                  <button onclick="StudioV3.openCourseDetail('${encIt}')" class="btn-3d b-purple py-1.5 px-3 text-[11px]">👁️ Details</button>
                </div>
              </div>`;
          }).join("")}
        </div>` : ""}
    `;
  }

  // ==================== PUBLIC CONTROLLER (window.StudioV3) ====================
  window.StudioV3 = {
    setFilter(f) { listFilter = f; window.SlideRouter.refresh(); },
    setSearch(q) { listSearch = String(q || "").trim().toLowerCase(); window.SlideRouter.refresh(); },
    setExecMode(m) { execMode = m; window.SlideRouter.refresh(); },
    setTestViewMode(m) { testViewMode = m; window.SlideRouter.refresh(); },
    setAddDetailsTab(t) { addDetailsTab = t; window.SlideRouter.refresh(); },
    setAppSearch(q) { appSearch = String(q || "").trim().toLowerCase(); window.SlideRouter.refresh(); },
    setAppCategory(c) { appCategory = c; window.SlideRouter.refresh(); },
    setAppFilter(f) { appFilter = f; window.SlideRouter.refresh(); },
    toggleAutoHarvest() { autoHarvestEnabled = !autoHarvestEnabled; window.SlideRouter.refresh(); },
    selectEndpoint(eid) { selectedEpId = eid; window.SlideRouter.refresh(); },

    stepEndpoint(sid, dir) {
      const s = findServer(sid);
      const eps = (s && s.endpoints) || [];
      if (!eps.length) return;
      const idx = Math.max(0, eps.findIndex(e => e.id === selectedEpId));
      selectedEpId = eps[(idx + dir + eps.length) % eps.length].id;
      window.SlideRouter.refresh();
    },

    openFullCoachingApp(sid) {
      const s = findServer(sid);
      if (!s) return;
      activeServerId = s.id;
      appBreadcrumbs = [];
      selectedCourseDetail = null;
      activePlayer = null;
      appSearch = "";
      appCategory = "ALL";
      appFilter = "all";
      const homeEp = getHomeCoursesEndpoint(s);
      selectedEpId = homeEp ? homeEp.id : "";
      lastTestBundle = null; // Always start fresh from Courses Home (never stale play.php 400 error!)
      window.SlideRouter.open("studio_f_app_preview", { serverId: s.id });
    },

    openCourseDetail(itemEnc) {
      selectedCourseDetail = JSON.parse(decodeURIComponent(itemEnc));
      window.SlideRouter.refresh();
    },

    closeCourseDetail() {
      selectedCourseDetail = null;
      window.SlideRouter.refresh();
    },

    // SMART ITEM ROUTER: Courses -> Folders -> Recursive Subfolders -> Play Video / Open PDF!
    async appSmartOpenItem(sid, currentRole, itemEnc) {
      const s = findServer(sid);
      if (!s) return;
      const itemObj = JSON.parse(decodeURIComponent(itemEnc));
      selectedCourseDetail = null;

      // Save current screen into breadcrumbs
      if (lastTestBundle && lastTestBundle.ok) {
        appBreadcrumbs.push({
          label: itemObj.title || "Folder",
          epId: lastTestBundle.endpointId,
          bundle: lastTestBundle,
          varsSnapshot: { ...(s.variables || {}) }
        });
        if (appBreadcrumbs.length > 10) appBreadcrumbs.shift();
      }

      // Case 1: Direct Video URL already present -> Play immediately!
      if (itemObj.videoUrl && !itemObj.isFolder && currentRole !== "courses_list") {
        this.playVideoInApp(sid, itemObj.title || "Video Class", itemObj.videoUrl, itemObj.pdfUrl || "");
        return;
      }

      // Case 2: Direct PDF URL only -> Open PDF!
      if (itemObj.pdfUrl && !itemObj.isFolder && !itemObj.isVideo && currentRole !== "courses_list") {
        window.open(itemObj.pdfUrl, "_blank", "noopener");
        return;
      }

      // Harvest IDs from clicked item
      const harvested = harvestFromSingleItem(itemObj, currentRole);
      applyHarvestedVars(s, harvested);
      scheduleQuietCloudSync(sid);

      // Decide exact target endpoint intelligently (NEVER misroute a folder to play.php!)
      let targetEp = null;
      const folderEp = findRoleEndpoint(s, "subjects_list", "folderEndpointId");
      const lessonsEp = findRoleEndpoint(s, "content_list", "lessonsEndpointId");
      const playEp = findRoleEndpoint(s, "video_play", "playEndpointId");

      if (currentRole === "courses_list") {
        // Clicking a Course opens Folders/Chapters first (with folder_id reset so root chapters load!)
        s.variables.folder_id = "";
        s.variables.chapter_id = "";
        targetEp = folderEp || lessonsEp;
      } else if (itemObj.isFolder) {
        // Clicking a Folder stays on the Recursive Folder endpoint (or Lessons endpoint if configured)
        targetEp = (s.appWorkflow && s.appWorkflow.recursiveFolders !== false && folderEp) ? folderEp : (lessonsEp || folderEp);
      } else if (itemObj.isVideo) {
        // Clicking a Video without direct URL calls Play Resolver with lesson_id
        targetEp = playEp || lessonsEp;
      } else {
        targetEp = folderEp || lessonsEp || playEp;
      }

      if (!targetEp) {
        window.OwnerUI.toast("🎯 IDs Auto-Filled! (Agla endpoint Folder 3 mein configure karein)", "info");
        window.SlideRouter.refresh();
        return;
      }

      selectedEpId = targetEp.id;
      appSearch = "";
      appCategory = "ALL";
      appFilter = "all";
      activePlayer = null;
      await this.runLiveTest(sid);

      // If play resolver returned a video_url, auto-open inline player!
      if (inferEndpointRole(targetEp) === "video_play" && lastTestBundle && lastTestBundle.ok) {
        const vid = (lastTestBundle.harvested && lastTestBundle.harvested.video_url) || "";
        if (vid) this.playVideoInApp(sid, itemObj.title || "Video Class", vid, itemObj.pdfUrl || "");
      }
    },

    async appOpenEndpoint(sid, epId) {
      if (!epId) return;
      selectedEpId = epId;
      selectedCourseDetail = null;
      appSearch = "";
      appCategory = "ALL";
      appFilter = "all";
      activePlayer = null;
      await this.runLiveTest(sid);
    },

    appStepBack(sid) {
      if (!appBreadcrumbs.length) return;
      const prev = appBreadcrumbs.pop();
      const s = findServer(sid);
      if (s && prev.varsSnapshot) s.variables = { ...prev.varsSnapshot };
      selectedEpId = prev.epId;
      lastTestBundle = prev.bundle;
      selectedCourseDetail = null;
      activePlayer = null;
      appSearch = "";
      appFilter = "all";
      window.SlideRouter.refresh();
    },

    appJumpBreadcrumb(sid, targetIdx) {
      if (targetIdx === 0) {
        const first = appBreadcrumbs[0];
        appBreadcrumbs = [];
        if (first) {
          const s = findServer(sid);
          if (s && first.varsSnapshot) s.variables = { ...first.varsSnapshot };
          selectedEpId = first.epId;
          lastTestBundle = first.bundle;
        }
      } else if (targetIdx < appBreadcrumbs.length) {
        const target = appBreadcrumbs[targetIdx];
        appBreadcrumbs = appBreadcrumbs.slice(0, targetIdx);
        const s = findServer(sid);
        if (s && target.varsSnapshot) s.variables = { ...target.varsSnapshot };
        selectedEpId = target.epId;
        lastTestBundle = target.bundle;
      }
      selectedCourseDetail = null;
      activePlayer = null;
      window.SlideRouter.refresh();
    },

    playVideoInApp(sid, title, rawUrl, pdfUrl = "") {
      const s = findServer(sid);
      let finalPlayUrl = rawUrl;
      const hlsProxy = (s && s.mediaAndPlayer && s.mediaAndPlayer.hlsProxyUrl) || "";
      if (hlsProxy && !rawUrl.startsWith(hlsProxy)) {
        const sep = hlsProxy.includes("?") ? "&" : "?";
        finalPlayUrl = `${hlsProxy}${sep}url=${encodeURIComponent(rawUrl)}`;
      }
      activePlayer = { title, url: finalPlayUrl, rawUrl, pdfUrl };
      window.SlideRouter.refresh();
      setTimeout(() => {
        const vEl = document.getElementById("studioAppVideoEl");
        if (vEl) attachHlsPlayer(vEl, finalPlayUrl);
      }, 60);
    },

    closeAppPlayer() {
      if (hlsJsInstance) { try { hlsJsInstance.destroy(); } catch {} hlsJsInstance = null; }
      activePlayer = null;
      window.SlideRouter.refresh();
    },

    setPlayerSpeed(sp) {
      const v = document.getElementById("studioAppVideoEl");
      if (v) { v.playbackRate = sp; window.OwnerUI.toast(`⚡ Speed: ${sp}x`, "info"); }
    },

    // 🧠 EXPLICIT AUTO-LEARN BUTTON FROM DEV VIEW
    learnCurrentResponse(sid) {
      const s = findServer(sid);
      if (!s || !lastTestBundle || !lastTestBundle.parsedJson) {
        return window.OwnerUI.toast("Pehle koi JSON API test karein!", "warning");
      }
      const ep = (s.endpoints || []).find(e => e.id === lastTestBundle.endpointId);
      if (!ep) return;
      const sch = learnSchemaFromResponse(s, ep, lastTestBundle.parsedJson);
      if (sch) {
        window.OwnerUI.toast(`🧠 Learned ${Object.keys(sch.itemFields || {}).length} fields & saved to A-to-Z JSON!`, "success");
        window.SlideRouter.refresh();
      }
    },

    // ---- CORE CRUD HANDLERS ----
    createNewServer() {
      const s = makeFullFormatTemplate("New Coaching Platform");
      servers.unshift(s);
      activeServerId = s.id;
      selectedEpId = (getHomeCoursesEndpoint(s) || s.endpoints[0]).id;
      scheduleQuietCloudSync(s.id);
      window.OwnerUI.toast("➕ New A-to-Z Server v5 Created!", "success");
      window.SlideRouter.open("server_studio_hub", { serverId: s.id });
    },

    openServerHub(sid) {
      const s = findServer(sid);
      if (!s) return;
      activeServerId = s.id;
      const homeEp = getHomeCoursesEndpoint(s);
      selectedEpId = homeEp ? homeEp.id : "";
      window.SlideRouter.open("server_studio_hub", { serverId: s.id });
    },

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
      window.OwnerUI.toast(`🟢 ${okCnt}/${servers.length} Servers Synced!`, "success");
      window.SlideRouter.refresh();
    },

    async pullFromCloud() {
      if (!window.OwnerAPI.getOwnerKey()) {
        const k = prompt("Render wala OWNER_MASTER_KEY daalein:");
        if (!k || !k.trim()) return;
        window.OwnerAPI.setOwnerKey(k.trim());
      }
      pulledOnce = false;
      await pullFromCloudOnce();
      window.OwnerUI.toast(`✅ Loaded ${servers.length} Servers`, "success");
    },

    autoUpdateBase(sid) {
      const s = findServer(sid);
      if (!s) return;
      s.identity = {
        ...s.identity,
        name: (document.getElementById("bName")?.value || "").trim() || "Untitled Server",
        slug: (document.getElementById("bSlug")?.value || "").trim().toLowerCase(),
        tagline: (document.getElementById("bTagline")?.value ?? s.identity.tagline ?? "").trim(),
        category: (document.getElementById("bCat")?.value || "Coaching / App").trim(),
        icon: (document.getElementById("bIcon")?.value || "🏫").trim() || "🏫",
        color: document.getElementById("bColor")?.value || "blue",
        portalUrl: (document.getElementById("bPortal")?.value || "").trim(),
        assetBaseUrl: (document.getElementById("bAssetBase")?.value || "").trim()
      };
      s.server = {
        ...s.server,
        baseUrl: (document.getElementById("bBaseUrl")?.value || "").trim(),
        apiPrefix: (document.getElementById("bPrefix")?.value || "").trim(),
        proxyWorkerUrl: (document.getElementById("bProxy")?.value || "").trim(),
        timeoutMs: Math.max(1500, Number(document.getElementById("bTimeout")?.value || 12000)),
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
      if (!k) return window.OwnerUI.toast("Variable Key daalein", "warning");
      s.variables = { ...(s.variables || {}), [k]: v };
      scheduleQuietCloudSync(sid);
      window.OwnerUI.toast(`✅ {${k}} Saved!`, "success");
      window.SlideRouter.refresh();
    },

    updateVariableInline(sid, key, val) {
      const s = findServer(sid);
      if (!s) return;
      s.variables = { ...(s.variables || {}), [key]: val };
      scheduleQuietCloudSync(sid);
      const testUrlEl = document.getElementById("tLiveUrlPreview");
      if (testUrlEl) {
        const ep = (s.endpoints || []).find(e => e.id === selectedEpId) || (s.endpoints || [])[0];
        if (ep) testUrlEl.textContent = buildFinalUrl(s, ep);
      }
    },

    deleteVariable(sid, key) {
      const s = findServer(sid);
      if (!s || !s.variables) return;
      delete s.variables[key];
      scheduleQuietCloudSync(sid);
      window.SlideRouter.refresh();
    },

    addHeader(sid, presetKey = "", presetVal = "") {
      const s = findServer(sid);
      if (!s) return;
      const key = (presetKey || document.getElementById("hNewKey")?.value || "").trim();
      const value = (presetVal || document.getElementById("hNewVal")?.value || "").trim();
      if (!key) return window.OwnerUI.toast("Header Key required hai!", "warning");
      s.headers = [...(s.headers || []), { key, value, type: "static", enabled: true }];
      scheduleQuietCloudSync(sid);
      window.SlideRouter.refresh();
    },
    startEditHeader(idx) { editHdrIdx = idx; window.SlideRouter.refresh(); },
    saveEditHeader(sid, idx) {
      const s = findServer(sid);
      if (!s || !s.headers[idx]) return;
      s.headers[idx] = { ...s.headers[idx], key: (document.getElementById(`hEdKey_${idx}`)?.value || "").trim(), value: (document.getElementById(`hEdVal_${idx}`)?.value || "").trim() };
      editHdrIdx = -1;
      scheduleQuietCloudSync(sid);
      window.SlideRouter.refresh();
    },
    toggleHeader(sid, idx) { const s = findServer(sid); if (s && s.headers[idx]) { s.headers[idx].enabled = s.headers[idx].enabled === false; scheduleQuietCloudSync(sid); window.SlideRouter.refresh(); } },
    deleteHeader(sid, idx) { const s = findServer(sid); if (s) { s.headers.splice(idx, 1); editHdrIdx = -1; scheduleQuietCloudSync(sid); window.SlideRouter.refresh(); } },

    addCookie(sid) {
      const s = findServer(sid);
      if (!s) return;
      const name = (document.getElementById("cNewName")?.value || "").trim();
      const value = (document.getElementById("cNewVal")?.value || "").trim();
      const domain = (document.getElementById("cNewDom")?.value || "").trim();
      if (!name) return window.OwnerUI.toast("Cookie Name required hai!", "warning");
      s.cookies = [...(s.cookies || []), { name, value, domain, path: "/", enabled: true }];
      scheduleQuietCloudSync(sid);
      window.SlideRouter.refresh();
    },
    importRawCookieString(sid) {
      const s = findServer(sid);
      const raw = (document.getElementById("cRawPaste")?.value || "").trim();
      if (!s || !raw) return;
      const map = new Map((s.cookies || []).map(c => [c.name, c]));
      let cnt = 0;
      raw.replace(/^Cookie:\s*/i, "").split(";").forEach(pair => {
        const eq = pair.indexOf("=");
        if (eq > 0) {
          const n = pair.slice(0, eq).trim();
          const v = pair.slice(eq + 1).trim();
          if (n) { map.set(n, { name: n, value: v, domain: "", path: "/", enabled: true }); cnt++; }
        }
      });
      s.cookies = Array.from(map.values());
      scheduleQuietCloudSync(sid);
      window.OwnerUI.toast(`🍪 ${cnt} Cookies Split!`, "success");
      window.SlideRouter.refresh();
    },
    startEditCookie(idx) { editCkIdx = idx; window.SlideRouter.refresh(); },
    saveEditCookie(sid, idx) {
      const s = findServer(sid);
      if (!s || !s.cookies[idx]) return;
      s.cookies[idx] = { ...s.cookies[idx], name: (document.getElementById(`cEdName_${idx}`)?.value || "").trim(), value: (document.getElementById(`cEdVal_${idx}`)?.value || "").trim(), domain: (document.getElementById(`cEdDom_${idx}`)?.value || "").trim() };
      editCkIdx = -1;
      scheduleQuietCloudSync(sid);
      window.SlideRouter.refresh();
    },
    toggleCookie(sid, idx) { const s = findServer(sid); if (s && s.cookies[idx]) { s.cookies[idx].enabled = s.cookies[idx].enabled === false; scheduleQuietCloudSync(sid); window.SlideRouter.refresh(); } },
    deleteCookie(sid, idx) { const s = findServer(sid); if (s) { s.cookies.splice(idx, 1); editCkIdx = -1; scheduleQuietCloudSync(sid); window.SlideRouter.refresh(); } },

    fillDefaultRoleExp() {
      const role = document.getElementById("epNewRole")?.value || "custom";
      const box = document.getElementById("epNewExp");
      if (box) box.value = ROLE_EXPLANATIONS[role] || ROLE_EXPLANATIONS.custom;
    },

    addOrUpdateEndpoint(sid, existingId = "") {
      const s = findServer(sid);
      if (!s) return;
      const g = (id1, id2) => (document.getElementById(existingId ? id1 : id2)?.value || "").trim();
      const name = g("epEd_Name", "epNewName");
      const method = g("epEd_Method", "epNewMethod") || "GET";
      const path = g("epEd_Path", "epNewPath");
      const role = g("epEd_Role", "epNewRole") || "custom";
      const explanation = g("epEd_Exp", "epNewExp") || ROLE_EXPLANATIONS[role] || "";
      const bodyRaw = g("epEd_Body", "epNewBody");
      const extractRaw = g("epEd_Extract", "epNewExtract");
      const nextEp = g("epEd_Next", "epNewNext");
      const passKey = g("epEd_PKey", "epNewPKey");
      const passSrc = g("epEd_PSrc", "epNewPSrc") || "id";
      if (!name || !path) return window.OwnerUI.toast("Endpoint Name aur Path required hai!", "warning");

      let bodyObj = null;
      if (bodyRaw) { try { bodyObj = JSON.parse(bodyRaw); } catch { bodyObj = bodyRaw; } }
      let extractVars = {};
      if (extractRaw) { try { extractVars = JSON.parse(extractRaw); } catch { return window.OwnerUI.toast("Auto-Extract JSON invalid hai!", "warning"); } }

      const oldEp = existingId ? (s.endpoints || []).find(x => x.id === existingId) : null;
      const epObj = {
        id: existingId || ("ep_" + Date.now().toString(36).slice(-5)),
        name, method,
        path: path.startsWith("/") || /^https?:\/\//i.test(path) ? path : `/${path}`,
        role, explanation, body: bodyObj, extractVars,
        onClickOpenEndpoint: nextEp,
        passParam: passKey ? { [passKey]: passSrc } : {},
        responseMap: (oldEp && oldEp.responseMap) || { type: "list", rootPath: "$.data", fields: { id: "id", title: "title", thumbnail: "thumbnail" } },
        enabled: true
      };

      if (existingId) {
        s.endpoints = (s.endpoints || []).map(x => x.id === existingId ? epObj : x);
        editEpId = "";
      } else {
        s.endpoints = [...(s.endpoints || []), epObj];
        selectedEpId = epObj.id;
      }
      scheduleQuietCloudSync(sid);
      window.OwnerUI.toast(`✅ Endpoint "${name}" Saved!`, "success");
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

    async checkSingleLinkNow(sid, epId) {
      selectedEpId = epId;
      window.SlideRouter.open("studio_f_test", { serverId: sid });
      await this.runLiveTest(sid);
    },

    async checkAllLinks(sid) {
      const s = findServer(sid);
      if (!s || !(s.endpoints || []).length) return window.OwnerUI.toast("Koi endpoint nahi hai!", "warning");
      window.OwnerUI.toast(`⚡ Chained Check: ${s.endpoints.length} APIs...`, "info");
      let okCnt = 0;
      for (let i = 0; i < s.endpoints.length; i++) {
        const res = await runSingleEndpointTest(s, s.endpoints[i], {}, execMode, false);
        lastTestBundle = res;
        if (res.ok) okCnt++;
        if (i < s.endpoints.length - 1) await new Promise(r => setTimeout(r, 650));
      }
      window.OwnerUI.toast(`✅ Chained Check: ${okCnt}/${s.endpoints.length} OK!`, okCnt === s.endpoints.length ? "success" : "warning");
      window.SlideRouter.refresh();
    },

    // ---- FOLDER 10: ADDITIONAL DETAILS + RESPONSE CONTRACT + WORKFLOW ----
    addExtraEndpoint(sid) {
      const s = findServer(sid);
      if (!s) return;
      const name = (document.getElementById("exEpName")?.value || "").trim();
      const method = document.getElementById("exEpMethod")?.value || "GET";
      const path = (document.getElementById("exEpPath")?.value || "").trim();
      const role = document.getElementById("exEpRole")?.value || "custom";
      const notes = (document.getElementById("exEpNotes")?.value || "").trim();
      const addToMain = Boolean(document.getElementById("exEpSyncMain")?.checked);
      if (!name || !path) return window.OwnerUI.toast("Extra Endpoint Name aur Path daalein!", "warning");
      const item = {
        id: "extra_" + Date.now().toString(36).slice(-5),
        name, method, path: path.startsWith("/") || /^https?:\/\//i.test(path) ? path : `/${path}`,
        role, explanation: notes || ROLE_EXPLANATIONS[role] || ROLE_EXPLANATIONS.custom,
        body: null, notes, extractVars: {},
        responseMap: { type: "list", rootPath: "$.data", fields: { id: "id", title: "title" } },
        onClickOpenEndpoint: "", passParam: {}, enabled: true
      };
      s.additionalDetails.extraEndpoints.push(item);
      if (addToMain) s.endpoints.push({ ...item });
      scheduleQuietCloudSync(sid);
      window.OwnerUI.toast(`➕ Extra Endpoint "${name}" Added!`, "success");
      window.SlideRouter.refresh();
    },
    promoteExtraToMain(sid, exId) {
      const s = findServer(sid);
      const ex = s && (s.additionalDetails.extraEndpoints || []).find(x => x.id === exId);
      if (!ex) return;
      if (!s.endpoints.some(e => e.id === ex.id)) {
        s.endpoints.push({ ...ex });
        scheduleQuietCloudSync(sid);
        window.OwnerUI.toast(`✅ "${ex.name}" Main Endpoints mein add ho gaya!`, "success");
      }
      window.SlideRouter.refresh();
    },
    deleteExtraEndpoint(sid, exId) {
      const s = findServer(sid);
      if (!s) return;
      s.additionalDetails.extraEndpoints = (s.additionalDetails.extraEndpoints || []).filter(x => x.id !== exId);
      scheduleQuietCloudSync(sid);
      window.SlideRouter.refresh();
    },
    addCustomField(sid) {
      const s = findServer(sid);
      if (!s) return;
      const k = (document.getElementById("cfNewKey")?.value || "").trim();
      const v = (document.getElementById("cfNewVal")?.value || "").trim();
      if (!k) return;
      s.additionalDetails.customFields[k] = v;
      scheduleQuietCloudSync(sid);
      window.SlideRouter.refresh();
    },
    updateCustomFieldInline(sid, k, v) { const s = findServer(sid); if (s) { s.additionalDetails.customFields[k] = v; scheduleQuietCloudSync(sid); } },
    deleteCustomField(sid, k) { const s = findServer(sid); if (s) { delete s.additionalDetails.customFields[k]; scheduleQuietCloudSync(sid); window.SlideRouter.refresh(); } },

    saveWorkflowContract(sid) {
      const s = findServer(sid);
      if (!s) return;
      s.appWorkflow = {
        ...s.appWorkflow,
        homeEndpointId: document.getElementById("wfHomeEp")?.value || "",
        folderEndpointId: document.getElementById("wfFolderEp")?.value || "",
        lessonsEndpointId: document.getElementById("wfLessonsEp")?.value || "",
        playEndpointId: document.getElementById("wfPlayEp")?.value || "",
        recursiveFolders: Boolean(document.getElementById("wfRecFold")?.checked)
      };
      const dictRaw = document.getElementById("wfDataDictJson")?.value;
      if (dictRaw && dictRaw.trim()) {
        try { s.dataDictionary = JSON.parse(dictRaw); } catch { return window.OwnerUI.toast("Data Dictionary JSON invalid hai!", "warning"); }
      }
      scheduleQuietCloudSync(sid);
      window.OwnerUI.toast("🧠 App Workflow & Data Dictionary Saved!", "success");
    },

    saveAdditionalDetailsSection(sid, section) {
      const s = findServer(sid);
      if (!s) return;
      const val = (id, fb = "") => (document.getElementById(id)?.value ?? fb).trim();
      const chk = (id, fb = false) => document.getElementById(id) ? Boolean(document.getElementById(id).checked) : fb;
      if (section === "media") {
        s.mediaAndPlayer = { ...s.mediaAndPlayer, hlsProxyUrl: val("adHlsProxy"), videoReferer: val("adVidRef"), videoOrigin: val("adVidOrig"), videoUserAgent: val("adVidUa"), defaultQuality: val("adVidQual", "720p"), overlayTransparency: Number(val("adOverlay", "92") || 92), landscapeFullscreen: chk("adLandFs", true), pdfDownloadAllowed: chk("adPdfDl", true), watermarkText: val("adWmark") };
      } else if (section === "appsec") {
        s.identity = { ...s.identity, logoUrl: val("adLogoUrl"), bannerUrl: val("adBannerUrl"), appDownloadUrl: val("adAppDlUrl"), shareUrl: val("adShareUrl"), telegramUrl: val("adTgUrl"), whatsappUrl: val("adWaUrl"), supportPhone: val("adSupPhone"), supportEmail: val("adSupEmail") };
        s.server = { ...s.server, aesKey: val("adAesKey"), aesIv: val("adAesIv"), hmacSecret: val("adHmac") };
        s.appAndSecurity = { ...s.appAndSecurity, androidPackageName: val("adPkgName"), minApkVersion: val("adMinApk", "1.0.0"), forceUpdate: chk("adForceUpd", false), apkUpdateUrl: val("adApkUrl"), screenshotGuard: chk("adScreenGuard", true), vpnBlocker: chk("adVpnBlock", false), maintenanceMode: chk("adMaintMode", false), maintenanceMessage: val("adMaintMsg") };
      } else if (section === "payments") {
        s.paymentsAndStore = { ...s.paymentsAndStore, utrEnabled: chk("adUtrEn", true), upi1: val("adUpi1"), upi2: val("adUpi2"), upiRotation: val("adUpiRot", "rotate"), qrUrl: val("adQrUrl"), demoEnabled: chk("adDemoEn", true), defaultDemoCount: Number(val("adDemoCnt", "3") || 3), couponsEnabled: chk("adCoupEn", true) };
        s.additionalDetails.notes = val("adAdminNotes");
      }
      scheduleQuietCloudSync(sid);
    },

    saveCaptureConfig(sid) {
      const s = findServer(sid);
      if (!s) return;
      const cfg = {
        enabled: true,
        loginEndpointId: document.getElementById("capEpSel")?.value || "",
        extractTokenPath: (document.getElementById("capTokPath")?.value || "$.data.token").trim(),
        saveToVar: (document.getElementById("capSaveVar")?.value || "user_token").trim(),
        autoCaptureCookies: Boolean(document.getElementById("capAutoCk")?.checked),
        autoRetryOn401: Boolean(document.getElementById("capAuto401")?.checked)
      };
      s.captureAuth = { ...s.captureAuth, ...cfg };
      s.auth = { ...s.auth, ...cfg };
      scheduleQuietCloudSync(sid);
    },

    async runCaptureNow(sid) {
      this.saveCaptureConfig(sid);
      const s = findServer(sid);
      const epId = (s && s.captureAuth && s.captureAuth.loginEndpointId) || selectedEpId || ((s.endpoints || [])[0] || {}).id;
      const ep = (s.endpoints || []).find(e => e.id === epId);
      if (!ep) return window.OwnerUI.toast("Login/Probe endpoint select karein!", "warning");
      lastTestBundle = await runSingleEndpointTest(s, ep, {}, execMode, true);
      window.OwnerUI.toast(lastTestBundle.ok ? "🟢 Captured Cookies & Headers!" : `🔴 HTTP ${lastTestBundle.status_code}`, lastTestBundle.ok ? "success" : "warning");
      window.SlideRouter.refresh();
    },

    quickSaveCapturedCookie(sid, name, value, domain = "") {
      const s = findServer(sid);
      if (!s) return;
      const map = new Map((s.cookies || []).map(c => [c.name, c]));
      map.set(name, { name, value, domain, path: "/", enabled: true });
      s.cookies = Array.from(map.values());
      scheduleQuietCloudSync(sid);
      window.OwnerUI.toast(`🍪 Saved "${name}"!`, "success");
    },

    quickSaveHeaderToVar(sid, key, value) {
      const s = findServer(sid);
      if (!s) return;
      const vKey = key.toLowerCase().replace(/[^a-z0-9]+/g, "_");
      s.variables = { ...(s.variables || {}), [vKey]: value };
      scheduleQuietCloudSync(sid);
      window.OwnerUI.toast(`✅ Saved as {${vKey}}!`, "success");
    },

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
      window.OwnerUI.toast("🗺️ Mapper Saved!", "success");
      window.SlideRouter.refresh();
    },

    async runLiveTest(sid, overrideVars = null) {
      const s = findServer(sid);
      if (!s) return;
      const ep = (s.endpoints || []).find(e => e.id === selectedEpId) || getHomeCoursesEndpoint(s);
      if (!ep) return window.OwnerUI.toast("Pehle Endpoints folder mein koi API add karein!", "warning");

      const saveCap = document.getElementById("tSaveCap") ? Boolean(document.getElementById("tSaveCap").checked) : true;
      window.OwnerUI.toast(`🧪 Loading ${ep.name}...`, "info");
      lastTestBundle = await runSingleEndpointTest(s, ep, overrideVars || {}, execMode, saveCap);

      const hKeys = Object.keys(lastTestBundle.harvested || {});
      if (lastTestBundle.ok && hKeys.length) {
        window.OwnerUI.toast(`⚡ Auto-Fetched ${hKeys.join(", ")}!`, "success");
      }
      window.SlideRouter.refresh();
    },

    copyText(txt, label = "Copied") {
      try { navigator.clipboard.writeText(txt); window.OwnerUI.toast(`📋 ${label}!`, "success"); } catch {}
    },

    // ---- HYPER-ADVANCED A-TO-Z v5 JSON DOWNLOAD & FULL AUTO-FILL UPLOAD ----
    downloadServerFormat(sid = "") {
      const s = sid ? findServer(sid) : makeFullFormatTemplate("Example Coaching Platform");
      const slug = (s.identity && s.identity.slug) || "coaching_blueprint";
      triggerDownload(`${slug}_atoz_blueprint_v5.json`, s);
      window.OwnerUI.toast(`📥 Downloaded A-to-Z Blueprint v5 (${slug}_atoz_blueprint_v5.json)`, "success");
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
        const base = targetSid ? (findServer(targetSid) || makeFullFormatTemplate()) : makeFullFormatTemplate();
        const ident = { ...base.identity, ...(parsed.identity || {}) };
        if (!ident.name) ident.name = parsed.name || file.name.replace(/\.json$/i, "");
        if (!ident.slug) ident.slug = ident.name.toLowerCase().replace(/[^a-z0-9]+/g, "_");

        const rawEps = Array.isArray(parsed.endpoints) ? parsed.endpoints : base.endpoints;
        const eps = rawEps.map((e, i) => {
          const infRole = inferEndpointRole(e);
          return {
            id: e.id || `ep_${i + 1}`,
            name: e.name || `API #${i + 1}`,
            role: infRole,
            explanation: e.explanation || e.notes || ROLE_EXPLANATIONS[infRole] || ROLE_EXPLANATIONS.custom,
            method: (e.method || "GET").toUpperCase(),
            path: e.path || "/",
            body: e.body ?? null,
            requiredVars: Array.isArray(e.requiredVars) ? e.requiredVars : [],
            producesVars: Array.isArray(e.producesVars) ? e.producesVars : [],
            extractVars: e.extractVars && typeof e.extractVars === "object" ? e.extractVars : {},
            responseMap: e.responseMap || { type: "list", rootPath: "$.data", fields: { id: "id", title: "title", thumbnail: "thumbnail" } },
            onClickOpenEndpoint: e.onClickOpenEndpoint || "",
            passParam: e.passParam || {},
            enabled: e.enabled !== false
          };
        });

        const mergedVars = { ...(base.variables || {}), ...(parsed.variables || {}) };
        const tmpSrv = { headers: Array.isArray(parsed.headers) ? parsed.headers : base.headers };
        eps.forEach(ep => {
          getRequiredPlaceholders(tmpSrv, ep).forEach(ph => {
            if (!(ph in mergedVars)) mergedVars[ph] = "";
          });
        });

        // Auto-wire appWorkflow from inferred roles if not explicitly set in uploaded JSON!
        const findByInf = (r) => (eps.find(e => e.role === r) || {}).id || "";
        const autoWorkflow = {
          ...base.appWorkflow,
          homeEndpointId: findByInf("courses_list") || (eps[0] && eps[0].id) || "",
          folderEndpointId: findByInf("subjects_list"),
          lessonsEndpointId: findByInf("content_list"),
          playEndpointId: findByInf("video_play"),
          hlsProxyEndpointId: findByInf("hls_proxy"),
          testsEndpointId: findByInf("test_series"),
          profileEndpointId: findByInf("user_profile"),
          ...(parsed.appWorkflow || {})
        };

        const merged = ensureServerDefaults({
          ...base, ...parsed,
          schema: "raj_server_studio_v5",
          id: targetSid || parsed.id || ident.slug,
          identity: ident,
          server: { ...base.server, ...(parsed.server || {}) },
          responseContract: { ...base.responseContract, ...(parsed.responseContract || {}) },
          dataDictionary: parsed.dataDictionary ? {
            course: { ...base.dataDictionary.course, ...(parsed.dataDictionary.course || {}) },
            folder: { ...base.dataDictionary.folder, ...(parsed.dataDictionary.folder || {}) },
            lesson: { ...base.dataDictionary.lesson, ...(parsed.dataDictionary.lesson || {}) }
          } : base.dataDictionary,
          appWorkflow: autoWorkflow,
          headers: Array.isArray(parsed.headers) ? parsed.headers : base.headers,
          cookies: Array.isArray(parsed.cookies) ? parsed.cookies : base.cookies,
          variables: mergedVars,
          endpoints: eps,
          mediaAndPlayer: { ...base.mediaAndPlayer, ...(parsed.mediaAndPlayer || {}), ...(parsed.mediaAndApp || {}) },
          appAndSecurity: { ...base.appAndSecurity, ...(parsed.appAndSecurity || {}), ...(parsed.mediaAndApp || {}) },
          paymentsAndStore: { ...base.paymentsAndStore, ...(parsed.paymentsAndStore || {}) },
          additionalDetails: {
            extraEndpoints: Array.isArray(parsed.additionalDetails?.extraEndpoints) ? parsed.additionalDetails.extraEndpoints : base.additionalDetails.extraEndpoints,
            customFields: { ...(base.additionalDetails?.customFields || {}), ...(parsed.additionalDetails?.customFields || {}) },
            notes: String(parsed.additionalDetails?.notes ?? base.additionalDetails?.notes ?? "")
          },
          publish: { ...base.publish, ...(parsed.publish || {}) },
          updated_at: nowIst()
        });

        const idx = servers.findIndex(x => x.id === merged.id);
        if (idx >= 0) servers[idx] = merged;
        else servers.unshift(merged);

        activeServerId = merged.id;
        selectedEpId = (getHomeCoursesEndpoint(merged) || {}).id || "";
        scheduleQuietCloudSync(merged.id);
        window.OwnerUI.toast(`✅ A-to-Z Blueprint Auto-Filled: "${ident.name}" (${eps.length} APIs)!`, "success");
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
      s.publish = { ...s.publish, published: publishFlag, env: publishFlag ? env : "draft", spawnFolder, published_at: publishFlag ? nowIst() : "" };
      persistLocal(sid);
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
      copy.publish = { ...copy.publish, published: false, env: "draft", spawnFolder: false };
      servers.unshift(copy);
      scheduleQuietCloudSync(copy.id);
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
          if (window.OwnerAPI.getOwnerKey()) await window.OwnerAPI.coreApi(`/api/studio/servers/${encodeURIComponent(sid)}`, "DELETE");
          window.SlideRouter.back();
        }
      });
    },

    downloadLogsJson(sid = "") {
      const rows = sid ? logs.filter(l => l.serverId === sid) : logs;
      triggerDownload(`${sid || "all_servers"}_error_logs.json`, { schema: "raj_server_logs_v2", serverId: sid || "all", exportedAt: nowIst(), total: rows.length, logs: rows });
      window.OwnerUI.toast(`📥 Downloaded ${rows.length} Error Logs!`, "success");
    },

    clearLogs(sid = "") {
      logs = sid ? logs.filter(l => l.serverId !== sid) : [];
      persistLocal();
      window.SlideRouter.refresh();
    }
  };

  // ==================== SLIDES ====================
  window.SlideRouter.register("server_studio_list", {
    title: "🖥️ Server Studio v5",
    subtitle: "Original Coaching App View • Hyper-Advanced A-to-Z JSON Blueprint",
    headerRight() {
      const dirty = syncMeta.dirtyIds.length;
      return `
        <button onclick="StudioV3.syncAllToCloud()" class="btn-3d ${dirty ? "b-amber" : "b-cyan"} py-1.5 px-2.5 text-xs" title="Sync MongoDB">☁️${dirty ? ` (${dirty})` : ""}</button>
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
            <div class="font-black text-sky-300">🧠 A-to-Z Self-Describing JSON Blueprint v5</div>
            <div class="flex flex-wrap gap-1.5">
              <button onclick="StudioV3.downloadServerFormat('')" class="btn-3d b-cyan py-1.5 px-2.5 text-[11px]">📥 A-to-Z Blueprint JSON</button>
              <button onclick="StudioV3.triggerJsonUpload('')" class="btn-3d b-purple py-1.5 px-2.5 text-[11px]">📤 Upload JSON</button>
              <button onclick="StudioV3.pullFromCloud()" class="btn-3d b-slate py-1.5 px-2.5 text-[11px]">⬇️ Pull</button>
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
                <div class="ico-4d g-${esc(ident.color || "cyan")}">${esc(ident.icon || "🏫")}</div>
                <div class="font-black text-sm text-white leading-tight truncate w-full">${esc(ident.name || s.id)}</div>
                <div class="text-[10px] text-slate-400 font-bold truncate w-full">${errCnt ? `🚨 ${errCnt} Errors` : esc((s.server && s.server.baseUrl) || "Tap to Open")}</div>
              </div>`;
          }).join("") : `
            <div class="card-3d col-span-full text-center py-10 space-y-3 border-sky-500/30">
              <div class="text-4xl">🖥️</div>
              <div class="font-black text-sm text-white">Koi Server Added Nahi Hai</div>
              <div class="flex justify-center gap-2">
                <button onclick="StudioV3.createNewServer()" class="btn-3d b-green text-xs">➕ Create New Server</button>
                <button onclick="StudioV3.triggerJsonUpload('')" class="btn-3d b-purple text-xs">📤 Upload Blueprint JSON</button>
              </div>
            </div>`}
        </div>`;
    },
    onMount() { pullFromCloudOnce(); }
  });

  window.SlideRouter.register("server_studio_hub", {
    title(p) {
      const s = findServer(p.serverId || activeServerId);
      return s ? `${(s.identity && s.identity.icon) || "🏫"} ${(s.identity && s.identity.name) || s.id}` : "Server Hub";
    },
    subtitle: "10 Clean 3D Sub-Folders + Original Coaching App View",
    headerRight(p) {
      const sid = p.serverId || activeServerId;
      const isDirty = syncMeta.dirtyIds.includes(sid);
      return `
        <button onclick="StudioV3.downloadServerFormat('${esc(sid)}')" class="btn-3d b-cyan py-1.5 px-2.5 text-xs" title="Download Blueprint JSON">📥</button>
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
      const filledVars = Object.entries(s.variables || {}).filter(([, v]) => String(v || "").trim() !== "");
      const learnedCnt = Object.keys(s.responseContract?.learnedSchemas || {}).length;

      const SUB_FOLDERS = [
        { slide: "studio_f_base", icon: "🌐", color: "blue", name: "1. Base URL", sub: scfg.baseUrl ? scfg.baseUrl.replace(/^https?:\/\//, "") : "URL, Proxy & Vars", badge: `${filledVars.length} Vars` },
        { slide: "studio_f_headers", icon: "🧾", color: "indigo", name: "2. Headers", sub: "Auth, UA & Referer", badge: `${(s.headers || []).length} Hdrs` },
        { slide: "studio_f_endpoints", icon: "🔗", color: "purple", name: "3. Endpoints", sub: "1-by-1 Links + Guide", badge: `${(s.endpoints || []).length} APIs` },
        { slide: "studio_f_cookies", icon: "🍪", color: "amber", name: "4. Cookies", sub: "Session Jar & Split", badge: `${(s.cookies || []).length} Cks` },
        { slide: "studio_f_capture", icon: "🎣", color: "teal", name: "5. Get Hdr/Ck", sub: "Auto Capture & 401", badge: "Auto" },
        { slide: "studio_f_response", icon: "🗺️", color: "cyan", name: "6. Response", sub: "Map & Learned Schema", badge: `${learnedCnt} Learn` },
        { slide: "studio_f_test", icon: "🧪", color: "green", name: "7. Live Testing", sub: "App View + Raw Debug", badge: "Test", badgeCls: "ok" },
        { slide: "studio_f_publish", icon: "🚀", color: "blue", name: "8. Publish", sub: "Sync to All Coachings", badge: pub.published ? "LIVE" : "Draft", badgeCls: pub.published ? "ok" : "" },
        { slide: "studio_f_errors", icon: "🚨", color: "rose", name: "9. Error Logs", sub: "Debug & Export JSON", badge: errCnt ? `${errCnt} Err` : "Clean", badgeCls: errCnt ? "warn" : "ok" },
        { slide: "studio_f_additional", icon: "🧩", color: "purple", name: "10. Additional", sub: "Workflow, Dict & UPI", badge: "A-to-Z" }
      ];

      return `
        <input id="ssV3JsonUpload" type="file" accept="application/json,.json" class="hidden" onchange="StudioV3.handleJsonUpload(event)">
        <div class="card-3d space-y-2.5 border-sky-500/40 text-xs">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="min-w-0">
              <div class="font-mono font-black text-sky-300 truncate">${esc(scfg.baseUrl || "Base URL set karein")}${esc(scfg.apiPrefix || "")}</div>
              <div class="text-[11px] text-slate-400 font-bold mt-0.5">Learned APIs: <b class="text-cyan-300">${learnedCnt}</b> • Auto Vars: <b class="text-emerald-400">${filledVars.length}</b></div>
            </div>
            <div class="flex flex-wrap gap-1.5 shrink-0">
              <button onclick="StudioV3.openFullCoachingApp('${esc(sid)}')" class="btn-3d b-purple py-2 px-3.5 text-xs">📱 Open Original App</button>
              <button onclick="SlideRouter.open('studio_f_test', { serverId: '${esc(sid)}' })" class="btn-3d b-blue py-2 px-3 text-xs">🧪 1-by-1 Test</button>
              <button onclick="StudioV3.checkAllLinks('${esc(sid)}')" class="btn-3d b-green py-2 px-3 text-xs">⚡ Chain All</button>
            </div>
          </div>
          ${filledVars.length ? `
            <div class="flex flex-wrap gap-1.5 pt-1 border-t border-slate-800/80">
              ${filledVars.slice(0, 6).map(([k, v]) => `<span class="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-mono text-emerald-300">${esc(k)}=${esc(String(v).slice(0, 22))}</span>`).join("")}
            </div>` : ""}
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

  window.SlideRouter.register("studio_f_app_preview", {
    title(p) {
      const s = findServer(p.serverId || activeServerId);
      return s ? `📱 ${(s.identity && s.identity.name) || s.id}` : "Coaching App";
    },
    subtitle: "Original Coaching App Experience • Courses → Details → Folders → Player",
    headerRight(p) {
      const sid = p.serverId || activeServerId;
      return `
        <button onclick="StudioV3.runLiveTest('${esc(sid)}')" class="btn-3d b-green py-1.5 px-2.5 text-xs">🔄</button>
        <button onclick="SlideRouter.open('studio_f_test', { serverId: '${esc(sid)}' })" class="btn-3d b-slate py-1.5 px-2.5 text-xs">🔧 Dev</button>
      `;
    },
    render(p) {
      const s = findServer(p.serverId || activeServerId);
      if (!s) return `<div class="card-3d text-center py-10 text-rose-400 font-bold">Server nahi mila.</div>`;
      return renderCoachingAppUI(s, lastTestBundle, true);
    },
    onMount(p) {
      const sid = p.serverId || activeServerId;
      const s = findServer(sid);
      if (s && !lastTestBundle) {
        const homeEp = getHomeCoursesEndpoint(s);
        if (homeEp) {
          selectedEpId = homeEp.id;
          window.StudioV3.runLiveTest(sid);
        }
      }
    }
  });

  window.SlideRouter.register("studio_f_base", {
    title: "🌐 1. Base URL, Proxy & Vars",
    subtitle: "Live Auto-Set • Relative Image Asset Base URL included",
    render(p) {
      const s = findServer(p.serverId || activeServerId);
      if (!s) return "";
      const sid = s.id;
      const ident = s.identity || {};
      const scfg = s.server || {};
      const vars = Object.entries(s.variables || {});
      const sampleUrl = buildFinalUrl(s, (s.endpoints || [])[0] || { path: "/health" });
      return `
        <div class="card-3d space-y-3 border-sky-500/40 text-xs">
          <div class="row-3d border-emerald-500/30">
            <div class="text-[10px] font-black text-emerald-300 uppercase">Live Assembled URL Preview</div>
            <div id="bLivePreviewUrl" class="font-mono text-sky-300 font-bold break-all mt-0.5">${esc(sampleUrl)}</div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div><label class="font-bold text-white">Coaching / App Name *</label><input id="bName" type="text" value="${esc(ident.name || "")}" oninput="StudioV3.autoUpdateBase('${esc(sid)}')" class="inp-3d mt-1"></div>
            <div><label class="font-bold text-sky-300">Slug (All Coachings ID)</label><input id="bSlug" type="text" value="${esc(ident.slug || "")}" oninput="StudioV3.autoUpdateBase('${esc(sid)}')" class="inp-3d mt-1 font-mono"></div>
            <div class="sm:col-span-2"><label class="font-bold text-slate-300">Tagline</label><input id="bTagline" type="text" value="${esc(ident.tagline || "")}" oninput="StudioV3.autoUpdateBase('${esc(sid)}')" class="inp-3d mt-1"></div>
            <div class="sm:col-span-2"><label class="font-bold text-emerald-300">API Base URL (HTTPS) *</label><input id="bBaseUrl" type="text" value="${esc(scfg.baseUrl || "")}" oninput="StudioV3.autoUpdateBase('${esc(sid)}')" class="inp-3d mt-1 font-mono"></div>
            <div><label class="font-bold text-slate-300">API Prefix (Optional)</label><input id="bPrefix" type="text" value="${esc(scfg.apiPrefix || "")}" oninput="StudioV3.autoUpdateBase('${esc(sid)}')" class="inp-3d mt-1 font-mono"></div>
            <div><label class="font-bold text-amber-300">CF Edge Proxy URL (0% Render)</label><input id="bProxy" type="text" value="${esc(scfg.proxyWorkerUrl || "")}" oninput="StudioV3.autoUpdateBase('${esc(sid)}')" class="inp-3d mt-1 font-mono"></div>
            <div><label class="font-bold text-slate-300">Portal Website URL</label><input id="bPortal" type="text" value="${esc(ident.portalUrl || "")}" oninput="StudioV3.autoUpdateBase('${esc(sid)}')" class="inp-3d mt-1 font-mono"></div>
            <div><label class="font-bold text-cyan-300">Image / Thumbnail Base URL</label><input id="bAssetBase" type="text" value="${esc(ident.assetBaseUrl || ident.portalUrl || "")}" placeholder="For relative thumbs e.g. https://site.com" oninput="StudioV3.autoUpdateBase('${esc(sid)}')" class="inp-3d mt-1 font-mono"></div>
            <div><label class="font-bold text-slate-300">Category</label><input id="bCat" type="text" value="${esc(ident.category || "")}" oninput="StudioV3.autoUpdateBase('${esc(sid)}')" class="inp-3d mt-1"></div>
            <div class="grid grid-cols-2 gap-2">
              <div><label class="font-bold text-slate-300">Emoji</label><input id="bIcon" type="text" value="${esc(ident.icon || "🏫")}" oninput="StudioV3.autoUpdateBase('${esc(sid)}')" class="inp-3d mt-1"></div>
              <div><label class="font-bold text-slate-300">Color</label><select id="bColor" onchange="StudioV3.autoUpdateBase('${esc(sid)}')" class="inp-3d mt-1">${["blue", "cyan", "indigo", "green", "amber", "purple", "rose", "teal"].map(c => `<option value="${c}" ${(ident.color || "blue") === c ? "selected" : ""}>${c.toUpperCase()}</option>`).join("")}</select></div>
            </div>
            <div class="grid grid-cols-2 gap-2 sm:col-span-2">
              <div><label class="font-bold text-slate-300">Timeout (ms)</label><input id="bTimeout" type="number" value="${scfg.timeoutMs || 12000}" oninput="StudioV3.autoUpdateBase('${esc(sid)}')" class="inp-3d mt-1"></div>
              <div><label class="font-bold text-purple-300">Decode</label><select id="bDecode" onchange="StudioV3.autoUpdateBase('${esc(sid)}')" class="inp-3d mt-1"><option value="none" ${scfg.decryptMode === "none" ? "selected" : ""}>Plain JSON</option><option value="base64_json" ${scfg.decryptMode === "base64_json" ? "selected" : ""}>Base64→JSON</option></select></div>
            </div>
          </div>
          <label class="flex items-center gap-2 font-bold text-amber-300 cursor-pointer"><input id="bUseProxy" type="checkbox" ${scfg.useProxyByDefault !== false ? "checked" : ""} onchange="StudioV3.autoUpdateBase('${esc(sid)}')" class="w-4 h-4 accent-amber-500"><span>Use Cloudflare Proxy by default (Render load = 0%)</span></label>
        </div>
        <div class="card-3d space-y-2.5 border-indigo-500/40 text-xs">
          <div class="font-black text-sm text-indigo-300">🧩 Dynamic & Auto-Fetched Variables ({key} / {{key}})</div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input id="newVarKey" type="text" placeholder="Var Name e.g. course_id" class="inp-3d font-mono">
            <input id="newVarVal" type="text" placeholder="Value" class="inp-3d font-mono">
            <button onclick="StudioV3.addVariable('${esc(sid)}')" class="btn-3d b-blue py-2">➕ Add Variable</button>
          </div>
          <div class="space-y-2">
            ${vars.map(([k, v]) => `
              <div class="row-3d flex items-center gap-2">
                <span class="font-mono font-black text-sky-300 shrink-0">{${esc(k)}}</span>
                <input type="text" value="${esc(v)}" oninput="StudioV3.updateVariableInline('${esc(sid)}','${esc(k)}',this.value)" class="inp-3d flex-1 font-mono py-1.5 text-xs">
                <button onclick="StudioV3.deleteVariable('${esc(sid)}','${esc(k)}')" class="btn-3d b-rose py-1.5 px-2.5 text-[10px]">🗑</button>
              </div>`).join("")}
          </div>
        </div>`;
    }
  });

  window.SlideRouter.register("studio_f_headers", {
    title: "🧾 2. Request Headers",
    subtitle: "Add, Inline Edit, Toggle ON/OFF ya Delete",
    render(p) {
      const s = findServer(p.serverId || activeServerId);
      if (!s) return "";
      const sid = s.id;
      const hdrs = s.headers || [];
      return `
        <div class="card-3d space-y-2.5 border-indigo-500/40 text-xs">
          <div class="flex flex-wrap gap-1.5">
            <button onclick="StudioV3.addHeader('${esc(sid)}','Authorization','Bearer {{user_token}}')" class="chip-3d">+ Auth Bearer</button>
            <button onclick="StudioV3.addHeader('${esc(sid)}','Client-Service','Appx')" class="chip-3d">+ Appx Client</button>
            <button onclick="StudioV3.addHeader('${esc(sid)}','Auth-Key','appxapi')" class="chip-3d">+ Auth-Key</button>
            <button onclick="StudioV3.addHeader('${esc(sid)}','Referer','${esc(s.identity.portalUrl || "https://example.com/")}')" class="chip-3d">+ Referer</button>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input id="hNewKey" type="text" placeholder="Header Key *" class="inp-3d font-mono">
            <input id="hNewVal" type="text" placeholder="Header Value" class="inp-3d font-mono">
            <button onclick="StudioV3.addHeader('${esc(sid)}')" class="btn-3d b-green py-2">➕ Add Header</button>
          </div>
        </div>
        <div class="space-y-2">
          ${hdrs.map((h, i) => editHdrIdx === i ? `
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
              <div class="min-w-0 flex-1 font-mono"><b class="text-sky-300">${esc(h.key)}:</b> <span class="text-slate-200 break-all">${esc(h.value)}</span></div>
              <div class="flex items-center gap-1.5 shrink-0">
                <div onclick="StudioV3.toggleHeader('${esc(sid)}',${i})" class="sw-3d ${h.enabled !== false ? "on" : ""}"></div>
                <button onclick="StudioV3.startEditHeader(${i})" class="btn-3d b-blue py-1 px-2 text-[10px]">✏️</button>
                <button onclick="StudioV3.deleteHeader('${esc(sid)}',${i})" class="btn-3d b-rose py-1 px-2 text-[10px]">🗑</button>
              </div>
            </div>`).join("")}
        </div>`;
    }
  });

  window.SlideRouter.register("studio_f_endpoints", {
    title: "🔗 3. Endpoints & API Guide",
    subtitle: "Har API ka Role, Explanation & 1-Tap Check Link",
    headerRight(p) { return `<button onclick="StudioV3.checkAllLinks('${esc(p.serverId || activeServerId)}')" class="btn-3d b-green py-1.5 px-3 text-xs">⚡ Chain All</button>`; },
    render(p) {
      const s = findServer(p.serverId || activeServerId);
      if (!s) return "";
      const sid = s.id;
      const eps = s.endpoints || [];
      return `
        <div class="card-3d space-y-2.5 border-purple-500/40 text-xs">
          <div class="font-black text-sm text-purple-300">➕ Add New API Endpoint</div>
          <div class="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input id="epNewName" type="text" placeholder="API Name *" class="inp-3d">
            <select id="epNewMethod" class="inp-3d"><option>GET</option><option>POST</option><option>PUT</option><option>PATCH</option><option>DELETE</option></select>
            <input id="epNewPath" type="text" placeholder="/api.php?action=folder&courseId={course_id}" class="inp-3d font-mono sm:col-span-2">
            <select id="epNewRole" onchange="StudioV3.fillDefaultRoleExp()" class="inp-3d">
              ${Object.keys(ROLE_EXPLANATIONS).map(r => `<option value="${r}">${r}</option>`).join("")}
            </select>
            <input id="epNewExp" type="text" value="${esc(ROLE_EXPLANATIONS.auth_login)}" placeholder="Explanation" class="inp-3d sm:col-span-3">
          </div>
          <input id="epNewExtract" type="text" placeholder='Optional Auto-Extract JSON e.g. {"course_id":"$.data.0.id"}' class="inp-3d font-mono text-[11px]">
          <textarea id="epNewBody" rows="2" placeholder="Optional POST Body JSON" class="inp-3d font-mono text-[11px]"></textarea>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select id="epNewNext" class="inp-3d"><option value="">Chain Next API (Optional)</option>${eps.map(e => `<option value="${esc(e.id)}">→ ${esc(e.name)}</option>`).join("")}</select>
            <input id="epNewPKey" type="text" placeholder="Pass Var" class="inp-3d font-mono">
            <input id="epNewPSrc" type="text" value="id" placeholder="Item Field" class="inp-3d font-mono">
          </div>
          <button onclick="StudioV3.addOrUpdateEndpoint('${esc(sid)}')" class="btn-3d b-green w-full py-2.5">➕ Add Endpoint</button>
        </div>

        <div class="space-y-2.5">
          ${eps.map((ep, idx) => {
            const fullUrl = buildFinalUrl(s, ep);
            const bRes = batchResults[ep.id];
            const phs = getRequiredPlaceholders(s, ep);
            if (editEpId === ep.id) {
              return `
                <div class="card-3d space-y-2.5 border-sky-400 text-xs">
                  <div class="font-black text-sky-300">✏️ Editing #${idx + 1}: ${esc(ep.name)}</div>
                  <div class="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <input id="epEd_Name" type="text" value="${esc(ep.name)}" class="inp-3d">
                    <select id="epEd_Method" class="inp-3d">${["GET", "POST", "PUT", "PATCH", "DELETE"].map(m => `<option ${ep.method === m ? "selected" : ""}>${m}</option>`).join("")}</select>
                    <input id="epEd_Path" type="text" value="${esc(ep.path)}" class="inp-3d font-mono sm:col-span-2">
                    <select id="epEd_Role" class="inp-3d">${Object.keys(ROLE_EXPLANATIONS).map(r => `<option value="${r}" ${ep.role === r ? "selected" : ""}>${r}</option>`).join("")}</select>
                    <input id="epEd_Exp" type="text" value="${esc(ep.explanation || ROLE_EXPLANATIONS[ep.role] || "")}" class="inp-3d sm:col-span-3">
                  </div>
                  <input id="epEd_Extract" type="text" value="${esc(ep.extractVars && Object.keys(ep.extractVars).length ? JSON.stringify(ep.extractVars) : "")}" placeholder="Auto-Extract JSON" class="inp-3d font-mono text-[11px]">
                  <textarea id="epEd_Body" rows="2" class="inp-3d font-mono text-[11px]">${esc(ep.body ? (typeof ep.body === "string" ? ep.body : JSON.stringify(ep.body, null, 2)) : "")}</textarea>
                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <select id="epEd_Next" class="inp-3d"><option value="">No Chain</option>${eps.filter(x => x.id !== ep.id).map(e => `<option value="${esc(e.id)}" ${ep.onClickOpenEndpoint === e.id ? "selected" : ""}>→ ${esc(e.name)}</option>`).join("")}</select>
                    <input id="epEd_PKey" type="text" value="${esc(Object.keys(ep.passParam || {})[0] || "")}" placeholder="Pass Var" class="inp-3d font-mono">
                    <input id="epEd_PSrc" type="text" value="${esc(Object.values(ep.passParam || {})[0] || "id")}" placeholder="Field" class="inp-3d font-mono">
                  </div>
                  <div class="flex gap-2">
                    <button onclick="StudioV3.addOrUpdateEndpoint('${esc(sid)}','${esc(ep.id)}')" class="btn-3d b-green flex-1 py-2">💾 Save</button>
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
                    <span class="ml-1 px-2 py-0.5 rounded bg-slate-800 text-cyan-300 font-mono text-[9.5px]">${esc(inferEndpointRole(ep))}</span>
                    ${bRes ? `<span class="ml-1 px-2 py-0.5 rounded-full text-[9.5px] font-black ${bRes.ok ? "bg-emerald-500/20 text-emerald-300" : "bg-rose-500/20 text-rose-300"}">${bRes.ok ? `🟢 ${bRes.status_code}` : `🔴 ${bRes.status_code || "ERR"}`}</span>` : ""}
                  </div>
                  <div class="flex gap-1.5 shrink-0">
                    <button onclick="StudioV3.checkSingleLinkNow('${esc(sid)}','${esc(ep.id)}')" class="btn-3d b-green py-1 px-2.5 text-[10.5px]">⚡ Check Link</button>
                    <button onclick="StudioV3.startEditEndpoint('${esc(ep.id)}')" class="btn-3d b-blue py-1 px-2 text-[10.5px]">✏️</button>
                    <button onclick="StudioV3.deleteEndpoint('${esc(sid)}','${esc(ep.id)}')" class="btn-3d b-rose py-1 px-2 text-[10.5px]">🗑</button>
                  </div>
                </div>
                <div class="font-mono text-[11px] text-sky-400 break-all bg-[#071022] px-2.5 py-1.5 rounded-xl border border-slate-800">${esc(fullUrl)}</div>
                ${phs.length ? `<div class="flex flex-wrap gap-1.5">${phs.map(k => { const val = lookupVarValue(getAllVars(s), k); return `<span class="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${val ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-300"}">${val ? `✅ ${esc(k)}=${esc(val.slice(0, 18))}` : `⏳ ${esc(k)}`}</span>`; }).join("")}</div>` : ""}
                <div class="text-[11px] text-slate-300"><b class="text-amber-300">ℹ️ Guide:</b> ${esc(ep.explanation || ROLE_EXPLANATIONS[ep.role] || ROLE_EXPLANATIONS.custom)}</div>
              </div>`;
          }).join("")}
        </div>`;
    }
  });

  window.SlideRouter.register("studio_f_cookies", {
    title: "🍪 4. Cookies Jar",
    subtitle: "Manual Add, Raw Paste Auto-Split, Inline Edit & Toggle",
    render(p) {
      const s = findServer(p.serverId || activeServerId);
      if (!s) return "";
      const sid = s.id;
      const cks = s.cookies || [];
      return `
        <div class="card-3d space-y-2.5 border-amber-500/40 text-xs">
          <div class="flex gap-2">
            <input id="cRawPaste" type="text" placeholder="Paste: PHPSESSID=abc123; token=xyz..." class="inp-3d flex-1 font-mono">
            <button onclick="StudioV3.importRawCookieString('${esc(sid)}')" class="btn-3d b-amber px-4">⚡ Split</button>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-800">
            <input id="cNewName" type="text" placeholder="Cookie Name *" class="inp-3d font-mono">
            <input id="cNewVal" type="text" placeholder="Cookie Value" class="inp-3d font-mono">
            <input id="cNewDom" type="text" placeholder="Domain" class="inp-3d font-mono">
          </div>
          <button onclick="StudioV3.addCookie('${esc(sid)}')" class="btn-3d b-green w-full py-2">🍪 Add Cookie</button>
        </div>
        <div class="space-y-2">
          ${cks.map((c, i) => editCkIdx === i ? `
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
            </div>`).join("")}
        </div>`;
    }
  });

  window.SlideRouter.register("studio_f_capture", {
    title: "🎣 5. Get Header & Cookies",
    subtitle: "Login / Probe run karke automatically Token, IDs & Set-Cookie capture karein",
    render(p) {
      const s = findServer(p.serverId || activeServerId);
      if (!s) return "";
      const sid = s.id;
      const eps = s.endpoints || [];
      const cap = s.captureAuth || {};
      const b = lastTestBundle;
      return `
        <div class="card-3d space-y-3 border-teal-500/40 text-xs">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div><label class="font-bold text-sky-300">Login / Probe Endpoint</label><select id="capEpSel" onchange="StudioV3.saveCaptureConfig('${esc(sid)}')" class="inp-3d mt-1"><option value="">-- Select --</option>${eps.map(e => `<option value="${esc(e.id)}" ${cap.loginEndpointId === e.id ? "selected" : ""}>[${esc(e.method)}] ${esc(e.name)}</option>`).join("")}</select></div>
            <div><label class="font-bold text-amber-300">Extract Token JSON Path</label><input id="capTokPath" type="text" value="${esc(cap.extractTokenPath || "$.data.token")}" oninput="StudioV3.saveCaptureConfig('${esc(sid)}')" class="inp-3d mt-1 font-mono"></div>
            <div><label class="font-bold text-emerald-300">Save Token to Var</label><input id="capSaveVar" type="text" value="${esc(cap.saveToVar || "user_token")}" oninput="StudioV3.saveCaptureConfig('${esc(sid)}')" class="inp-3d mt-1 font-mono"></div>
            <div class="flex flex-col justify-center gap-2 pt-1">
              <label class="flex items-center gap-2 font-bold text-white cursor-pointer"><input id="capAutoCk" type="checkbox" ${cap.autoCaptureCookies !== false ? "checked" : ""} onchange="StudioV3.saveCaptureConfig('${esc(sid)}')" class="accent-emerald-500"><span>Auto-Save Set-Cookie</span></label>
              <label class="flex items-center gap-2 font-bold text-amber-300 cursor-pointer"><input id="capAuto401" type="checkbox" ${cap.autoRetryOn401 !== false ? "checked" : ""} onchange="StudioV3.saveCaptureConfig('${esc(sid)}')" class="accent-amber-500"><span>Auto-Refresh on 401</span></label>
            </div>
          </div>
          <button onclick="StudioV3.runCaptureNow('${esc(sid)}')" class="btn-3d b-green w-full py-3 text-sm">🎣 Run Probe & Capture Now</button>
        </div>
        ${b ? `
          <div class="card-3d space-y-2 border-sky-500/40 text-xs">
            <div class="font-black text-sky-300">Captured Cookies (${(b.captured_cookies || []).length}) & Headers (${Object.keys(b.response_headers || {}).length})</div>
            ${(b.captured_cookies || []).map(c => `<div class="row-3d flex items-center justify-between gap-2"><div class="font-mono truncate"><b class="text-amber-300">${esc(c.name)}</b> = ${esc(c.value)}</div><button onclick="StudioV3.quickSaveCapturedCookie('${esc(sid)}','${esc(c.name)}','${esc(c.value)}','${esc(c.domain || "")}')" class="btn-3d b-amber py-1 px-2.5 text-[10px]">➕ Cookie</button></div>`).join("")}
            ${Object.entries(b.response_headers || {}).slice(0, 10).map(([k, v]) => `<div class="row-3d flex items-center justify-between gap-2"><div class="font-mono truncate"><b class="text-sky-300">${esc(k)}:</b> ${esc(v)}</div><button onclick="StudioV3.quickSaveHeaderToVar('${esc(sid)}','${esc(k)}','${esc(v)}')" class="btn-3d b-blue py-1 px-2.5 text-[10px]">➕ Var</button></div>`).join("")}
          </div>` : ""}`;
    }
  });

  window.SlideRouter.register("studio_f_response", {
    title: "🗺️ 6. Response Map & Learned Schema",
    subtitle: "Har API se server kya keys bhejta hai — sab auto-record hota hai",
    render(p) {
      const s = findServer(p.serverId || activeServerId);
      if (!s) return "";
      const sid = s.id;
      const eps = s.endpoints || [];
      const curEp = eps.find(e => e.id === selectedEpId) || eps[0] || null;
      const rm = (curEp && curEp.responseMap) || { type: "list", rootPath: "$.data", fields: { id: "id", title: "title", thumbnail: "thumbnail", price: "price" } };
      const learned = (curEp && s.responseContract?.learnedSchemas?.[curEp.id]) || null;

      return `
        <div class="card-3d space-y-3 border-cyan-500/40 text-xs">
          <select onchange="StudioV3.selectEndpoint(this.value)" class="inp-3d">
            ${eps.map(e => `<option value="${esc(e.id)}" ${curEp && curEp.id === e.id ? "selected" : ""}>[${esc(e.method)}] ${esc(e.name)}</option>`).join("")}
          </select>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select id="rmType" class="inp-3d"><option value="list" ${rm.type === "list" ? "selected" : ""}>List</option><option value="single" ${rm.type === "single" ? "selected" : ""}>Single</option><option value="auto" ${rm.type === "auto" ? "selected" : ""}>Auto</option></select>
            <input id="rmRoot" type="text" value="${esc(rm.rootPath || "$.data")}" class="inp-3d sm:col-span-2 font-mono">
          </div>
          <textarea id="rmFields" rows="5" class="inp-3d font-mono text-[11px]">${esc(JSON.stringify(rm.fields || {}, null, 2))}</textarea>
          ${curEp ? `<button onclick="StudioV3.saveMapper('${esc(sid)}','${esc(curEp.id)}')" class="btn-3d b-green w-full py-2.5">💾 Save Mapper</button>` : ""}
        </div>

        ${learned ? `
          <div class="card-3d space-y-2 border-emerald-500/40 text-xs">
            <div class="font-black text-emerald-300">🧠 Auto-Learned Server Response Blueprint (${Object.keys(learned.itemFields || {}).length} Fields Detected)</div>
            <div class="text-[11px] text-slate-300">List Path: <code class="text-sky-300">${esc(learned.detectedListPath)}</code> • Items: <b>${learned.itemsCount}</b> • Learned: ${esc(learned.learnedAt)}</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-64 overflow-y-auto">
              ${Object.entries(learned.itemFields || {}).map(([k, info]) => `
                <div class="row-3d py-1.5 font-mono text-[10.5px]">
                  <b class="text-sky-300">${esc(k)}</b> <span class="text-amber-300">(${esc(info.type)})</span>
                  <div class="text-slate-400 truncate">${esc(info.sample)}</div>
                </div>`).join("")}
            </div>
          </div>` : ""}`;
    }
  });

  window.SlideRouter.register("studio_f_test", {
    title: "🧪 7. Live Testing + App View",
    subtitle: "Original Coaching App View + Dev Raw Inspector + 🧠 Auto-Learn",
    render(p) {
      const s = findServer(p.serverId || activeServerId);
      if (!s) return "";
      const sid = s.id;
      const eps = s.endpoints || [];
      const curIdx = Math.max(0, eps.findIndex(e => e.id === selectedEpId));
      const curEp = eps[curIdx] || getHomeCoursesEndpoint(s);
      if (curEp && !selectedEpId) selectedEpId = curEp.id;

      const previewUrl = curEp ? buildFinalUrl(s, curEp) : "";
      const allVars = getAllVars(s);
      const reqPhs = curEp ? getRequiredPlaceholders(s, curEp) : [];
      const missingPhs = reqPhs.filter(k => !lookupVarValue(allVars, k));
      const b = lastTestBundle;
      const harvestedPairs = (b && b.harvested) ? Object.entries(b.harvested) : [];

      return `
        <div class="card-3d space-y-3 border-emerald-500/40 text-xs">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex gap-1.5 overflow-x-auto">
              <button onclick="StudioV3.setExecMode('cf_edge')" class="chip-3d ${execMode === "cf_edge" ? "active" : ""}">☁️ CF Edge (0% Render)</button>
              <button onclick="StudioV3.setExecMode('direct')" class="chip-3d ${execMode === "direct" ? "active" : ""}">⚡ Direct</button>
              <button onclick="StudioV3.setExecMode('render')" class="chip-3d ${execMode === "render" ? "active" : ""}">🐍 Render</button>
            </div>
            <label class="flex items-center gap-1.5 font-bold text-emerald-300 cursor-pointer"><input type="checkbox" ${autoHarvestEnabled ? "checked" : ""} onchange="StudioV3.toggleAutoHarvest()" class="accent-emerald-500"><span>⚡ Auto-Fetch IDs</span></label>
          </div>

          <div class="flex items-center gap-1.5">
            <button onclick="StudioV3.stepEndpoint('${esc(sid)}', -1)" class="btn-3d b-slate px-2.5 py-2.5 shrink-0">◀</button>
            <select onchange="StudioV3.selectEndpoint(this.value)" class="inp-3d flex-1 font-bold">
              ${eps.map((e, i) => `<option value="${esc(e.id)}" ${curEp && curEp.id === e.id ? "selected" : ""}>#${i + 1} [${esc(e.method)}] ${esc(e.name)}</option>`).join("")}
            </select>
            <button onclick="StudioV3.stepEndpoint('${esc(sid)}', 1)" class="btn-3d b-slate px-2.5 py-2.5 shrink-0">▶</button>
          </div>

          ${curEp ? `
            <div class="guide-box space-y-1">
              <div class="font-mono text-[11px] text-sky-300 break-all"><b>URL:</b> <span id="tLiveUrlPreview">${esc(previewUrl)}</span></div>
              <div class="text-[11px] text-slate-200"><b class="text-amber-300">ℹ️ Guide:</b> ${esc(curEp.explanation || ROLE_EXPLANATIONS[curEp.role] || ROLE_EXPLANATIONS.custom)}</div>
            </div>` : ""}

          ${reqPhs.length ? `
            <div class="row-3d space-y-2 border-indigo-500/40">
              <div class="flex items-center justify-between">
                <span class="font-black text-indigo-300">📝 Auto-Filled Form Params</span>
                <span class="text-[10px] font-bold ${missingPhs.length ? "text-amber-300" : "text-emerald-400"}">${missingPhs.length ? `⚠️ ${missingPhs.length} Empty` : "✅ All Ready"}</span>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                ${reqPhs.map(k => {
                  const val = lookupVarValue(allVars, k);
                  return `
                    <div>
                      <label class="font-mono font-bold text-[10.5px] ${val ? "text-emerald-300" : "text-amber-300"}">{${esc(k)}}</label>
                      <input type="text" value="${esc(val)}" placeholder="Auto-fetched ya manual daalein..." oninput="StudioV3.updateVariableInline('${esc(sid)}','${esc(k)}',this.value)" class="inp-3d mt-0.5 font-mono py-1.5 text-xs">
                    </div>`;
                }).join("")}
              </div>
            </div>` : ""}

          <div class="flex flex-wrap items-center gap-2">
            <button onclick="StudioV3.runLiveTest('${esc(sid)}')" class="btn-3d b-green flex-1 py-3 text-sm font-black">▶ Check This API Now</button>
            <label class="flex items-center gap-1.5 font-bold text-sky-300 cursor-pointer px-1"><input id="tSaveCap" type="checkbox" checked class="accent-sky-500"><span>Save Cookies</span></label>
          </div>
        </div>

        ${b ? `
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex gap-1.5">
              <button onclick="StudioV3.setTestViewMode('app')" class="btn-3d ${testViewMode === "app" ? "b-purple" : "b-slate"} py-2 px-3.5 text-xs">📱 Coaching App View</button>
              <button onclick="StudioV3.setTestViewMode('dev')" class="btn-3d ${testViewMode === "dev" ? "b-blue" : "b-slate"} py-2 px-3.5 text-xs">🔧 Dev / Raw</button>
              ${b.parsedJson ? `<button onclick="StudioV3.learnCurrentResponse('${esc(sid)}')" class="btn-3d b-cyan py-2 px-3 text-xs" title="Save Response Structure to Blueprint">🧠 Learn Keys</button>` : ""}
            </div>
            <span class="px-2.5 py-1 rounded-full text-[10.5px] font-black ${b.ok ? "bg-emerald-500/20 text-emerald-300" : "bg-rose-500/20 text-rose-300"}">
              ${b.ok ? "🟢" : "🔴"} HTTP ${esc(b.status_code)} • ${esc(b.latency_ms)}ms
            </span>
          </div>

          ${testViewMode === "app"
            ? renderCoachingAppUI(s, b, false)
            : `
              <div class="card-3d space-y-3 ${b.ok ? "border-emerald-500/50" : "border-rose-500/50"} text-xs">
                ${!b.ok ? `<div class="p-3 rounded-2xl bg-rose-950/70 border border-rose-500/50 space-y-1"><div class="font-black text-rose-300">🚨 ${esc(b.error_message)}</div><div class="text-amber-200">💡 ${esc(b.diagnosis || "")}</div></div>` : ""}
                ${harvestedPairs.length ? `<div class="p-3 rounded-2xl bg-emerald-950/50 border border-emerald-500/40 space-y-1.5"><div class="font-black text-emerald-300">⚡ Auto-Fetched IDs (${harvestedPairs.length})</div><div class="flex flex-wrap gap-1.5">${harvestedPairs.map(([k, v]) => `<span class="px-2 py-0.5 rounded-full bg-emerald-500/20 font-mono text-[10.5px] text-emerald-200 font-bold">✅ ${esc(k)}=${esc(String(v).slice(0, 34))}</span>`).join("")}</div></div>` : ""}
                <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  <div><div class="font-bold text-slate-400 mb-1">Sent Headers</div><pre class="p-2.5 rounded-xl bg-[#050a16] text-[10.5px] text-sky-300 overflow-x-auto max-h-36 m-0">${esc(JSON.stringify(b.sent_headers || {}, null, 2))}</pre></div>
                  <div><div class="font-bold text-slate-400 mb-1">Response Headers & Cookies</div><pre class="p-2.5 rounded-xl bg-[#050a16] text-[10.5px] text-emerald-300 overflow-x-auto max-h-36 m-0">${esc(JSON.stringify({ headers: b.response_headers || {}, cookies: b.captured_cookies || [] }, null, 2))}</pre></div>
                </div>
                <div>
                  <div class="flex items-center justify-between mb-1"><span class="font-bold text-slate-400">Raw Response Body</span><button onclick="StudioV3.copyText(document.getElementById('rawRespPre').textContent,'Copied')" class="btn-3d b-slate py-1 px-2.5 text-[10px]">📋 Copy</button></div>
                  <pre id="rawRespPre" class="p-3 rounded-xl bg-[#050a16] border border-slate-800 text-[11px] text-slate-200 overflow-x-auto max-h-72 m-0">${esc(b.raw_body || "(Empty)")}</pre>
                </div>
              </div>`}` : ""}`;
    }
  });

  window.SlideRouter.register("studio_f_publish", {
    title: "🚀 8. Publish & A-to-Z Blueprint Export",
    subtitle: "Publish karte hi All Coachings mein live show hoga",
    render(p) {
      const s = findServer(p.serverId || activeServerId);
      if (!s) return "";
      const sid = s.id;
      const pub = s.publish || {};
      return `
        <div class="card-3d space-y-3 border-emerald-500/40 text-xs">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div><label class="font-bold text-sky-300">Environment</label><select id="pEnv" class="inp-3d mt-1"><option value="production" ${pub.env === "production" ? "selected" : ""}>🚀 Production (LIVE)</option><option value="staging" ${pub.env === "staging" ? "selected" : ""}>🧪 Staging</option></select></div>
            <div class="flex items-end pb-2"><label class="flex items-center gap-2 font-bold text-emerald-300 cursor-pointer"><input id="pSpawn" type="checkbox" ${pub.spawnFolder !== false ? "checked" : ""} class="accent-emerald-500"><span>Spawn Coaching App Folder on Home</span></label></div>
          </div>
          <div class="flex flex-wrap gap-2">
            <button onclick="StudioV3.publishServer('${esc(sid)}', true)" class="btn-3d b-green flex-1 py-3 text-sm">🚀 Publish & Show in All Coachings</button>
            ${pub.published ? `<button onclick="StudioV3.publishServer('${esc(sid)}', false)" class="btn-3d b-amber py-3 px-4">⏸ Unpublish</button>` : ""}
          </div>
          <div class="flex flex-wrap gap-2 pt-2 border-t border-slate-800">
            <button onclick="StudioV3.downloadServerFormat('${esc(sid)}')" class="btn-3d b-cyan flex-1 py-2">📥 Download Blueprint v5</button>
            <button onclick="StudioV3.cloneServer('${esc(sid)}')" class="btn-3d b-purple flex-1 py-2">📋 Clone</button>
            <button onclick="StudioV3.deleteServer('${esc(sid)}')" class="btn-3d b-rose py-2 px-4">🗑 Delete</button>
          </div>
        </div>`;
    }
  });

  window.SlideRouter.register("studio_f_errors", {
    title: "🚨 9. Error Logs & Diagnosis",
    subtitle: "Har Failed API ka Trace, Fix Hint & Exportable JSON",
    headerRight(p) {
      const sid = p.serverId || activeServerId;
      return `<button onclick="StudioV3.downloadLogsJson('${esc(sid)}')" class="btn-3d b-cyan py-1.5 px-2.5 text-xs">📥 JSON</button><button onclick="StudioV3.clearLogs('${esc(sid)}')" class="btn-3d b-rose py-1.5 px-2.5 text-xs">🗑</button>`;
    },
    render(p) {
      const sid = p.serverId || activeServerId;
      const rows = logs.filter(l => l.serverId === sid);
      return `
        <div class="space-y-2.5">
          ${rows.length ? rows.map(l => `
            <div class="card-3d space-y-1.5 border-rose-500/40 text-xs">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <b class="text-rose-400">[${esc(l.method)}] HTTP ${esc(l.status)} • ${esc(l.latencyMs)}ms</b>
                <div class="flex items-center gap-2"><span class="text-[10px] text-slate-400">${esc(l.at)}</span><button onclick="StudioV3.checkSingleLinkNow('${esc(sid)}','${esc(l.endpointId)}')" class="btn-3d b-blue py-1 px-2 text-[10px]">🔁 Retry</button></div>
              </div>
              <div class="font-mono text-[10.5px] text-sky-400 break-all">${esc(l.url)}</div>
              <div class="text-rose-200 font-bold">${esc(l.errorMessage)}</div>
              ${l.diagnosis ? `<div class="text-amber-200 text-[11px]">💡 ${esc(l.diagnosis)}</div>` : ""}
              ${l.responsePreview ? `<pre class="p-2 rounded-xl bg-[#050a16] text-[10px] text-slate-300 overflow-x-auto max-h-28 m-0">${esc(l.responsePreview)}</pre>` : ""}
            </div>`).join("") : `<div class="card-3d text-center py-10 text-xs text-emerald-400 font-bold">✅ Zero Errors!</div>`}
        </div>`;
    }
  });

  window.SlideRouter.register("studio_f_additional", {
    title: "🧩 10. Additional & A-to-Z Blueprint",
    subtitle: "Extra APIs, App Workflow & Data Dictionary, Media, Security & UPI",
    render(p) {
      const s = findServer(p.serverId || activeServerId);
      if (!s) return "";
      const sid = s.id;
      const eps = s.endpoints || [];
      const ad = s.additionalDetails;
      const wf = s.appWorkflow;
      const mp = s.mediaAndPlayer;
      const as = s.appAndSecurity;
      const ps = s.paymentsAndStore;
      const ident = s.identity;
      const scfg = s.server;

      let tabBody = "";
      if (addDetailsTab === "extra") {
        tabBody = `
          <div class="card-3d space-y-2.5 border-purple-500/40 text-xs">
            <div class="font-black text-sm text-purple-300">🔗 Add Additional / Extra Endpoint</div>
            <div class="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input id="exEpName" type="text" placeholder="Extra API Name *" class="inp-3d">
              <select id="exEpMethod" class="inp-3d"><option>GET</option><option>POST</option><option>PUT</option><option>DELETE</option></select>
              <input id="exEpPath" type="text" placeholder="/api.php?action=banners" class="inp-3d font-mono sm:col-span-2">
              <select id="exEpRole" class="inp-3d">${Object.keys(ROLE_EXPLANATIONS).map(r => `<option value="${r}">${r}</option>`).join("")}</select>
              <input id="exEpNotes" type="text" placeholder="Explanation / Notes..." class="inp-3d sm:col-span-3">
            </div>
            <label class="flex items-center gap-2 font-bold text-emerald-300 cursor-pointer"><input id="exEpSyncMain" type="checkbox" checked class="accent-emerald-500"><span>Also add to Main Endpoints list</span></label>
            <button onclick="StudioV3.addExtraEndpoint('${esc(sid)}')" class="btn-3d b-green w-full py-2.5">➕ Add Extra Endpoint</button>
            <div class="space-y-2 pt-1">
              ${(ad.extraEndpoints || []).map(e => `<div class="row-3d flex items-center justify-between gap-2"><div class="min-w-0"><span class="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 font-black text-[9.5px]">${esc(e.method)}</span> <b class="text-white">${esc(e.name)}</b><div class="font-mono text-[10.5px] text-sky-400 truncate">${esc(e.path)}</div></div><div class="flex gap-1.5"><button onclick="StudioV3.promoteExtraToMain('${esc(sid)}','${esc(e.id)}')" class="btn-3d b-blue py-1 px-2 text-[10px]">⬆ Main</button><button onclick="StudioV3.deleteExtraEndpoint('${esc(sid)}','${esc(e.id)}')" class="btn-3d b-rose py-1 px-2 text-[10px]">🗑</button></div></div>`).join("")}
            </div>
          </div>
          <div class="card-3d space-y-2.5 border-sky-500/40 text-xs">
            <div class="font-black text-sm text-sky-300">🏷️ Custom Key-Value Fields (Usable as {key})</div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input id="cfNewKey" type="text" placeholder="Key e.g. org_code" class="inp-3d font-mono">
              <input id="cfNewVal" type="text" placeholder="Value" class="inp-3d font-mono">
              <button onclick="StudioV3.addCustomField('${esc(sid)}')" class="btn-3d b-blue py-2">➕ Add Field</button>
            </div>
            <div class="space-y-2">
              ${Object.entries(ad.customFields || {}).map(([k, v]) => `<div class="row-3d flex items-center gap-2"><span class="font-mono font-black text-sky-300 shrink-0">${esc(k)}</span><input type="text" value="${esc(v)}" oninput="StudioV3.updateCustomFieldInline('${esc(sid)}','${esc(k)}',this.value)" class="inp-3d flex-1 font-mono py-1.5 text-xs"><button onclick="StudioV3.deleteCustomField('${esc(sid)}','${esc(k)}')" class="btn-3d b-rose py-1.5 px-2 text-[10px]">🗑</button></div>`).join("")}
            </div>
          </div>`;
      } else if (addDetailsTab === "contract") {
        const epOpts = (selId) => `<option value="">-- Auto Detect --</option>` + eps.map(e => `<option value="${esc(e.id)}" ${selId === e.id ? "selected" : ""}>${esc(e.name)}</option>`).join("");
        tabBody = `
          <div class="card-3d space-y-3 border-cyan-500/40 text-xs">
            <div class="font-black text-sm text-cyan-300">🧠 App Workflow Routing (Kaunsa Click Kaunsi API Kholega)</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div><label class="font-bold text-sky-300">Home Courses List API</label><select id="wfHomeEp" class="inp-3d mt-1">${epOpts(wf.homeEndpointId)}</select></div>
              <div><label class="font-bold text-emerald-300">Folders / Chapters API (Recursive)</label><select id="wfFolderEp" class="inp-3d mt-1">${epOpts(wf.folderEndpointId)}</select></div>
              <div><label class="font-bold text-amber-300">Videos & PDFs Classroom API</label><select id="wfLessonsEp" class="inp-3d mt-1">${epOpts(wf.lessonsEndpointId)}</select></div>
              <div><label class="font-bold text-purple-300">Video Play Stream Resolver API</label><select id="wfPlayEp" class="inp-3d mt-1">${epOpts(wf.playEndpointId)}</select></div>
            </div>
            <label class="flex items-center gap-2 font-bold text-emerald-300 cursor-pointer"><input id="wfRecFold" type="checkbox" ${wf.recursiveFolders !== false ? "checked" : ""} class="accent-emerald-500"><span>Recursive Nested Folders (Folder ke andar Folder open ho)</span></label>
            <div>
              <label class="font-bold text-sky-300">A-to-Z Field Data Dictionary JSON (Kis Naam Se Kya Aata Hai)</label>
              <textarea id="wfDataDictJson" rows="8" class="inp-3d mt-1 font-mono text-[10.5px]">${esc(JSON.stringify(s.dataDictionary, null, 2))}</textarea>
            </div>
            <button onclick="StudioV3.saveWorkflowContract('${esc(sid)}')" class="btn-3d b-green w-full py-2.5">💾 Save Workflow & Data Dictionary</button>
          </div>`;
      } else if (addDetailsTab === "media") {
        tabBody = `
          <div class="card-3d space-y-3 border-cyan-500/40 text-xs">
            <div class="font-black text-sm text-cyan-300">🎬 Video Player, HLS Proxy & PDF Settings</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div class="sm:col-span-2"><label class="font-bold text-emerald-300">HLS Stream Proxy URL</label><input id="adHlsProxy" type="text" value="${esc(mp.hlsProxyUrl || "")}" oninput="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','media')" class="inp-3d mt-1 font-mono"></div>
              <div><label class="font-bold text-sky-300">Video Referer</label><input id="adVidRef" type="text" value="${esc(mp.videoReferer || "")}" oninput="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','media')" class="inp-3d mt-1 font-mono"></div>
              <div><label class="font-bold text-sky-300">Video Origin</label><input id="adVidOrig" type="text" value="${esc(mp.videoOrigin || "")}" oninput="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','media')" class="inp-3d mt-1 font-mono"></div>
              <div><label class="font-bold text-slate-300">Video User-Agent</label><input id="adVidUa" type="text" value="${esc(mp.videoUserAgent || "")}" oninput="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','media')" class="inp-3d mt-1 font-mono"></div>
              <div><label class="font-bold text-slate-300">Default Quality</label><input id="adVidQual" type="text" value="${esc(mp.defaultQuality || "720p")}" oninput="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','media')" class="inp-3d mt-1"></div>
              <div><label class="font-bold text-purple-300">Overlay Transparency %</label><input id="adOverlay" type="number" value="${mp.overlayTransparency || 92}" oninput="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','media')" class="inp-3d mt-1"></div>
              <div><label class="font-bold text-amber-300">Watermark</label><input id="adWmark" type="text" value="${esc(mp.watermarkText || "")}" oninput="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','media')" class="inp-3d mt-1"></div>
            </div>
            <div class="flex flex-wrap gap-4">
              <label class="flex items-center gap-2 font-bold text-white cursor-pointer"><input id="adLandFs" type="checkbox" ${mp.landscapeFullscreen !== false ? "checked" : ""} onchange="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','media')" class="accent-emerald-500"><span>Landscape Fullscreen</span></label>
              <label class="flex items-center gap-2 font-bold text-emerald-300 cursor-pointer"><input id="adPdfDl" type="checkbox" ${mp.pdfDownloadAllowed !== false ? "checked" : ""} onchange="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','media')" class="accent-emerald-500"><span>Allow PDF Download</span></label>
            </div>
          </div>`;
      } else if (addDetailsTab === "appsec") {
        tabBody = `
          <div class="card-3d space-y-3 border-indigo-500/40 text-xs">
            <div class="font-black text-sm text-indigo-300">📱 App Branding, Android Remote & Crypto Keys</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div><label class="font-bold text-sky-300">Logo URL</label><input id="adLogoUrl" type="text" value="${esc(ident.logoUrl || "")}" oninput="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','appsec')" class="inp-3d mt-1 font-mono"></div>
              <div><label class="font-bold text-sky-300">Banner URL</label><input id="adBannerUrl" type="text" value="${esc(ident.bannerUrl || "")}" oninput="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','appsec')" class="inp-3d mt-1 font-mono"></div>
              <div><label class="font-bold text-emerald-300">Telegram URL</label><input id="adTgUrl" type="text" value="${esc(ident.telegramUrl || "")}" oninput="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','appsec')" class="inp-3d mt-1 font-mono"></div>
              <div><label class="font-bold text-emerald-300">WhatsApp URL</label><input id="adWaUrl" type="text" value="${esc(ident.whatsappUrl || "")}" oninput="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','appsec')" class="inp-3d mt-1 font-mono"></div>
              <div><label class="font-bold text-slate-300">Share URL</label><input id="adShareUrl" type="text" value="${esc(ident.shareUrl || "")}" oninput="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','appsec')" class="inp-3d mt-1 font-mono"></div>
              <div><label class="font-bold text-slate-300">APK Download URL</label><input id="adAppDlUrl" type="text" value="${esc(ident.appDownloadUrl || "")}" oninput="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','appsec')" class="inp-3d mt-1 font-mono"></div>
              <div><label class="font-bold text-slate-300">Support Phone</label><input id="adSupPhone" type="text" value="${esc(ident.supportPhone || "")}" oninput="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','appsec')" class="inp-3d mt-1"></div>
              <div><label class="font-bold text-slate-300">Support Email</label><input id="adSupEmail" type="text" value="${esc(ident.supportEmail || "")}" oninput="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','appsec')" class="inp-3d mt-1"></div>
              <div><label class="font-bold text-amber-300">Android Package</label><input id="adPkgName" type="text" value="${esc(as.androidPackageName || "")}" oninput="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','appsec')" class="inp-3d mt-1 font-mono"></div>
              <div><label class="font-bold text-amber-300">Min APK Version</label><input id="adMinApk" type="text" value="${esc(as.minApkVersion || "1.0.0")}" oninput="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','appsec')" class="inp-3d mt-1 font-mono"></div>
              <div class="sm:col-span-2"><label class="font-bold text-slate-300">Force Update URL</label><input id="adApkUrl" type="text" value="${esc(as.apkUpdateUrl || "")}" oninput="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','appsec')" class="inp-3d mt-1 font-mono"></div>
              <div><label class="font-bold text-rose-300">AES Key</label><input id="adAesKey" type="text" value="${esc(scfg.aesKey || "")}" oninput="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','appsec')" class="inp-3d mt-1 font-mono"></div>
              <div><label class="font-bold text-rose-300">AES IV</label><input id="adAesIv" type="text" value="${esc(scfg.aesIv || "")}" oninput="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','appsec')" class="inp-3d mt-1 font-mono"></div>
              <div class="sm:col-span-2"><label class="font-bold text-rose-300">HMAC Secret</label><input id="adHmac" type="text" value="${esc(scfg.hmacSecret || "")}" oninput="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','appsec')" class="inp-3d mt-1 font-mono"></div>
              <div class="sm:col-span-2"><label class="font-bold text-amber-300">Maintenance Message</label><input id="adMaintMsg" type="text" value="${esc(as.maintenanceMessage || "")}" oninput="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','appsec')" class="inp-3d mt-1"></div>
            </div>
            <div class="flex flex-wrap gap-4">
              <label class="flex items-center gap-2 font-bold text-amber-300 cursor-pointer"><input id="adForceUpd" type="checkbox" ${as.forceUpdate ? "checked" : ""} onchange="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','appsec')" class="accent-amber-500"><span>Force Update</span></label>
              <label class="flex items-center gap-2 font-bold text-emerald-300 cursor-pointer"><input id="adScreenGuard" type="checkbox" ${as.screenshotGuard !== false ? "checked" : ""} onchange="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','appsec')" class="accent-emerald-500"><span>Screenshot Guard</span></label>
              <label class="flex items-center gap-2 font-bold text-rose-300 cursor-pointer"><input id="adVpnBlock" type="checkbox" ${as.vpnBlocker ? "checked" : ""} onchange="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','appsec')" class="accent-rose-500"><span>VPN Blocker</span></label>
              <label class="flex items-center gap-2 font-bold text-rose-400 cursor-pointer"><input id="adMaintMode" type="checkbox" ${as.maintenanceMode ? "checked" : ""} onchange="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','appsec')" class="accent-rose-500"><span>Maintenance</span></label>
            </div>
          </div>`;
      } else {
        tabBody = `
          <div class="card-3d space-y-3 border-emerald-500/40 text-xs">
            <div class="font-black text-sm text-emerald-300">💰 Payments, Dual UPI, Demo & Admin Notes</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div><label class="font-bold text-emerald-300">UPI ID 1</label><input id="adUpi1" type="text" value="${esc(ps.upi1 || "")}" oninput="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','payments')" class="inp-3d mt-1"></div>
              <div><label class="font-bold text-sky-300">UPI ID 2</label><input id="adUpi2" type="text" value="${esc(ps.upi2 || "")}" oninput="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','payments')" class="inp-3d mt-1"></div>
              <div><label class="font-bold text-slate-300">UPI Rotation</label><select id="adUpiRot" onchange="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','payments')" class="inp-3d mt-1"><option value="rotate" ${ps.upiRotation === "rotate" ? "selected" : ""}>Auto Rotate</option><option value="upi1" ${ps.upiRotation === "upi1" ? "selected" : ""}>UPI 1</option><option value="upi2" ${ps.upiRotation === "upi2" ? "selected" : ""}>UPI 2</option></select></div>
              <div><label class="font-bold text-amber-300">Default Demo #</label><input id="adDemoCnt" type="number" value="${ps.defaultDemoCount || 3}" oninput="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','payments')" class="inp-3d mt-1"></div>
              <div class="sm:col-span-2"><label class="font-bold text-slate-300">QR Image URL</label><input id="adQrUrl" type="text" value="${esc(ps.qrUrl || "")}" oninput="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','payments')" class="inp-3d mt-1 font-mono"></div>
            </div>
            <div class="flex flex-wrap gap-4">
              <label class="flex items-center gap-2 font-bold text-emerald-300 cursor-pointer"><input id="adUtrEn" type="checkbox" ${ps.utrEnabled !== false ? "checked" : ""} onchange="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','payments')" class="accent-emerald-500"><span>UTR ON</span></label>
              <label class="flex items-center gap-2 font-bold text-amber-300 cursor-pointer"><input id="adDemoEn" type="checkbox" ${ps.demoEnabled !== false ? "checked" : ""} onchange="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','payments')" class="accent-emerald-500"><span>Demo ON</span></label>
              <label class="flex items-center gap-2 font-bold text-sky-300 cursor-pointer"><input id="adCoupEn" type="checkbox" ${ps.couponsEnabled !== false ? "checked" : ""} onchange="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','payments')" class="accent-sky-500"><span>Coupons ON</span></label>
            </div>
            <textarea id="adAdminNotes" rows="3" oninput="StudioV3.saveAdditionalDetailsSection('${esc(sid)}','payments')" class="inp-3d">${esc(ad.notes || "")}</textarea>
          </div>`;
      }

      return `
        <div class="flex gap-2 overflow-x-auto pb-1">
          <button onclick="StudioV3.setAddDetailsTab('extra')" class="chip-3d ${addDetailsTab === "extra" ? "active" : ""}">🔗 Extra APIs & Fields</button>
          <button onclick="StudioV3.setAddDetailsTab('contract')" class="chip-3d ${addDetailsTab === "contract" ? "active" : ""}">🧠 Workflow & Dict</button>
          <button onclick="StudioV3.setAddDetailsTab('media')" class="chip-3d ${addDetailsTab === "media" ? "active" : ""}">🎬 Media & Player</button>
          <button onclick="StudioV3.setAddDetailsTab('appsec')" class="chip-3d ${addDetailsTab === "appsec" ? "active" : ""}">📱 App & Security</button>
          <button onclick="StudioV3.setAddDetailsTab('payments')" class="chip-3d ${addDetailsTab === "payments" ? "active" : ""}">💰 UPI & Notes</button>
        </div>
        ${tabBody}
      `;
    }
  });

  window.OwnerOS.registerFolder({
    id: "server_studio_v2",
    name: "Server Studio",
    subtitle: "Original App + A-to-Z v5",
    icon: "🖥️",
    color: "cyan",
    order: 2,
    badge: () => (servers.length ? `${servers.length} Srvs` : null),
    open: () => window.SlideRouter.open("server_studio_list")
  });
  spawnPublishedFolders();
})();
