const { test, expect } = require("./helpers/test");
const { continueLocally } = require("./helpers/onboarding");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

test("React graduation preserves chest timing, state, and actions", async ({ page }) => {
  await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
  await continueLocally(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const now = Date.now();
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now + 1000);
  const residentsBefore = await page.evaluate(() => {
    S.p.buddy = "Pal 🌙 <b>";
    askGrad();
    window.graduationNodes = [document.getElementById("cs"), document.getElementById("csb")];
    return S.res.length;
  });
  await expect(page.locator("#app-shell > #cs #csb")).not.toHaveAttribute("data-legacy-dom", "");
  await expect(page.locator("#csb .cstitle .ic svg")).toHaveCount(2);
  await expect(page.locator("#csb .cstitle")).toContainText("<b>");
  await expect(page.locator("#csb .cstitle b")).toHaveCount(0);
  await page.evaluate(() => { go("l"); go("h"); tickClock(); });
  await expect(page.locator("#cs")).toHaveClass(/show/);
  expect(await page.evaluate(() => window.graduationNodes.every((node) =>
    node === document.getElementById(node.id)))).toBe(true);
  await page.getByRole("button", { name: "Continue ›" }).click();
  await expect(page.locator("#csb .chest")).toHaveCount(3);
  await page.evaluate(() => { Math.random = () => 0.999999; });
  await page.locator("#csb .chest").first().click({ force: true });
  await page.locator("#csb .chest").nth(1).click({ force: true });
  await expect(page.locator("#csb .chest").first()).toHaveClass(/shake/);
  await expect(page.locator("#csb .cw.fade")).toHaveCount(2);
  expect(await page.evaluate(() => S.seenK.duck)).toBe(1);
  await page.clock.runFor(999);
  await expect(page.locator("#csb .cw.open")).toHaveCount(0);
  await page.clock.runFor(1);
  await expect(page.locator("#csb .cw.open")).toHaveCount(1);
  await expect(page.locator("#cs")).toHaveClass(/leg/);
  await expect(page.locator("#cs")).toHaveClass(/flash/);
  await expect(page.locator("#csb .rar")).toContainText("LEGENDARY!");
  await page.clock.runFor(699);
  await expect(page.locator("#csb .cw.open")).toHaveCount(1);
  await page.clock.runFor(1);
  await expect(page.locator("#csb .cw.open")).toHaveCount(3);
  await expect(page.locator("#csb .cw.dimc")).toHaveCount(2);
  await page.clock.runFor(799);
  await expect(page.locator("#csn")).toHaveCount(0);
  await page.clock.runFor(1);
  await page.locator("#csn").fill("  New Buddy  ");
  await page.locator("#csn").focus();
  await page.evaluate(() => {
    window.graduationInput = document.getElementById("csn");
    tickClock();
    go("l");
    go("h");
  });
  await expect(page.locator("#csn")).toBeFocused();
  await expect(page.locator("#csn")).toHaveValue("  New Buddy  ");
  expect(await page.evaluate(() => window.graduationInput === document.getElementById("csn"))).toBe(true);
  await page.locator("#csb .csf button").click();
  await expect(page.locator("#cs")).toHaveClass("cs");
  const expected = { name: "New Buddy", residents: residentsBefore + 1, previous: "Pal 🌙 <b>", xp: 0 };
  const state = () => page.evaluate(() => ({
    name: S.p.buddy, residents: S.res.length, previous: S.res.at(-1).n, xp: S.xp,
  }));
  expect(await state()).toEqual(expected);
  await page.reload();
  await continueLocally(page);
  expect(await state()).toEqual(expected);
});

test("graduation submits the React name draft after a graduation update", async ({ page }) => {
  await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
  await continueLocally(page);
  await page.evaluate(() => {
    window.graduationProps = {
      stage: "chests", pool: [], chests: [], selected: 0, revealed: false, showName: true,
      kind: { id: "circle", name: "Circle" },
      icon: icoSvg, iconTextParts,
      onFinish: (name) => { window.submittedGraduationName = name; },
    };
    DailyWalkReact.renderGraduation(window.graduationProps, true);
  });
  await page.locator("#csn").fill("  New Buddy  ");
  await page.locator("#csn").focus();
  await page.evaluate(() => {
    window.graduationInput = document.getElementById("csn");
    DailyWalkReact.renderGraduation({ ...window.graduationProps });
  });
  await expect(page.locator("#csn")).toBeFocused();
  expect(await page.evaluate(() => window.graduationInput === document.getElementById("csn"))).toBe(true);
  await page.locator("#csb .csf button").click();
  expect(await page.evaluate(() => window.submittedGraduationName)).toBe("  New Buddy  ");
});

test("graduation can be cancelled and restarted without stale chest reveals", async ({ page }) => {
  await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
  await continueLocally(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const now = Date.now();
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now + 1000);
  const before = await page.evaluate(() => {
    const snapshot = JSON.stringify({ player: S.p, residents: S.res, xp: S.xp });
    askGrad();
    return snapshot;
  });
  await page.getByRole("button", { name: "Not yet" }).click();
  await expect(page.locator("#cs")).not.toHaveClass(/show/);
  expect(await page.evaluate(() => JSON.stringify({ player: S.p, residents: S.res, xp: S.xp }))).toBe(before);
  await page.evaluate(() => askGrad());
  await page.getByRole("button", { name: "Continue ›" }).click();
  await page.evaluate(() => { Math.random = () => 0; });
  await page.locator("#csb .chest").first().click({ force: true });
  await page.clock.runFor(1000);
  await expect(page.locator("#cs")).not.toHaveClass(/leg/);
  await expect(page.locator("#csb .rar")).toHaveText("COMMON!");
  await page.evaluate(() => askGrad());
  await page.clock.runFor(2600);
  await expect(page.locator("#csb .cstitle")).toContainText("reached Level 10!");
  await expect(page.locator("#csb .rar, #csn")).toHaveCount(0);
});

test("restarting graduation clears legendary effects and ignores old reveal timers", async ({ page }) => {
  await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
  await continueLocally(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const now = Date.now();
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now + 1000);
  await page.evaluate(() => { Math.random = () => 0.999999; askGrad(); });
  await page.getByRole("button", { name: "Continue ›" }).click();
  await page.locator("#csb .chest").first().click({ force: true });
  await page.clock.runFor(1000);
  await expect(page.locator("#cs")).toHaveClass("cs show leg flash");
  await page.evaluate(() => askGrad());
  await expect(page.locator("#cs")).toHaveClass("cs show");
  await page.clock.runFor(2600);
  await expect(page.locator("#csb .cstitle")).toContainText("reached Level 10!");
  await expect(page.locator("#csb .rar, #csn")).toHaveCount(0);
  await page.getByRole("button", { name: "Not yet" }).click();
  await expect(page.locator("#cs")).toHaveClass("cs");
});

