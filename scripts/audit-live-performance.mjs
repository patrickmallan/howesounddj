/**
 * Read-only cold-navigation lab sampling for the public site.
 *
 * Run with: HSDJ_PERF_BASE_URL=https://www.howesounddj.com node scripts/audit-live-performance.mjs
 * The default profile samples one URL per page template on mobile and desktop,
 * then repeats the three currently slow critical routes twice more on mobile.
 * Set HSDJ_PERF_MODE=sitemap to cover every published route and HSDJ_PERF_SCROLL=1
 * to follow the initial sample with a full-page scroll at 900 CSS pixels/sec.
 * Output is JSON lines so results can be retained without mixing in user data.
 * This is not Lighthouse or real-user Core Web Vitals.
 */
import { chromium } from "playwright";
import fs from "node:fs";
import { join } from "node:path";

const base = (process.env.HSDJ_PERF_BASE_URL || "https://www.howesounddj.com").replace(/\/$/, "");
const waitMs = Number(process.env.HSDJ_PERF_WAIT_MS || 6000);
const profiles = {
  mobile: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, cpu: 4, latency: 150, download: 200_000, upload: 100_000 },
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false, cpu: 1, latency: 40, download: 1_000_000, upload: 500_000 },
};

async function routesFromSitemap() {
  const response = await fetch(`${base}/sitemap.xml`);
  if (!response.ok) throw new Error(`Sitemap returned ${response.status}`);
  const xml = await response.text();
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]).pathname);
  if (process.env.HSDJ_PERF_MODE === "sitemap" && paths.length) return [...new Set(paths)];
  const venueDetail = paths.find((path) => path.startsWith("/venues/") && path !== "/venues/");
  if (!venueDetail) throw new Error("No venue-detail URL found in sitemap");
  const selected = [
    "/", "/weddings", "/packages", "/reviews", "/faq", "/contact", "/about",
    "/venues", venueDetail, "/guides", "/guides/how-to-choose-a-wedding-dj-in-squamish",
    "/stories", "/stories/what-a-sea-to-sky-gondola-dance-floor-feels-like",
    "/squamish-wedding-dj", "/vancouver-wedding-dj",
  ];
  for (const path of selected) {
    if (!paths.includes(path)) {
      throw new Error(`Template sample not in sitemap: ${path}`);
    }
  }
  return selected;
}

