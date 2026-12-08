const { chromium } = require("/home/claude/.npm-global/lib/node_modules/playwright");
const B = "http://localhost:8765/index.html?org=org-community-care-corporation&prog=prog-uc01";
const log = (...a) => console.log(...a);
(async () => {
  const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
  const ctx = await b.newContext({ acceptDownloads: true }); const p = await ctx.newPage();
  const errs = []; p.on("pageerror", (e) => errs.push("pageerror " + e.message)); p.on("console", (m) => { if (m.type() === "error" && !/404/.test(m.text())) errs.push(m.text()); });
  p.on("dialog", (d) => { errs.push("dialog " + d.message()); d.dismiss(); });
  const go = async (s) => { await p.goto(B + "&s=" + s); await p.waitForSelector("[data-testid=org-context]"); };
  const T = (t) => p.click(`[data-testid=${t}]`);
  await go("reports");
  await T("create-recommended"); await p.waitForTimeout(300);
  // create-recommended navigates via window.location to real path (not served) -> use stored report id instead
  await go("reports/saved"); const href = await p.locator("tbody a").first().getAttribute("href"); log("saved link:", href);
  const id = href.split("/").pop(); await go("reports/" + id);
  log("status:", await p.locator("[data-testid=report-status]").innerText());
  await T("save-draft").catch(() => {}); await T("submit-review"); log("after submit:", await p.locator("[data-testid=report-status]").innerText());
  await T("approve"); log("after approve:", await p.locator("[data-testid=report-status]").innerText());
  const netBefore = await p.locator("[data-testid=doc-kpi-net_utilization]").first().innerText().catch(() => "n/a");
  await T("publish"); log("after publish:", await p.locator("[data-testid=report-status]").innerText(), "| locked:", await p.locator("[data-testid=locked-note]").count());
  for (const f of ["pdf", "xlsx", "csv"]) { const [d] = await Promise.all([p.waitForEvent("download"), T("export-" + f)]); const path = "/tmp/smoke2/dl." + f; await d.saveAs(path); log("download", f, d.suggestedFilename()); }
  // switch to donor: published visible
  const opts = await p.locator("#user-switch").count();
  await go("reports/saved");
  log("exports history rows:", await (async () => { await go("reports/exports"); return p.locator("tbody tr").count(); })());
  await go("reports/templates"); log("template cards:", await p.locator("[data-testid^=tpl-]:not([data-testid=tpl-count])").count(), await p.locator("[data-testid=tpl-count]").innerText());
  await go("reports/new"); for (let i = 0; i < 7; i++) await T("wizard-next"); await T("wizard-create").catch((e) => log("wizard-create click:", e.message.slice(0, 60)));
  await go("reports/schedules"); await T("schedule-create"); log("schedule rows:", await p.locator("tbody tr").count());
  await go("brand"); await p.waitForSelector("[data-testid=brand-save]"); await p.fill("input >> nth=0", "Community Care Corp"); await T("brand-save"); log("brand saved:", await p.locator("[role=status]").innerText());
  await go("audit"); log("audit rows:", await p.locator("tbody tr").count());
  await go("users"); log("users rows:", await p.locator("tbody tr").count());
  await go("drill/transactions?x=1"); await p.waitForTimeout(300); log("drill rows:", await p.locator("tbody tr").count());
  await go("demo"); await T("mode-side"); log("side-by-side:", await p.locator("[data-testid=side-by-side]").count(), await p.locator("[data-testid=wallet]").count());
  await b.close(); log("ERRORS:", errs.length ? errs : "none");
})().catch((e) => { console.error("FAIL", e.message.slice(0, 400)); process.exit(1); });