for (const elapsed of [0, 1000]) {
  test(`closing graduation cancels pending chest reveals after ${elapsed}ms`, async ({ page }) => {
    await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
    await continueLocally(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    const now = Date.now();
    await page.clock.install({ time: now });
    await page.clock.pauseAt(now + 1000);
    await page.evaluate(() => { Math.random = () => 0; askGrad(); });
    await page.getByRole("button", { name: "Continue ›" }).click();
    await page.locator("#csb .chest").first().click({ force: true });
    if (elapsed) await page.clock.runFor(elapsed);
    await expect(page.locator("#csb .cw.open")).toHaveCount(elapsed ? 1 : 0);
    await page.evaluate(() => DailyWalkReact.closeGraduation());
    await page.clock.runFor(3000);
    await expect(page.locator("#cs")).not.toHaveClass(/show/);
    await expect(page.locator("#csb .cw.open")).toHaveCount(elapsed ? 1 : 0);
    await expect(page.locator("#csn")).toHaveCount(0);
    await page.evaluate(() => askGrad());
    await expect(page.locator("#csb .cstitle")).toContainText("reached Level 10!");
  });
}

test("restarting graduation clears the name draft and blank names default to Buddy", async ({ page }) => {
  await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
  await continueLocally(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const now = Date.now();
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now + 1000);
  await page.evaluate(() => { Math.random = () => 0; askGrad(); });
  await page.getByRole("button", { name: "Continue ›" }).click();
  await page.locator("#csb .chest").first().click({ force: true });
  await page.clock.runFor(2500);
  await page.locator("#csn").fill("Discarded name");

  await page.evaluate(() => askGrad());
  await page.getByRole("button", { name: "Continue ›" }).click();
  await page.locator("#csb .chest").first().click({ force: true });
  await page.clock.runFor(2500);
  await expect(page.locator("#csn")).toHaveValue("");
  await page.locator("#csn").fill("   ");
  await page.locator("#csb .csf button").click();
  await expect(page.locator("#cs")).toHaveClass("cs");
  expect(await page.evaluate(() => S.p.buddy)).toBe("Buddy");
  await page.reload();
  await continueLocally(page);
  expect(await page.evaluate(() => S.p.buddy)).toBe("Buddy");
});

test("town and planet unlocks follow completion progress", async ({ page }) => {
  await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
  await continueLocally(page);
  const progress = await page.evaluate(() => {
    S.nb.cur = "meadow";
    S.nb.view = "meadow";
    S.nb.planet = "earth";
    S.nb.pcel = {};
    S.nb.xp = { meadow: 55 };
    const before = {
      home: nbState("meadow"),
      nextTown: nbState("seaside"),
      marsUnlocked: planetUnlocked("mars"),
    };
    S.nb.xp.meadow = MAXAT;
    const afterTown = nbState("seaside");
    for (const id of planetNbs("earth")) S.nb.xp[id] = MAXAT;
    return {
      before,
      afterTown,
      marsUnlocked: planetUnlocked("mars"),
      nextPlanet: nextPlanet(),
    };
  });
  expect(progress).toEqual({
    before: { home: "cur", nextTown: "locked", marsUnlocked: false },
    afterTown: "avail",
    marsUnlocked: true,
    nextPlanet: "mars",
  });
  await page.locator('button[data-p="t"]').evaluate((button) => button.click());
  await expect(page.locator("#pg-t")).toBeVisible();
  await expect(page.locator("#tc3")).toHaveText("3000");
  await expect(page.locator("#ncard")).toBeVisible();
});

test("React town completion card tracks the viewed town and opens the map", async ({ page }) => {
  await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
  await continueLocally(page);
  await page.evaluate(() => {
    S.nb.cur = "meadow";
    S.nb.view = "meadow";
    S.nb.xp.meadow = MAXAT - 1;
    go("t");
  });
  await expect(page.locator("#app-shell")).toHaveAttribute("data-react-root", "");
  await expect(page.locator("#ncard")).toBeHidden();
  const rewards = await page.evaluate(() => {
    S.nb.xp.meadow = MAXAT;
    townInfo();
    return townRewardNames("meadow");
  });
  await expect(page.locator("#ncard")).toBeVisible();
  await expect(page.locator("#nct")).toContainText(rewards);
  await page.locator("#nbtn").evaluate((button) => button.click());
  await expect(page.locator("#gl")).toBeVisible();
  await page.locator("#glx").evaluate((button) => button.click());
  await page.evaluate(() => {
    S.nb.xp.meadow = MAXAT - 1;
    townInfo();
  });
  await expect(page.locator("#ncard")).toBeHidden();
});

test("React World status preserves progress and restarts animated counters safely", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.clock.install({ time: new Date(2026, 0, 1, 12) });
  await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
  await continueLocally(page);
  const expected = await page.evaluate(() => {
    S.nb.cur = "meadow";
    S.nb.xp.meadow = 55;
    S.vday = today();
    go("t");
    townStop();
    return {
      name: NB.meadow.n,
      region: WORLD_REGIONS[NB.meadow.pl || "earth"] + " · " + NB.meadow.d,
      next: BLD.find((building) => 55 < building.at).n,
      percent: 55 / MAXAT * 100,
      people: townCast().length,
    };
  });
  await expect(page.locator("#app-shell")).toHaveAttribute("data-react-root", "");
  await expect(page.locator("#tnb")).toHaveText(expected.name);
  await expect(page.locator("#tsub")).toHaveText(expected.region);
  await expect(page.locator("#tnx")).toContainText(`Next: ${expected.next}`);
  await expect(page.locator("#tlv")).toHaveText(`${Math.floor(expected.percent)}% helped`);
  expect(await page.locator("#tbar").evaluate((element) => parseFloat(element.style.width)))
    .toBeCloseTo(expected.percent, 4);
  await expect(page.locator("#town-stats svg")).toHaveCount(3);

  await page.clock.runFor(120);
  const intermediate = Number(await page.locator("#tc3").textContent());
  expect(intermediate).toBeGreaterThan(0);
  expect(intermediate).toBeLessThan(55);
  await page.evaluate(() => {
    window.townStatusNodes = ["world-status", "scene", "tsvg", "walkers", "town-stats", "tc3"]
      .map((id) => document.getElementById(id));
    tickClock();
    renderWorldActions();
    go("h");
    go("l");
  });
  await page.clock.runFor(80);
  expect(Number(await page.locator("#tc3").textContent())).toBeGreaterThan(intermediate);
  expect(await page.evaluate(() => window.townStatusNodes.every((node) =>
    node === document.getElementById(node.id)))).toBe(true);
  await page.evaluate(() => { go("t"); townStop(); });
  await expect(page.locator("#tc3")).toHaveText("0");
  await page.evaluate(() => {
    S.nb.xp.meadow = 0;
    townInfo();
  });
  await page.clock.runFor(800);
  await expect(page.locator("#tc3")).toHaveText("0");
  await expect(page.locator("#tc2")).toHaveText(String(expected.people));

  await page.evaluate(() => {
    S.nb.xp.meadow = MAXAT + 100;
    townInfo();
  });
  await expect(page.locator("#tlv")).toHaveText("100% helped");
  await expect(page.locator("#tbar")).toHaveAttribute("style", "width: 100%;");
  await expect(page.locator("#tnx")).toContainText("Town helped! Gear earned:");
  await page.clock.runFor(800);
  await expect(page.locator("#tc3")).toHaveText("3000");
  expect(errors).toEqual([]);
});