async function sample(browser, profileName, path, run) {
  const profile = profiles[profileName];
  const context = await browser.newContext({
    viewport: profile.viewport,
    deviceScaleFactor: profile.deviceScaleFactor,
    isMobile: profile.isMobile,
    hasTouch: profile.hasTouch,
    ignoreHTTPSErrors: new URL(base).hostname === "127.0.0.1",
  });
  const page = await context.newPage();
  const videoRequests = new Set();
  page.on("request", (request) => {
    if (/\.mp4(?:$|\?)/i.test(request.url())) videoRequests.add(new URL(request.url()).pathname);
  });
  await page.addInitScript((trace) => {
    window.__hsdjPerfTrace = trace;
    window.__hsdjPerf = { lcp: 0, lcpTag: "", lcpUrl: "", cls: 0, longTasks: [] };
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        window.__hsdjPerf.lcp = entry.startTime;
        window.__hsdjPerf.lcpTag = entry.element?.tagName || "";
        window.__hsdjPerf.lcpUrl = entry.url || "";
      }
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__hsdjPerf.cls += entry.value;
    }).observe({ type: "layout-shift", buffered: true });
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          window.__hsdjPerf.longTasks.push({ startMs: Math.round(entry.startTime), durationMs: Math.round(entry.duration) });
        }
      }).observe({ type: "longtask", buffered: true });
    } catch {
      // Long Task API is not available in every browser.
    }
  }, process.env.HSDJ_PERF_TRACE === "1");
  const devtools = await context.newCDPSession(page);
  await devtools.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: profile.latency,
    downloadThroughput: profile.download,
    uploadThroughput: profile.upload,
  });
  await devtools.send("Emulation.setCPUThrottlingRate", { rate: profile.cpu });

  let status = null;
  let finalPath = null;
  let error = null;
  try {
    const response = await page.goto(base + path, { waitUntil: "domcontentloaded", timeout: 60_000 });
    status = response?.status() ?? null;
    finalPath = new URL(page.url()).pathname;
    if (!response?.ok()) throw new Error(`Navigation returned HTTP ${status} for ${path}`);
    await page.waitForTimeout(waitMs);
  } catch (cause) {
    error = String(cause instanceof Error ? cause.message : cause);
  }

  const metrics = await page.evaluate(() => {
    const nav = performance.getEntriesByType("navigation")[0];
    const resources = performance.getEntriesByType("resource");
    const lcpUrl = window.__hsdjPerf.lcpUrl;
    const media = resources.filter((entry) => entry.initiatorType === "img"
      || entry.initiatorType === "video"
      || /\.(?:avif|webp|jpe?g|png|svg|mp4)(?:$|\?)/i.test(entry.name)
      || entry.name.includes("/_next/image?"));
    const sourcePath = (url) => {
      const parsed = new URL(url);
      return parsed.searchParams.get("url") || parsed.pathname;
    };
    const longTasks = window.__hsdjPerf.longTasks;
    return {
      lcpMs: Math.round(window.__hsdjPerf.lcp),
      lcpTag: window.__hsdjPerf.lcpTag,
      lcpResource: lcpUrl ? sourcePath(lcpUrl) : "",
      fcpMs: Math.round(performance.getEntriesByType("paint").find((entry) => entry.name === "first-contentful-paint")?.startTime || 0),
      cls: Number(window.__hsdjPerf.cls.toFixed(4)),
      domContentLoadedMs: Math.round(nav?.domContentLoadedEventEnd || 0),
      loadMs: Math.round(nav?.loadEventEnd || 0),
      requestCount: resources.length,
      reportedTransferKB: Math.round((resources.reduce((sum, entry) => sum + entry.transferSize, 0) + (nav?.transferSize || 0)) / 1024),
      longTaskCount: longTasks.length,
      longTaskBlockingMs: longTasks.reduce((sum, task) => sum + Math.max(0, task.durationMs - 50), 0),
      worstLongTaskMs: Math.max(0, ...longTasks.map((task) => task.durationMs)),
      imageRequests: media.filter((entry) => !/\.mp4(?:$|\?)/i.test(entry.name)).length,
      videoRequests: media.filter((entry) => /\.mp4(?:$|\?)/i.test(entry.name)).length,
      mediaResources: media.map((entry) => ({
        path: sourcePath(entry.name),
        startMs: Math.round(entry.startTime),
        endMs: Math.round(entry.responseEnd),
        transferKB: Math.round(entry.transferSize / 1024),
      })).sort((a, b) => a.startMs - b.startMs),
      slowResources: window.__hsdjPerfTrace
        ? resources.filter((entry) => entry.startTime < 7000)
            .map((entry) => ({
              path: new URL(entry.name).pathname,
              startMs: Math.round(entry.startTime),
              endMs: Math.round(entry.responseEnd),
              kb: Math.round(entry.transferSize / 1024),
            }))
            .sort((a, b) => b.endMs - a.endMs)
            .slice(0, 18)
        : undefined,
    };
  }).catch(() => ({}));
  if (process.env.HSDJ_PERF_SCREENSHOT_DIR && !error) {
    const screenshotDir = process.env.HSDJ_PERF_SCREENSHOT_DIR;
    fs.mkdirSync(screenshotDir, { recursive: true });
    const slug = path === "/" ? "home" : path.replace(/^\/+|\/+$/g, "").replaceAll("/", "--");
    const file = `${slug}-${profileName}-${run}.png`;
    await page.screenshot({ path: join(screenshotDir, file) });
    metrics.screenshot = file;
  }
  if (process.env.HSDJ_PERF_SCROLL === "1" && !error) {
    // Sample after the navigation snapshot so scrolling cannot affect initial metrics.
    metrics.scroll = await page.evaluate(async (speed) => {
      const gaps = [];
      const late = new Set();
      const longTaskStart = window.__hsdjPerf.longTasks.length;
      const resourceStart = performance.getEntriesByType("resource").length;
      const observer = new IntersectionObserver((entries) => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting && (!target.complete || !target.naturalWidth)) {
            const url = new URL(target.currentSrc || target.src, location.href);
            late.add(url.searchParams.get("url") || url.pathname);
          }
        }
      });
      document.querySelectorAll("img").forEach((img) => observer.observe(img));
      const inserted = new MutationObserver((records) => {
        for (const record of records) for (const node of record.addedNodes) {
          if (node instanceof HTMLImageElement) observer.observe(node);
          else if (node instanceof Element) node.querySelectorAll("img").forEach((img) => observer.observe(img));
        }
      });
      inserted.observe(document.body, { childList: true, subtree: true });
      const start = performance.now();
      let previous = start;
      await new Promise((resolve) => {
        function step(now) {
          if (previous !== start) gaps.push(now - previous);
          previous = now;
          const y = (now - start) * speed / 1000;
          window.scrollTo({ top: y, behavior: "instant" });
          if (y + innerHeight >= document.documentElement.scrollHeight || now - start > 45000) resolve();
          else requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
      observer.disconnect();
      inserted.disconnect();
      gaps.sort((a, b) => a - b);
      const scrollLongTasks = window.__hsdjPerf.longTasks.slice(longTaskStart);
      const scrollResources = performance.getEntriesByType("resource").slice(resourceStart);
      return {
        frames: gaps.length,
        p95FrameMs: gaps[Math.floor(gaps.length * .95)] ?? null,
        worstFrameMs: gaps.at(-1) ?? null,
        framesOver50ms: gaps.filter((gap) => gap > 50).length,
        longTaskBlockingMs: scrollLongTasks.reduce((sum, task) => sum + Math.max(0, task.durationMs - 50), 0),
        videoRequests: scrollResources.filter((entry) => /\.mp4(?:$|\?)/i.test(entry.name)).map((entry) => new URL(entry.name).pathname),
        posterRequests: scrollResources.filter((entry) => /montage-poster/i.test(entry.name)).map((entry) => new URL(entry.name).pathname),
        incompleteImagesAtEntry: [...late],
        reachedBottom: scrollY + innerHeight >= document.documentElement.scrollHeight - 1,
        speedPixelsPerSecond: speed,
      };
    }, Number(process.env.HSDJ_PERF_SCROLL_SPEED || 900));
  }
  metrics.requestedVideos = [...videoRequests];
  await context.close();
  return { at: new Date().toISOString(), profile: profileName, path, finalPath, run, status, ...metrics, error };
}

const routes = await routesFromSitemap();
const browser = await chromium.launch({ headless: true });
try {
  const mode = process.env.HSDJ_PERF_MODE || "all";
  const critical = ["/", "/faq", "/contact"];
  const selectedRoutes = process.env.HSDJ_PERF_PATHS?.split(",").filter(Boolean) || (mode === "critical" ? critical : routes);
  const selectedProfiles = process.env.HSDJ_PERF_PROFILE ? [process.env.HSDJ_PERF_PROFILE] : Object.keys(profiles);
  const requestedRuns = process.env.HSDJ_PERF_RUNS ? Number(process.env.HSDJ_PERF_RUNS) : null;
  if (requestedRuns !== null && (!Number.isInteger(requestedRuns) || requestedRuns < 1 || requestedRuns > 10)) {
    throw new Error("HSDJ_PERF_RUNS must be an integer from 1 to 10");
  }
  for (const profile of selectedProfiles) {
    for (const path of selectedRoutes) {
      const runs = requestedRuns ?? (profile === "mobile" && critical.includes(path) ? 3 : 1);
      for (let run = 1; run <= runs; run += 1) {
        console.log(JSON.stringify(await sample(browser, profile, path, run)));
      }
    }
  }
} finally {
  await browser.close();
}
