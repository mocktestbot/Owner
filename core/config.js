// =========================================================================
// DIRECT BACKEND & LOW-RENDER-DEPENDENCY CONFIG (core/config.js)
// - Render /health checks only every 3 minutes (zero spam, low Render load)
// - CF_STUDIO_PROXY runs Live API Testing on Cloudflare Edge (0% Render!)
// =========================================================================
window.RAJ_OS_CONFIG = {
  BACKEND_URL: "https://mock-bot-l091.onrender.com",
  CF_STUDIO_PROXY: "https://apna.tmock730.workers.dev/proxy",
  AUTO_REFRESH_MS: 180000
};