test("React World action cards keep their actions and refresh people counts", async ({ page }) => {
  await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
  await continueLocally(page);
  await page.evaluate(() => go("t"));
  await expect(page.locator("#app-shell")).toHaveAttribute("data-react-root", "");
  await expect(page.locator("#world-actions .card2 svg")).toHaveCount(4);
  await page.locator("#ixbtn").focus();
  await page.evaluate(() => {
    window.worldIndexButton = document.getElementById("ixbtn");
    S.peopleMet = [];
    fillIndex();
  });
  await expect(page.locator("#ixsub")).toHaveText("0 people met");
  await expect(page.locator("#ixbtn")).toBeFocused();
  expect(await page.evaluate(() => window.worldIndexButton === document.getElementById("ixbtn"))).toBe(true);
  await page.keyboard.press("Enter");
  await expect(page.locator("#ix")).toHaveClass(/show/);
  await page.locator("#ix .sheet button").first().click();
  await page.locator("#sbtn").click();
  await expect(page.locator("#sm")).toHaveClass(/show/);
  await page.locator("#sdone").click();
  await page.locator("#wbtn").click();
  await expect(page.locator("#gl")).toHaveClass(/show/);
});

test("World cards stay mounted and preserve focus across independent updates", async ({ page }) => {
  await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
  await continueLocally(page);
  await page.evaluate(() => {
    S.nb.cur = "meadow";
    S.nb.view = "meadow";
    S.nb.xp.meadow = MAXAT;
    S.vday = today();
    go("t");
    townStop();
    window.worldCards = ["world-actions", "town-completion", "wbtn", "nbtn"]
      .map((id) => document.getElementById(id));
    document.getElementById("wbtn").classList.add("tour-highlight");
  });
  const world = page.locator("#wbtn");
  const next = page.locator("#nbtn");
  await world.focus();
  await page.evaluate(() => {
    DailyWalkReact.renderTownCompletion({
      completed: true, rewards: townRewardNames("meadow"), onChooseNext: openWorld,
    });
    tickClock();
  });
  await expect(world).toBeFocused();
  await expect(world).toHaveClass(/tour-highlight/);
  await next.focus();
  await page.evaluate(() => renderWorldActions());
  await expect(next).toBeFocused();
  await page.evaluate(() => { go("h"); go("t"); townStop(); });
  await expect(world).toHaveClass(/tour-highlight/);
  expect(await page.evaluate(() => window.worldCards.every((node) =>
    node === document.getElementById(node.id)))).toBe(true);
});

test("React buddy modal shells open and dismiss through controls and backdrop", async ({ page }) => {
  await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
  await continueLocally(page);
  await page.evaluate(() => { go("t"); townStop(); });
  await expect(page.locator("#app-shell > #bm")).toHaveCount(1);
  await expect(page.locator("#app-shell > #sm")).toHaveCount(1);
  await page.locator("#sbtn").click();
  await expect(page.getByRole("dialog", { name: "Buddy stats" })).toBeVisible();
  expect(await page.evaluate(() => DailyWalkReact.isBuddyStatsOpen())).toBe(true);
  await page.getByRole("dialog", { name: "Buddy stats" }).locator(".grab").click();
  await expect(page.locator("#sm")).toHaveClass(/show/);
  await page.locator("#sdone").click();
  expect(await page.evaluate(() => DailyWalkReact.isBuddyStatsOpen())).toBe(false);
  await page.evaluate(() => openBuddyModal(TW.ws[0], "b"));
  await expect(page.getByRole("dialog", { name: "Buddy details" })).toBeVisible();
  await page.locator("#bdone").click();
  await expect(page.locator("#bm")).not.toHaveClass(/show/);
  await page.evaluate(() => {
    openBuddyModal(TW.ws[0], "b");
    document.getElementById("bm").click();
  });
  await expect(page.locator("#bm")).not.toHaveClass(/show/);
});

test("buddy dialog visibility follows the store without remounting or changing game data", async ({ page }) => {
  await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
  await continueLocally(page);
  const before = await page.evaluate(() => {
    window.buddyDialogs = ["bm", "sm"].map((id) => document.getElementById(id));
    const saved = JSON.stringify(S);
    DailyWalkReact.setBuddyModalOpen(true);
    DailyWalkReact.setBuddyStatsOpen(true);
    return saved;
  });
  await expect(page.locator("#bm")).toHaveClass(/show/);
  await expect(page.locator("#sm")).toHaveClass(/show/);
  await page.evaluate(() => DailyWalkReact.setBuddyModalOpen(false));
  await expect(page.locator("#bm")).not.toHaveClass(/show/);
  await expect(page.locator("#sm")).toHaveClass(/show/);
  await page.locator("#sm").evaluate((element) => element.click());
  await expect(page.locator("#sm")).not.toHaveClass(/show/);
  expect(await page.evaluate(() => ({
    stable: window.buddyDialogs.every((node) => node === document.getElementById(node.id)),
    statsOpen: DailyWalkReact.isBuddyStatsOpen(),
    saved: JSON.stringify(S),
  }))).toEqual({ stable: true, statsOpen: false, saved: before });
});

