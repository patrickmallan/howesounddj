/** Deterministic header date-check interaction probe for two local production builds. */
import { chromium } from "playwright";

const base = (process.env.HSDJ_PERF_BASE_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
const profile = process.env.HSDJ_PERF_PROFILE || "mobile";
const mobile = profile === "mobile";
const browser = await chromium.launch({ headless: true });

try {
  const context = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    deviceScaleFactor: mobile ? 2 : 1,
    isMobile: mobile,
    hasTouch: mobile,
  });
  const page = await context.newPage();
  const devtools = await context.newCDPSession(page);
  await devtools.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: mobile ? 150 : 40,
    downloadThroughput: mobile ? 200_000 : 1_000_000,
    uploadThroughput: mobile ? 100_000 : 500_000,
  });
  await devtools.send("Emulation.setCPUThrottlingRate", { rate: mobile ? 4 : 1 });
  await page.route("**/api/availability", async (route) => {
    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({
        result: "AVAILABLE",
        date: "2027-06-02",
        message: "Your date currently appears available. Submit an inquiry to continue.",
        journeyId: "performance-probe",
      }),
    });
  });

  await page.goto(base + "/", { waitUntil: "load", timeout: 60_000 });
  const trigger = page.getByRole("link", { name: /check\s*date/i }).first();
  const hoverMs = Number(process.env.HSDJ_PERF_HOVER_MS || 0);
  if (hoverMs > 0) {
    await trigger.hover();
    await page.waitForTimeout(hoverMs);
  }
  const openedAt = performance.now();
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Check wedding date availability" });
  await dialog.waitFor({ state: "visible" });
  const panelMs = Math.round(performance.now() - openedAt);

  await dialog.getByLabel("Year (YYYY)").fill("2027");
  await dialog.getByLabel("Month (MM)").fill("06");
  await dialog.getByLabel("Day (DD)").fill("02");
  const checkedAt = performance.now();
  await dialog.getByRole("button", { name: "Check Availability" }).click();
  const success = dialog.locator(".hsdj-availability-result--success");
  await success.waitFor({ state: "visible", timeout: 20_000 });
  const successMs = Math.round(performance.now() - checkedAt);
  console.log(JSON.stringify({ profile, hoverMs, panelMs, successMs, successText: (await success.innerText()).slice(0, 100) }));
  await context.close();
} finally {
  await browser.close();
}
