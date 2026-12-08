const { chromium } = require("/home/claude/.npm-global/lib/node_modules/playwright");
const URL = "http://localhost:8765/index.html?org=org-community-care-corporation&prog=prog-uc01";
const log = (...a) => console.log(...a);
(async () => {
  const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
  const ctx = await b.newContext({ acceptDownloads: true });
  const p = await ctx.newPage();
  const errs = []; p.on("pageerror", (e) => errs.push("pageerror " + e.message)); p.on("console", (m) => { if (m.type() === "error") errs.push("console " + m.text()); });
  const go = async (s) => { await p.goto(URL + (s ? "&s=" + s : "")); await p.waitForSelector("[data-testid=org-context]"); };
  const val = async (id) => (await p.locator(`[data-testid=kpi-value-${id}]`).first().innerText()).trim();
  await go("overview");
  const before = { issued: await val("assistance_issued"), net: await val("net_utilization") };
  log("before", before);
  // issue RM200 to Beneficiary A
  await p.fill("[data-testid=issue-amount]", "200"); await p.click("[data-testid=issue-btn]"); log("issue:", await p.locator("[data-testid=issue-msg]").innerText());
  log("issued after", await val("assistance_issued"));
  // edit mode + preset
  await p.click("[data-testid=edit-dashboard]"); await p.selectOption("[data-testid=preset-select]", "finance"); log("kpis after finance preset:", await p.locator("[data-testid=kpi-list] > li").count());
  await p.click("[data-testid=edit-dashboard]");
  // switch to beneficiary A
  const opts = await p.locator("#user-switch option").allInnerTexts(); log(opts);
  await p.selectOption("#user-switch", { label: opts.find((o) => o.startsWith("Beneficiary A")) });
  await p.waitForSelector("[data-testid=wallet]");
  const click = async (t) => p.click(`[data-testid=${t}]`);
  await click("open-gift"); await click("welcome-next"); await click("login-next"); await p.fill("[data-testid=otp-input]", "316426"); await click("otp-next");
  log("pending gift:", await p.locator("[data-testid=pending-gift]").innerText());
  await click("claim-btn");
  await p.check("input[type=checkbox]"); await click("register-next");
  await p.fill("[data-testid=pin-1]", "123456"); await p.fill("[data-testid=pin-2]", "123456"); await click("pin-next"); await click("decide-next");
  log("claimed:", await p.locator("[data-testid=claimed-amount]").innerText()); await click("to-home");
  log("balance:", await p.locator("[data-testid=wallet-balance]").innerText());
  await click("scan-btn"); await click("merchant-supermarket"); await click("scan-next"); await p.fill("[data-testid=pay-amount]", "50"); await click("amount-next");
  await p.fill("[data-testid=pay-pin]", "123456"); await click("pay-confirm"); log("pay:", await p.locator("[data-testid=pay-success]").innerText());
  await click("pay-done"); log("balance after:", await p.locator("[data-testid=wallet-balance]").innerText());
  // restricted merchant declined
  await click("scan-btn"); await click("merchant-petrol"); await click("scan-next"); await p.fill("[data-testid=pay-amount]", "10"); await click("amount-next");
  await p.fill("[data-testid=pay-pin]", "123456"); await click("pay-confirm"); log("petrol:", await p.locator("[data-testid=pay-fail]").innerText(), "|", await p.locator("text=Balance unchanged").count());
  // back to admin
  await p.selectOption("#user-switch", { index: 0 }); await p.waitForSelector("[data-testid=kpi-list]");
  const after = { issued: await val("assistance_issued"), net: await val("net_utilization") };
  log("after", after);
  await b.close();
  log("ERRORS:", errs.length ? errs : "none");
})().catch((e) => { console.error("FAIL", e.message); process.exit(1); });