test("buddy dialogs retain their controls and focus across app and content updates", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
  await continueLocally(page);
  await page.evaluate(() => {
    S.vday = today();
    go("t");
    townStop();
    openBuddyModal({ k: "me", n: "Pal", p: { ...S.p, pet: "puppy" } }, "b");
    window.dialogNodes = ["bbody", "bsl-p", "bdone"].map((id) => document.getElementById(id));
  });
  await expect(page.locator("#bbody")).not.toHaveAttribute("data-react-root", "");
  await page.locator("#bsl-p").click();
  await expect(page.locator("#bsl-p")).toBeFocused();
  await expect(page.locator("#bbody")).toContainText("Unlock Streak");
  await page.evaluate(() => {
    tickClock();
    renderGlobeFrame();
    go("l");
    go("t");
    townStop();
    renderBuddyModal();
  });
  await expect(page.locator("#bm")).toHaveClass(/show/);
  await expect(page.locator("#bsl-p")).toBeFocused();
  await expect(page.locator("#bbody")).toContainText("Unlock Streak");
  expect(await page.evaluate(() => window.dialogNodes.every((node) =>
    node === document.getElementById(node.id)))).toBe(true);
  await page.locator("#bdone").click();
  await page.evaluate(() => { S.res = []; });
  await page.locator("#sbtn").click();
  await expect(page.locator("#buddy-stats")).not.toHaveAttribute("data-react-root", "");
  await page.locator("#sdone").focus();
  const stable = await page.evaluate(() => {
    const body = document.getElementById("buddy-stats");
    const done = document.getElementById("sdone");
    S.bs.clicks = 9;
    fillStats();
    tickClock();
    return body === document.getElementById("buddy-stats") &&
      done === document.activeElement && document.getElementById("sm").classList.contains("show");
  });
  expect(stable).toBe(true);
  await expect(page.locator("#ssum")).toContainText("9 taps");
  await page.keyboard.press("Enter");
  await expect(page.locator("#sm")).not.toHaveClass(/show/);
  expect(errors).toEqual([]);
});

test("the React local daily verse refreshes with the date and opens its Bible passage", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.context().route("https://www.bible.com/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<title>YouVersion test</title>" }));
  await page.clock.setFixedTime(new Date(2026, 0, 1, 12));
  await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
  await continueLocally(page);
  await expect(page.locator("#app-shell")).toHaveAttribute("data-react-root", "");
  await page.evaluate(() => {
    S.vday = today();
    go("t");
    townStop();
  });
  const verse = await page.evaluate(() => vOfDay());
  await expect(page.locator("#vtx")).toHaveText(`“${verse.t}”`);
  await expect(page.locator("#vref")).toHaveText(`— ${verse.r}`);
  await expect(page.locator("#verse-source")).toHaveText("YouVersion not configured · Showing a local verse");
  await expect(page.locator("#vcard .vh svg")).toHaveCount(1);
  await expect(page.locator("#vcard")).toHaveAttribute("href", verse.href);
  const opened = page.waitForEvent("popup");
  await page.locator("#vcard").click();
  const biblePage = await opened;
  await expect(biblePage).toHaveURL(verse.href);
  await biblePage.close();

  await page.clock.setFixedTime(new Date(2026, 0, 2, 12));
  await page.evaluate(() => {
    S.vday = today();
    go("h");
    go("t");
    townStop();
  });
  const nextVerse = await page.evaluate(() => vOfDay());
  expect(nextVerse).not.toEqual(verse);
  await expect(page.locator("#vtx")).toHaveText(`“${nextVerse.t}”`);
  await expect(page.locator("#vref")).toHaveText(`— ${nextVerse.r}`);
  await expect(page.locator("#vcard")).toHaveAttribute("href", nextVerse.href);
  await page.locator("#vcard").focus();
  const keyboardOpened = page.waitForEvent("popup");
  await page.keyboard.press("Enter");
  const nextBiblePage = await keyboardOpened;
  await expect(nextBiblePage).toHaveURL(nextVerse.href);
  await nextBiblePage.close();
  expect(errors).toEqual([]);
});

async function mockYouVersion(page, options = {}) {
  await page.addInitScript(() => {
    window.DailyWalkYouVersionAppKey = "test-browser-app-key";
  });
  const requests = [];
  await page.route("https://api.youversion.com/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    requests.push({ path: url.pathname, format: url.searchParams.get("format"),
      key: request.headers()["x-yvp-app-key"] });
    if (options.fail?.()) {
      await route.fulfill({ status: 403, json: { message: "Not licensed" } });
    } else if (url.pathname.includes("verse-of-the-days")) {
      const day = Number(url.pathname.split("/").pop());
      await route.fulfill({ json: { day, passage_id: day % 2 ? "JHN.3.16" : "PSA.23.1" } });
    } else if (url.pathname.includes("/passages/")) {
      const id = url.pathname.split("/").pop();
      await route.fulfill({ json: { id, content: `Test passage ${id}`,
        reference: id === "JHN.3.16" ? "John 3:16" : "Psalm 23:1" } });
    } else {
      await route.fulfill({ json: {
        id: options.versionId ?? 111, abbreviation: "NIV11", localized_abbreviation: "NIV",
        title: "New International Version", localized_title: "New International Version",
        language_tag: "en", books: ["JHN", "PSA"],
        youversion_deep_link: "https://www.bible.com/versions/111",
        copyright: options.noAttribution ? "" : "Test NIV attribution",
      } });
    }
  });
  return requests;
}

