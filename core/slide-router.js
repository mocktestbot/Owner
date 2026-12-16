// =========================================================================
// FULL-SCREEN SLIDE STACK ROUTER (core/slide-router.js)
// Stack[0] = Clean Date & Time + Auto-Folder OS Home
// Stack[1..N] = Full-Screen Module & Item Detail Slides
// =========================================================================
window.SlideRouter = (function () {
  const slides = {};
  const stack = [];

  function register(id, def) {
    slides[id] = def;
  }

  function render() {
    const overlayHost = document.getElementById("slideOverlayHost");
    if (!overlayHost) return;

    if (stack.length === 0) {
      overlayHost.innerHTML = "";
      document.body.style.overflow = "";
      window.DesktopHome?.renderFoldersGrid?.();
      return;
    }

    const top = stack[stack.length - 1];
    const def = slides[top.id];
    if (!def) {
      window.OwnerUI.toast(`Slide "${top.id}" registered nahi hai`, "warning");
      stack.pop();
      return render();
    }

    document.body.style.overflow = "hidden";
    const esc = window.OwnerUI.esc;
    const title = typeof def.title === "function" ? def.title(top.params) : (def.title || top.id);
    const subtitle = typeof def.subtitle === "function" ? def.subtitle(top.params) : (def.subtitle || "Owner OS Module");
    const rightHtml = typeof def.headerRight === "function" ? def.headerRight(top.params) : "";
    const bodyHtml = def.render(top.params || {});

    overlayHost.innerHTML = `
      <section class="fs-slide" data-slide="${esc(top.id)}">
        <header class="fs-slide-header">
          <div class="fs-container flex items-center justify-between gap-2.5">
            <div class="flex items-center gap-2.5 min-w-0">
              <button onclick="SlideRouter.back()" class="btn-3d b-slate py-2 px-3 text-xs shrink-0">← Back</button>
              <div class="min-w-0">
                <div class="text-[10px] font-black uppercase tracking-wider text-sky-300 truncate">${esc(subtitle)}</div>
                <h1 class="font-black text-sm sm:text-base text-white truncate m-0 leading-tight">${esc(title)}</h1>
              </div>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <button onclick="SlideRouter.goHome()" class="btn-3d b-purple py-2 px-2.5 text-xs" title="Home Desktop">🏠</button>
              ${rightHtml}
            </div>
          </div>
        </header>
        <div class="fs-slide-body">
          <div class="fs-container space-y-4">
            ${bodyHtml}
          </div>
        </div>
      </section>`;

    if (typeof def.onMount === "function") {
      try { def.onMount(top.params || {}); } catch (e) { console.error(e); }
    }
  }

  function open(id, params = {}) {
    if (!slides[id]) {
      window.OwnerUI.toast(`Module slide "${id}" load nahi hua hai`, "warning");
      return;
    }
    stack.push({ id, params });
    try { history.pushState({ osSlide: stack.length, id }, ""); } catch {}
    render();
  }

  function replace(id, params = {}) {
    if (!slides[id]) return;
    if (stack.length) stack[stack.length - 1] = { id, params };
    else stack.push({ id, params });
    render();
  }

  function back() {
    if (!stack.length) return;
    stack.pop();
    render();
  }

  function goHome() {
    stack.length = 0;
    render();
  }

  function refresh() {
    render();
  }

  window.addEventListener("popstate", () => {
    if (stack.length > 0) {
      stack.pop();
      render();
    }
  });

  return { register, open, replace, back, goHome, refresh };
})();