test("YouVersion NIV links to the app and caches by local date for automatic traveler speech", async ({ page }) => {
  const requests = await mockYouVersion(page);
  await page.context().route("https://www.bible.com/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<title>YouVersion test</title>" }));
  await page.clock.setFixedTime(new Date(2028, 1, 29, 12));
  await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
  await continueLocally(page);
  await page.evaluate(() => { S.vday = today(); go("t"); townStop(); });
  await expect(page.locator("#vtx")).toHaveText("“Test passage PSA.23.1”");
  await expect(page.locator("#vref")).toHaveText("— Psalm 23:1 (NIV)");
  await expect(page.locator("#verse-attribution")).toHaveText("Test NIV attribution");
  await expect(page.locator("#verse-source")).toHaveText("From YouVersion");
  await page.locator("#vcard").focus();
  await page.evaluate(() => {
    window.verseNodes = ["daily-verse", "vcard", "town-completion", "gcard", "verse-notices", "verse-attribution"]
      .map((id) => document.getElementById(id));
    tickClock();
    renderWorldActions();
    renderDailyVerse();
  });
  await expect(page.locator("#vcard")).toBeFocused();
  expect(await page.evaluate(() => window.verseNodes.every((node) =>
    node === document.getElementById(node.id)))).toBe(true);
  expect(requests.map((r) => r.path)).toContain("/v1/verse-of-the-days/60");
  expect(requests.every((r) => r.key === "test-browser-app-key")).toBe(true);
  expect(requests.find((r) => r.path.includes("/passages/")).format).toBe("text");
  await expect(page.locator("#vcard")).toHaveAttribute("href", "https://www.bible.com/bible/111/PSA.23.1.NIV");
  const opened = page.waitForEvent("popup");
  await page.locator("#vcard").click();
  const biblePage = await opened;
  await expect(biblePage).toHaveURL("https://www.bible.com/bible/111/PSA.23.1.NIV");
  await biblePage.close();
  await page.evaluate(() => { S.vday = ""; go("h"); go("t"); });
  await expect.poll(() => page.evaluate(() => TW.ws[0].say.textContent))
    .toContain("Test passage PSA.23.1");
  await page.evaluate(() => townStop());
  const count = requests.length;
  await page.evaluate(() => { go("h"); go("t"); townStop(); });
  await expect(page.locator("#vtx")).toHaveText("“Test passage PSA.23.1”");
  expect(requests).toHaveLength(count);
  expect(await page.evaluate(() => window.verseNodes.every((node) =>
    node === document.getElementById(node.id)))).toBe(true);

  await page.clock.setFixedTime(new Date(2028, 2, 1, 12));
  await page.evaluate(() => { S.vday = today(); go("h"); go("t"); townStop(); });
  await expect(page.locator("#vtx")).toHaveText("“Test passage JHN.3.16”");
  expect(requests.map((r) => r.path)).toContain("/v1/verse-of-the-days/61");
  await expect(page.locator("#vcard")).toHaveAttribute("href", "https://www.bible.com/bible/111/JHN.3.16.NIV");
  await page.locator("#vcard").focus();
  const keyboardOpened = page.waitForEvent("popup");
  await page.keyboard.press("Enter");
  const nextBiblePage = await keyboardOpened;
  await expect(nextBiblePage).toHaveURL("https://www.bible.com/bible/111/JHN.3.16.NIV");
  await nextBiblePage.close();
});

test("YouVersion errors show the local fallback and can be retried", async ({ page }) => {
  let failed = true;
  const requests = await mockYouVersion(page, { fail: () => failed });
  await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
  await continueLocally(page);
  await page.evaluate(() => { S.vday = today(); go("t"); townStop(); });
  await expect(page.locator("#verse-source")).toHaveText("YouVersion unavailable · Showing a local verse");
  const fallback = await page.evaluate(() => localVOfDay());
  await expect(page.locator("#vtx")).toHaveText(`“${fallback.t}”`);
  await expect(page.locator("#verse-attribution")).toHaveCount(0);
  const count = requests.length;
  await page.reload();
  await continueLocally(page);
  await page.evaluate(() => { S.vday = today(); go("t"); townStop(); });
  await expect(page.locator("#verse-source")).toHaveText("YouVersion unavailable · Showing a local verse");
  expect(requests.length).toBeGreaterThan(count);
  failed = false;
  await page.getByRole("button", { name: "Retry YouVersion" }).click();
  await expect(page.locator("#verse-source")).toHaveText("From YouVersion");
  await expect(page.locator("#verse-attribution")).toHaveText("Test NIV attribution");
  await expect(page.getByRole("button", { name: "Retry YouVersion" })).toHaveCount(0);
});

test("YouVersion session cache makes no API calls after refresh and loads a new local date", async ({ page }) => {
  const requests = await mockYouVersion(page);
  await page.clock.setFixedTime(new Date(2028, 1, 29, 12));
  await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
  await continueLocally(page);
  await page.evaluate(() => { S.vday = today(); go("t"); townStop(); });
  await expect(page.locator("#vtx")).toHaveText("“Test passage PSA.23.1”");
  await expect.poll(() => page.evaluate(() =>
    JSON.parse(sessionStorage.getItem("dailywalk:youversion-daily-verse:v1"))?.clientState.queries.length))
    .toBe(1);
  expect(requests).toHaveLength(3);
  await page.evaluate(() => { S.vday = ""; save(); });

  await page.reload();
  await continueLocally(page);
  await page.evaluate(() => go("t"));
  await expect(page.locator("#verse-source")).toHaveText("From YouVersion");
  await expect(page.locator("#verse-attribution")).toHaveText("Test NIV attribution");
  await expect(page.locator("#vcard")).toHaveAttribute("href", "https://www.bible.com/bible/111/PSA.23.1.NIV");
  await expect.poll(() => page.evaluate(() => TW.ws[0].say.textContent)).toContain("Test passage PSA.23.1");
  await page.evaluate(() => townStop());
  expect(requests).toHaveLength(3);

  await page.clock.setFixedTime(new Date(2028, 2, 1, 12));
  await page.reload();
  await continueLocally(page);
  await page.evaluate(() => { S.vday = today(); go("t"); townStop(); });
  await expect(page.locator("#vtx")).toHaveText("“Test passage JHN.3.16”");
  expect(requests).toHaveLength(6);
  expect(requests.map((request) => request.path)).toContain("/v1/verse-of-the-days/61");
});

for (const invalidCache of ["expired", "malformed", "missing attribution"]) {
test(`YouVersion discards ${invalidCache} session cache and persists a fresh result`, async ({ page }) => {
  const requests = await mockYouVersion(page);
  await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
  await continueLocally(page);
  await expect(page.locator("#verse-source")).toHaveText("From YouVersion");
  await expect.poll(() => page.evaluate(() =>
    JSON.parse(sessionStorage.getItem("dailywalk:youversion-daily-verse:v1"))?.clientState.queries.length))
    .toBe(1);
  await page.evaluate((invalid) => {
    const key = "dailywalk:youversion-daily-verse:v1";
    const cached = JSON.parse(sessionStorage.getItem(key));
    if (invalid === "expired") cached.timestamp = Date.now() - 24 * 60 * 60 * 1000 - 1;
    if (invalid === "missing attribution") delete cached.clientState.queries[0].state.data.attribution;
    sessionStorage.setItem(key, invalid === "malformed" ? "not JSON" : JSON.stringify(cached));
  }, invalidCache);
  const count = requests.length;
  await page.reload();
  await continueLocally(page);
  await expect(page.locator("#verse-source")).toHaveText("From YouVersion");
  await expect(page.locator("#verse-attribution")).toHaveText("Test NIV attribution");
  expect(requests).toHaveLength(count + 3);
  await expect.poll(() => page.evaluate(() =>
    JSON.parse(sessionStorage.getItem("dailywalk:youversion-daily-verse:v1"))?.clientState.queries[0]?.state.data.attribution))
    .toBe("Test NIV attribution");
  await page.reload();
  await continueLocally(page);
  await expect(page.locator("#verse-source")).toHaveText("From YouVersion");
  expect(requests).toHaveLength(count + 3);
});
}

test("YouVersion storage failures are reported while keeping the fetched verse usable", async ({ page }) => {
  const requests = await mockYouVersion(page);
  const warnings = [];
  page.on("console", (message) => {
    if (message.type() === "warning") warnings.push(message.text());
  });
  await page.addInitScript(() => {
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "dailywalk:youversion-daily-verse:v1") throw new DOMException("Storage full", "QuotaExceededError");
      return setItem.call(this, key, value);
    };
  });
  await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
  await continueLocally(page);
  await expect(page.locator("#verse-source")).toHaveText("From YouVersion");
  await expect.poll(() => warnings.some((warning) => warning.includes("Could not save daily verse session cache"))).toBe(true);
  await page.evaluate(() => { S.vday = today(); go("t"); townStop(); });
  await expect(page.locator("#verse-attribution")).toHaveText("Test NIV attribution");
  expect(requests).toHaveLength(3);
});

test("YouVersion notices use a smaller footer below World content on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockYouVersion(page);
  await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
  await continueLocally(page);
  await page.evaluate(() => {
    S.nb.xp[S.nb.cur] = MAXAT;
    S.vday = today();
    go("t");
    townStop();
  });
  const footer = page.locator("#verse-notices");
  await expect(footer.locator("#verse-source")).toHaveText("From YouVersion");
  await expect(footer.locator("#verse-attribution")).toHaveText("Test NIV attribution");
  await expect(page.locator("#daily-verse #verse-source")).toHaveCount(0);
  await footer.scrollIntoViewIfNeeded();
  const layout = await page.evaluate(() => {
    const footer = document.getElementById("verse-notices");
    return {
      footerFont: parseFloat(getComputedStyle(footer).fontSize),
      verseFont: parseFloat(getComputedStyle(document.getElementById("vtx")).fontSize),
      footerTop: footer.getBoundingClientRect().top,
      footerBottom: footer.getBoundingClientRect().bottom,
      progressBottom: document.getElementById("ncard").getBoundingClientRect().bottom,
      navTop: document.getElementById("nav").getBoundingClientRect().top,
    };
  });
  expect(layout.footerFont).toBeLessThan(layout.verseFont);
  expect(layout.footerTop).toBeGreaterThan(layout.progressBottom);
  expect(layout.footerBottom).toBeLessThanOrEqual(layout.navTop);
});

test("YouVersion text is not displayed without copyright attribution", async ({ page }) => {
  await mockYouVersion(page, { noAttribution: true });
  await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
  await continueLocally(page);
  await page.evaluate(() => { S.vday = today(); go("t"); townStop(); });
  await expect(page.locator("#verse-source")).toHaveText("YouVersion unavailable · Showing a local verse");
  await expect(page.locator("#vtx")).not.toContainText("Test passage");
});

test("YouVersion text is not displayed with another Bible version's attribution", async ({ page }) => {
  await mockYouVersion(page, { versionId: 112 });
  await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
  await continueLocally(page);
  await page.evaluate(() => { S.vday = today(); go("t"); townStop(); });
  await expect(page.locator("#verse-source")).toHaveText("YouVersion unavailable · Showing a local verse");
  await expect(page.locator("#vtx")).not.toContainText("Test passage");
  await expect(page.locator("#verse-attribution")).toHaveCount(0);
});

test("town walkers alternate their steps and respect reduced motion", async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 0, 1, 12));
  await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
  await continueLocally(page);
  const steps = await page.evaluate(() => {
    go("t");
    townStop();
    const walker = TW.ws[0].el;
    walker.classList.add("mv");
    const parts = [".bod", ".leg-l", ".leg-r", ".arm-l", ".arm-r"].map(
      (selector) => walker.querySelector(selector),
    );
    const animations = parts.map((part) => part.getAnimations()[0]);
    animations.forEach((animation) => animation.pause());
    const pose = (time) => {
      animations.forEach((animation) => { animation.currentTime = time; });
      return parts.map((part) => getComputedStyle(part).transform);
    };
    const first = pose(0);
    const middle = pose(160);
    const opposite = pose(320);
    walker.classList.remove("mv");
    const stopped = getComputedStyle(parts[1]).animationName;
    walker.classList.add("mv");
    return { first, middle, opposite, stopped };
  });
  expect(steps.first[1]).toBe(steps.first[4]);
  expect(steps.first[2]).toBe(steps.first[3]);
  expect(steps.first[1]).toBe(steps.opposite[2]);
  expect(steps.first[2]).toBe(steps.opposite[1]);
  expect(steps.first[0]).not.toBe(steps.middle[0]);
  expect(steps.first[1]).not.toBe(steps.opposite[1]);
  expect(steps.stopped).toBe("none");
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await page.locator("#walkers .w").first().evaluate((walker) =>
    [".bod", ".leg-l", ".leg-r", ".arm-l", ".arm-r"].map(
      (selector) => getComputedStyle(walker.querySelector(selector)).animationName,
    ),
  )).toEqual(["none", "none", "none", "none", "none"]);
});

test("town birds fly and flap, while reduced motion keeps them still in the sky", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
  await continueLocally(page);
  await page.evaluate(() => go("t"));
  const birds = page.locator("#town-birds .fly");
  await expect(birds).toHaveCount(3);
  const colors = await birds.evaluateAll((elements) => elements.map((bird) => ({
    body: bird.querySelector(".bird-body").getAttribute("fill"),
    belly: bird.querySelector(".bird-belly").getAttribute("fill"),
  })));
  expect(new Set(colors.map((bird) => bird.body)).size).toBe(3);
  expect(new Set(colors.map((bird) => bird.belly)).size).toBe(1);
  const positions = await birds.evaluateAll((elements) => {
    const animations = elements.map((bird) => bird.getAnimations()[0]);
    animations.forEach((animation) => animation.pause());
    const at = (time) => {
      animations.forEach((animation) => { animation.currentTime = time; });
      return elements.map((bird) => new DOMMatrix(getComputedStyle(bird).transform).m41);
    };
    return { gap: at(20000), next: at(30000), later: at(60000) };
  });
  expect(positions.gap.every((x) => x >= 360)).toBe(true);
  expect(positions.next.filter((x) => x > -30 && x < 360)).toHaveLength(1);
  expect(positions.later.filter((x) => x > -30 && x < 360)).toHaveLength(1);
  const motion = await birds.first().evaluate((bird) => {
    const wing = bird.querySelector(".flap");
    const flight = bird.getAnimations()[0];
    const flap = wing.getAnimations()[0];
    flight.pause();
    flap.pause();
    flight.currentTime = 0;
    flap.currentTime = 0;
    const first = [getComputedStyle(bird).transform, getComputedStyle(wing).transform];
    flight.currentTime = 4000;
    flap.currentTime = 300;
    return { first, second: [getComputedStyle(bird).transform, getComputedStyle(wing).transform] };
  });
  expect(motion.first[0]).not.toBe(motion.second[0]);
  expect(motion.first[1]).not.toBe(motion.second[1]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const still = await birds.evaluateAll((elements) => elements.map((bird) => ({
    flight: getComputedStyle(bird).animationName,
    flap: getComputedStyle(bird.querySelector(".flap")).animationName,
    x: new DOMMatrix(getComputedStyle(bird).transform).m41,
    pointerEvents: getComputedStyle(bird).pointerEvents,
  })));
  expect(still).toHaveLength(3);
  for (const bird of still) {
    expect(bird.flight).toBe("none");
    expect(bird.flap).toBe("none");
    expect(bird.x).toBeGreaterThan(0);
    expect(bird.x).toBeLessThan(345);
    expect(bird.pointerEvents).toBe("none");
  }
  expect(errors).toEqual([]);
});

test("buddy stats show totals and ties, refresh while open, and preserve data", async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 0, 1, 12) });
  await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
  await continueLocally(page);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.evaluate(() => {
    S.p.buddy = "Pal 🌙 <b>";
    S.bs = { born: Date.now() - 60000, clicks: 1, tasks: 2 };
    S.res = [
      { n: "Resident ⭐", l: npcLook(0), born: Date.now() - 120000, clicks: 4, tasks: 2 },
      { n: "Other", l: npcLook(1), born: Date.now() - 180000, clicks: 4, tasks: 0 },
    ];
  });
  await page.locator("#sbtn").evaluate((button) => button.click());
  const cards = page.locator("#slist .scard");
  await expect(page.locator("#sm")).toHaveClass(/show/);
  await expect(cards).toHaveCount(3);
  await expect(page.locator("#ssum")).toContainText("3 buddies");
  await expect(page.locator("#ssum")).toContainText("4 tasks");
  await expect(page.locator("#ssum")).toContainText("9 taps");
  await expect(cards.first().locator(".sinf > b")).toContainText("<b>");
  await expect(cards.first().locator(".sinf > b .ic svg")).toHaveCount(1);
  await expect(cards.locator(".spv svg")).toHaveCount(3);
  await expect(cards.first()).toContainText("Tapped 1 time");
  await expect(cards.first()).toContainText("Most tasks");
  await expect(cards.nth(1)).toContainText("Most tasks");
  await expect(cards.nth(1)).toContainText("Most clicked");
  await expect(cards.nth(2)).toContainText("Most clicked");
  await expect(cards.first()).toContainText("1 min");

  const saved = await page.evaluate(() => {
    S.bs.clicks = 7;
    return JSON.stringify({ stats: S.bs, residents: S.res });
  });
  await page.clock.fastForward(60000);
  await expect(page.locator("#ssum")).toContainText("15 taps");
  await expect(cards.first()).toContainText("Most clicked");
  await expect(cards.nth(1)).not.toContainText("Most clicked");
  await expect(cards.first()).toContainText("2 min");
  expect(await page.evaluate(() => JSON.stringify({ stats: S.bs, residents: S.res }))).toBe(saved);
  await page.locator("#sdone").evaluate((button) => button.click());
  await expect(page.locator("#sm")).not.toHaveClass(/show/);

  await page.evaluate(() => { S.bs.clicks = 8; });
  await page.clock.fastForward(20000);
  await expect(page.locator("#ssum")).toContainText("15 taps");
  await page.locator("#sbtn").evaluate((button) => button.click());
  await expect(page.locator("#ssum")).toContainText("16 taps");
  await page.locator("#sdone").evaluate((button) => button.click());

  await page.evaluate(() => {
    S.res = [];
    S.bs.clicks = 0;
    S.bs.tasks = 0;
  });
  await page.locator("#sbtn").evaluate((button) => button.click());
  await expect(page.locator("#ssum")).toContainText("1 buddy");
  await expect(cards).toHaveCount(1);
  await expect(cards.first().locator(".hot")).toHaveCount(0);
  await page.locator("#sm").evaluate((modal) => modal.click());
  await expect(page.locator("#sm")).not.toHaveClass(/show/);
  expect(errors).toEqual([]);
});

test("buddy details switch between traveler and pet without changing their saved data", async ({ page }) => {
  await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
  await continueLocally(page);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const before = await page.evaluate(() => {
    const saved = JSON.stringify(S);
    openBuddyModal({
      k: "me", n: "Pal 🌙 <b>", p: { ...S.p, pet: "puppy" },
      ref: { born: Date.now() - 60000, clicks: 4, tasks: 3 },
    }, "b");
    return saved;
  });
  const body = page.locator("#bbody");
  await expect(page.locator("#bm")).toHaveClass(/show/);
  await expect(page.locator("#bslides")).toBeVisible();
  await expect(body.locator("h4")).toContainText("<b>");
  await expect(body.locator("h4 .ic svg")).toHaveCount(1);
  await expect(body.locator(".bstage svg")).toHaveCount(1);
  await expect(body.locator(".head-pet")).toHaveCount(0);
  await expect(body).toContainText("Traveler");
  await expect(body).toContainText("Times Tapped");
  await expect(body).toContainText("4");
  await expect(body).toContainText("Tasks Together");
  await page.locator("#bsl-p").evaluate((button) => button.click());
  await expect(page.locator("#bsl-p")).toHaveClass(/on/);
  await expect(body).toContainText("Unlock Streak");
  await expect(body).toContainText("Favorite Spot");
  await expect(body.locator(".bstage svg image")).toHaveCount(1);
  await page.locator("#bsl-b").evaluate((button) => button.click());
  await expect(body).toContainText("Traveler");
  await expect(body.locator("h4 .ic svg")).toHaveCount(1);
  expect(await page.evaluate(() => JSON.stringify(S))).toBe(before);
  await page.locator("#bdone").evaluate((button) => button.click());
  await expect(page.locator("#bm")).not.toHaveClass(/show/);

  await page.evaluate(() => openBuddyModal({
    k: "local", n: "Person", town: "meadow", p: { ...S.p, pet: "none" },
  }, "p"));
  await expect(page.locator("#bslides")).toBeHidden();
  await expect(body).toContainText("Person met");
  await expect(body).toContainText("Meadow Valley");
  await expect(body).toContainText("None");
  await page.locator("#bm").evaluate((modal) => modal.click());
  await expect(page.locator("#bm")).not.toHaveClass(/show/);
  expect(errors).toEqual([]);
});

test("resident companions follow their owners without changing player or resident saves", async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 0, 1, 12));
  await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
  await continueLocally(page);
  const before = await page.evaluate(() => {
    S.nb.cur = "meadow";
    S.p.pet = "puppy";
    S.pets = {};
    S.res = Array.from({ length: NBK.length + 1 }, (_, i) => ({
      n: "Resident " + i,
      l: { ...npcLook(i), pet: i === 0 ? "kitten" : "none" },
    }));
    S.vday = today();
    const saved = JSON.stringify({ player: S.p, pets: S.pets, residents: S.res });
    go("t");
    return {
      saved,
      companions: TW.pets.map((pet) => [pet.owner.id || "traveler", pet.id]),
      residents: TW.ws.filter((w) => w.k !== "me").length,
      headPets: document.querySelectorAll("#walkers .head-pet").length,
    };
  });
  expect(before.residents).toBe(5);
  expect(before.companions).toHaveLength(3);
  expect(before.companions).toContainEqual(["traveler", "puppy"]);
  expect(before.companions).toContainEqual(["resident:0", "kitten"]);
  expect(before.headPets).toBe(0);
  const resident = before.companions.find(([id]) => id.startsWith("town:"));
  const initialDistance = await page.evaluate((id) => {
    const pet = TW.pets.find((item) => item.owner.id === id);
    pet.owner.pause = 10;
    pet.x = pet.owner.x - 80;
    pet.y = pet.owner.y;
    return Math.abs(pet.x - pet.owner.x);
  }, resident[0]);
  await expect.poll(() => page.evaluate((id) => {
    const pet = TW.pets.find((item) => item.owner.id === id);
    return Math.abs(pet.x - pet.owner.x);
  }, resident[0])).toBeLessThan(initialDistance - 5);
  await page.locator(`.tpet[data-owner="${resident[0]}"]`).evaluate((pet) => pet.click());
  await expect(page.locator("#bbody")).toContainText("Town companion");
  await expect(page.locator("#bbody")).not.toContainText("Unlock Streak");
  await page.locator("#bsl-b").evaluate((button) => button.click());
  await expect(page.locator("#bbody")).toContainText("Person met");
  await expect(page.locator("#bbody")).toContainText("Companion");
  await page.locator("#bsl-p").evaluate((button) => button.click());
  await expect(page.locator("#bbody")).toContainText("Town companion");
  const after = await page.evaluate(() => {
    townInit();
    return {
      saved: JSON.stringify({ player: S.p, pets: S.pets, residents: S.res }),
      companions: TW.pets.map((pet) => [pet.owner.id || "traveler", pet.id]),
    };
  });
  expect(after).toEqual({ saved: before.saved, companions: before.companions });
});

test("people sleep in built homes overnight and wake in every town", async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 0, 1, 19, 59) });
  await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
  await continueLocally(page);
  await page.evaluate(() => {
    S.res = freshState("").res;
    S.nb.cur = "meadow";
    S.nb.xp.meadow = 0;
    S.vday = today();
    go("t");
    window.townSceneNodes = [document.getElementById("scene"), document.getElementById("walkers")];
  });
  await expect(page.locator("#scene")).toHaveAttribute("data-nb", "meadow");
  await expect(page.locator("#scene")).toHaveClass(/night/);
  await expect(page.locator("#scene")).not.toHaveClass(/sleeping/);
  await expect(page.locator("#walkers")).toBeVisible();
  await expect(page.locator(".sleep-z")).toHaveCount(1);
  await expect(page.locator(".sleep-z")).toBeHidden();
  await page.clock.fastForward(60_000);
  await expect(page.locator("#scene")).toHaveClass(/sleeping/);
  await expect(page.locator("#walkers")).toBeHidden();
  await expect(page.locator(".sleep-z")).toBeVisible();
  await page.evaluate(() => townInit());
  await expect(page.locator("#walkers")).toBeHidden();
  await page.evaluate(() => {
    S.nb.cur = "mars_meadow";
    S.nb.xp.mars_meadow = 270;
    townOpen();
  });
  await expect(page.locator("#scene")).toHaveAttribute("data-nb", "mars_meadow");
  await expect(page.locator("#scene")).toHaveClass(/sleeping/);
  await expect(page.locator("#scene")).not.toHaveClass(/night/);
  await expect(page.locator("#walkers")).toBeHidden();
  await expect(page.locator(".sleep-z")).toHaveCount(2);
  await expect(page.locator(".sleep-z").first()).toBeVisible();
  await page.clock.fastForward(11 * 60 * 60 * 1000);
  await expect(page.locator("#scene")).not.toHaveClass(/sleeping|night/);
  await expect(page.locator("#walkers")).toBeVisible();
  await expect(page.locator(".sleep-z").first()).toBeHidden();
  await expect(page.locator("#walkers .w")).toHaveCount(5);
  expect(await page.evaluate(() => window.townSceneNodes.every((node) =>
    node === document.getElementById(node.id)))).toBe(true);
});
