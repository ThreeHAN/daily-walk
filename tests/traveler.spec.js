const { test, expect } = require("./helpers/test");
const { continueLocally } = require("./helpers/onboarding");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

async function selectWardrobe(page, name) {
  await page.getByRole("group", { name: "Wardrobe categories" })
    .getByRole("button", { name, exact: true }).click();
}

test.beforeEach(async ({ page }) => {
  await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
  await continueLocally(page);
  await page.evaluate(() => {
    S.nb.cur = "meadow";
    S.nb.view = "meadow";
    S.nb.planet = "earth";
    S.nb.vplanet = "earth";
    S.nb.xp = { meadow: MAXAT - 10, seaside: 123 };
    S.nb.seen = {};
    S.nb.cel = {};
    S.xp = 0;
    S.p.hat = "none";
    S.aw = { d: today(), k: {} };
    S.checks[today()] = {};
    save();
    render();
  });
});

test("habits help a town and unlock travel without losing existing progress", async ({ page }) => {
  await page.locator('button[data-p="t"]').evaluate((button) => button.click());
  await page.locator("#wbtn").evaluate((button) => button.click());
  await expect(page.locator("#wc-seaside .wbt")).toBeDisabled();
  await page.evaluate(() => settle("seaside"));
  expect(await page.evaluate(() => S.nb.cur)).toBe("meadow");
  await page.locator("#glx").evaluate((button) => button.click());
  await page.locator('button[data-p="h"]').evaluate((button) => button.click());
  await page.locator('input[data-id="wake"]').evaluate((input) => input.click());
  await page.locator('button[data-p="t"]').evaluate((button) => button.click());
  await expect(page.locator("#ncard")).toBeVisible();
  await expect(page.locator("#tnx")).toContainText("Trailblazer cap");
  await page.locator("#wbtn").evaluate((button) => button.click());
  await page.locator("#wc-seaside .wbt").evaluate((button) => button.click());
  expect(await page.evaluate(() => [S.nb.cur, S.nb.xp.meadow, S.nb.xp.seaside])).toEqual(["seaside", 3000, 123]);
  await page.reload();
  await continueLocally(page);
  expect(await page.evaluate(() => [S.nb.cur, S.nb.xp.meadow, S.nb.xp.seaside])).toEqual(["seaside", 3000, 123]);
});

test("travel shows a moving natural landscape in the destination colors", async ({ page }) => {
  await page.evaluate(() => {
    S.nb.xp.meadow = MAXAT;
    settle("seaside");
  });
  const overlay = page.locator("#tv");
  const landscape = page.locator("#travel-landscape");
  await expect(overlay).toBeVisible();
  await expect(page.locator("#tvn")).toHaveText("Welcome to Seaside Harbor");
  expect(await overlay.evaluate((element) => element.style.background)).toBe(
    await page.evaluate(() => {
      const sample = document.createElement("div");
      sample.style.background = "linear-gradient(180deg," + NB.seaside.sky[0] + " 50%," + NB.seaside.sky[1] + " 50%)";
      return sample.style.background;
    }),
  );
  await expect(landscape.locator(".travel-hills")).toHaveCount(2);
  await expect(landscape.locator(".travel-trees")).toHaveCount(2);
  const scenery = await landscape.evaluate((element) => {
    const animation = element.getAnimations()[0];
    animation.pause();
    animation.currentTime = 0;
    const start = getComputedStyle(element).transform;
    animation.currentTime = 1000;
    return {
      start,
      moved: getComputedStyle(element).transform,
      hill: element.querySelector(".travel-hills").getAttribute("fill"),
      ground: element.querySelector(".travel-ground").getAttribute("fill"),
      expected: [NB.seaside.hill, NB.seaside.gr[1]],
      buildings: element.querySelectorAll("#bld, .bd").length,
    };
  });
  expect(scenery.start).not.toBe(scenery.moved);
  expect([scenery.hill, scenery.ground]).toEqual(scenery.expected);
  expect(scenery.buildings).toBe(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(landscape).toHaveCSS("animation-name", "none");
  await expect(overlay).toBeHidden();
  await expect(page.locator("#pg-t")).toBeVisible();
  expect(await page.evaluate(() => S.nb.cur)).toBe("seaside");
  await expect(page.locator("#bld .bd").first()).toBeAttached();
});

test("map and travel bridges control their React-owned overlays", async ({ page }) => {
  const map = page.locator("#gl");
  const travelOverlay = page.locator("#tv");
  await expect(map).toBeHidden();
  await expect(travelOverlay).toBeHidden();

  await page.evaluate(() => {
    DailyWalkReact.setWorldMapOpen(true);
    DailyWalkReact.renderTravelOverlay({
      name: "Test destination",
      description: "Test journey",
      background: "rgb(12, 34, 56)",
      hill: "#123456",
      ground: "#234567",
      foliage: "#345678",
      icon: icoSvg,
      iconTextParts,
    });
  });
  await expect(map).toBeVisible();
  await expect(travelOverlay).toBeVisible();
  await expect(travelOverlay).toHaveCSS("background-color", "rgb(12, 34, 56)");
  await expect(page.locator("#tvn")).toHaveText("Welcome to Test destination");
  await page.evaluate(() => {
    drawWorld();
    DailyWalkReact.setWorldMapOpen(false);
    DailyWalkReact.closeTravelOverlay();
  });
  await expect(map).toBeHidden();
  await expect(travelOverlay).toBeHidden();
  await expect(travelOverlay).toHaveCSS("background-color", "rgb(12, 34, 56)");
});

test("React travel overlay updates destinations and keeps the existing transition timing", async ({ page }) => {
  const time = Date.now();
  await page.clock.install({ time });
  await page.clock.pauseAt(time + 5000);
  await page.evaluate(() => {
    NB.seaside.d = "📖 <b>Safe harbor</b>";
    S.nb.xp.meadow = MAXAT;
    settle("seaside");
    window.travelLandscape = document.querySelector("#travel-landscape");
  });
  const overlay = page.locator("#tv");
  await expect(page.locator("#app-shell > #tv")).toHaveCount(1);
  await expect(overlay.locator(".bal svg")).toBeAttached();
  await expect(page.locator("#tvd .ic svg")).toBeAttached();
  await expect(page.locator("#tvd")).toContainText("<b>Safe harbor</b>");
  await expect(page.locator("#tvd b")).toHaveCount(0);
  const stable = await page.evaluate(() => {
    const landscape = document.querySelector("#travel-landscape");
    const animation = landscape.getAnimations()[0];
    const background = document.querySelector("#tv").style.background;
    tickClock();
    renderGlobeFrame();
    go("l");
    go("h");
    return !!animation && landscape === document.querySelector("#travel-landscape") &&
      animation === landscape.getAnimations()[0] &&
      document.querySelector("#tv").classList.contains("show") &&
      document.querySelector("#tv").style.background === background;
  });
  expect(stable).toBe(true);
  await expect(page.locator("#tvn")).toHaveText("Welcome to Seaside Harbor");
  await page.clock.fastForward(2599);
  await expect(overlay).toBeVisible();
  await page.clock.fastForward(1);
  await expect(overlay).toBeHidden();
  await expect(page.locator("#pg-t")).toBeVisible();
  expect(await page.evaluate(() => S.nb.view)).toBe("seaside");

  const next = await page.evaluate(() => {
    S.nb.xp.seaside = MAXAT;
    settle("snowy");
    return {
      stable: window.travelLandscape === document.querySelector("#travel-landscape"),
      name: NB.snowy.n,
      description: NB.snowy.d,
      hill: NB.snowy.hill,
    };
  });
  expect(next.stable).toBe(true);
  await expect(overlay).toBeVisible();
  await expect(page.locator("#tvn")).toHaveText("Welcome to " + next.name);
  await expect(page.locator("#tvd")).toHaveText(next.description);
  expect(await overlay.evaluate((element) => element.style.background)).toBe(
    await page.evaluate(() => {
      const sample = document.createElement("div");
      sample.style.background = "linear-gradient(180deg," + NB.snowy.sky[0] + " 50%," + NB.snowy.sky[1] + " 50%)";
      return sample.style.background;
    }),
  );
  await expect(page.locator("#travel-landscape .travel-hills").first()).toHaveAttribute("fill", next.hill);
  await page.clock.fastForward(2600);
  await expect(overlay).toBeHidden();
  expect(await page.evaluate(() => S.nb.view)).toBe("snowy");
});

test("every town destination uses its own building-free travel landscape", async ({ page }) => {
  const results = await page.evaluate(() => {
    const destinations = [...NBK.filter((id) => id !== S.nb.cur), S.nb.cur];
    return destinations.map((id) => {
      S.nb.xp[S.nb.cur] = MAXAT;
      settle(id);
      const landscape = document.querySelector("#travel-landscape");
      return {
        arrived: S.nb.cur === id,
        visible: document.querySelector("#tv").classList.contains("show"),
        name: document.querySelector("#tvn").textContent,
        expectedName: "Welcome to " + NB[id].n,
        colors: [
          landscape.querySelector(".travel-hills").getAttribute("fill"),
          landscape.querySelector(".travel-ground").getAttribute("fill"),
        ],
        expectedColors: [NB[id].hill, NB[id].gr[1]],
        buildings: landscape.querySelectorAll("#bld, .bd").length,
      };
    });
  });
  expect(results).toHaveLength(await page.evaluate(() => NBK.length));
  for (const result of results) {
    expect(result.arrived).toBe(true);
    expect(result.visible).toBe(true);
    expect(result.name).toBe(result.expectedName);
    expect(result.colors).toEqual(result.expectedColors);
    expect(result.buildings).toBe(0);
  }
});

test("world town cards update progress, availability, rewards, and globe selection", async ({ page }) => {
  await page.locator('button[data-p="t"]').evaluate((button) => button.click());
  await page.locator("#wbtn").evaluate((button) => button.click());
  const meadow = page.locator("#wc-meadow");
  const seaside = page.locator("#wc-seaside");
  await expect(page.locator("#glist .wc")).toHaveCount(48);
  await expect(page.locator("#glist .wc").first()).toHaveId("wc-meadow");
  await expect(meadow).toHaveClass(/cur/);
  await expect(meadow.locator(".wtg")).toHaveText("Current town");
  await expect(meadow.locator(".wbt")).toBeDisabled();
  await expect(seaside.locator(".wtg")).toHaveText("Help Meadow Valley before leaving");
  await expect(seaside.locator(".wbt")).toBeDisabled();
  await expect(seaside.locator(".wbud")).toContainText("Town reward:");
  expect(await seaside.locator(".wbar2 i").evaluate((bar) => parseFloat(bar.style.width))).toBeCloseTo(4.1);

  await page.evaluate(() => {
    S.nb.xp.meadow = MAXAT;
    S.nb.xp.snowy = MAXAT;
    drawWorld();
    drawWorld();
  });
  await expect(meadow.locator(".wtg")).toHaveText("Current town · helped");
  await expect(meadow.locator(".wbud")).toContainText("Earned:");
  await expect(seaside.locator(".wtg")).toHaveText("Ready to help");
  await expect(seaside.locator(".wbt")).toBeEnabled();
  await expect(page.locator("#wc-snowy .wtg")).toHaveText("Helped · travel here");
  expect(await meadow.locator(".wbar2 i").evaluate((bar) => bar.style.width)).toBe("100%");

  const scrolled = await page.evaluate(() => {
    const original = Element.prototype.scrollIntoView;
    let target = null;
    Element.prototype.scrollIntoView = function () { target = this.id; };
    try {
      const position = GP.seaside;
      GLB.lon = -position[0];
      GLB.lat = position[1];
      renderGlobeFrame();
      GLB.moved = false;
      document.querySelector('#gpins [data-id="seaside"]').dispatchEvent(new MouseEvent("click", { bubbles: true }));
      return target;
    } finally {
      Element.prototype.scrollIntoView = original;
    }
  });
  expect(scrolled).toBe("wc-seaside");
  await expect(seaside).toHaveClass(/sel/);
  await expect(page.locator("#glist .wc")).toHaveCount(48);
});

test("the app shell preserves the world map controls and town list across updates", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.locator('button[data-p="t"]').evaluate((button) => button.click());
  expect(await page.evaluate(() => DailyWalkReact.isWorldMapOpen())).toBe(false);
  await page.locator("#wbtn").evaluate((button) => button.click());
  expect(await page.evaluate(() => DailyWalkReact.isWorldMapOpen())).toBe(true);
  await page.evaluate(() => stopGlobe());
  await expect(page.locator("#app-shell > #gl")).toHaveCount(1);
  await expect(page.locator("#gsvg")).not.toHaveAttribute("data-react-root", "");
  await expect(page.locator("#glist")).not.toHaveAttribute("data-react-root", "");
  await expect(page.locator("#glt .ic svg")).toBeAttached();
  await page.locator("#glx").focus();
  const stable = await page.evaluate(() => {
    const overlay = document.getElementById("gl");
    overlay.scrollTop = 30;
    const scrollTop = overlay.scrollTop;
    const shell = document.querySelector("#gl .glb");
    const globe = document.querySelector("#gsvg");
    const list = document.querySelector("#glist");
    const close = document.querySelector("#glx");
    const town = document.querySelector("#wc-seaside");
    const pin = document.querySelector('#gpins [data-id="meadow"]');
    GLB.lon += 0.1;
    renderGlobeFrame();
    const frameStable = town === document.querySelector("#wc-seaside") &&
      !!pin && pin === document.querySelector('#gpins [data-id="meadow"]');
    tickClock();
    go("l");
    go("t");
    S.nb.xp.meadow = MAXAT;
    drawWorld();
    return {
      overlay: overlay === document.getElementById("gl") &&
        overlay.classList.contains("show") && overlay.scrollTop === scrollTop,
      shell: shell === document.querySelector("#gl .glb"),
      globe: globe === document.querySelector("#gsvg"),
      list: list === document.querySelector("#glist"),
      town: town === document.querySelector("#wc-seaside"),
      frameStable,
      focus: close === document.activeElement,
    };
  });
  expect(stable).toEqual({ overlay: true, shell: true, globe: true, list: true, town: true, frameStable: true, focus: true });
  await expect(page.locator("#glh")).toHaveText("Drag side to side to spin · 1 of 48 towns helped");
  await expect(page.locator("#wc-seaside .wbt")).toBeEnabled();
  await page.keyboard.press("Enter");
  await expect(page.locator("#gl")).not.toHaveClass(/show/);
  expect(await page.evaluate(() => DailyWalkReact.isWorldMapOpen())).toBe(false);
  expect(await page.evaluate(() => GLB.raf)).toBe(0);
  await page.locator("#wbtn").evaluate((button) => button.click());
  expect(await page.evaluate(() => DailyWalkReact.isWorldMapOpen())).toBe(true);
  await expect(page.locator("#wc-seaside .wbt")).toBeEnabled();
  await expect(page.locator("#glh")).toContainText("1 of 48 towns helped");
  expect(errors).toEqual([]);
});

test("town gear unlocks from saved town progress and equips at any level", async ({ page }) => {
  await page.evaluate(() => { S.p.ex.scarf = false; });
  await page.locator("#prof").evaluate((button) => button.click());
  await page.locator("#go-wd").evaluate((button) => button.click());
  const cap = page.locator("#wbody button").filter({ hasText: "Trailblazer cap" });
  const scarf = page.locator("#wbody button").filter({ hasText: "Frostwind scarf" });
  await expect(cap).toBeEnabled();
  await expect(scarf).toBeDisabled();
  await page.evaluate(() => {
    S.nb.xp.meadow = MAXAT;
    S.nb.xp.mars_snowy = MAXAT;
    S.p.ex.scarf = false;
    save();
    buildWd();
  });
  await expect(cap).toBeEnabled();
  await cap.evaluate((button) => button.click());
  expect(await page.evaluate(() => S.p.hat)).toBe("cap");
  await expect(cap).toHaveAttribute("aria-pressed", "true");
  await cap.evaluate((button) => button.click());
  expect(await page.evaluate(() => S.p.hat)).toBe("none");
  await cap.evaluate((button) => button.click());
  await page.getByRole("group", { name: "Wardrobe categories" }).getByRole("button", { name: "Accessories" }).click();
  await expect(scarf).toBeEnabled();
  await scarf.evaluate((button) => button.click());
  await page.reload();
  await continueLocally(page);
  expect(
    await page.evaluate(() => [
      S.p.hat,
      S.p.ex.scarf,
      gearEarned(TOWN_GEAR.meadow),
      lockLv("ex", "scarf"),
    ]),
  ).toEqual(["cap", true, true, 0]);
});

test("wardrobe items fill rows within each clothing category", async ({ page }) => {
  await page.locator("#prof").evaluate((button) => button.click());
  await page.locator("#go-wd").evaluate((button) => button.click());

  async function expectFilledRows(grid) {
    const positions = await grid.locator(".pcard").evaluateAll((cards) =>
      cards.map((card) => {
        const { x, y } = card.getBoundingClientRect();
        return { x, y };
      }),
    );
    expect(positions.length).toBeGreaterThan(2);
    for (let i = 0; i + 1 < positions.length; i += 2) {
      expect(Math.abs(positions[i].y - positions[i + 1].y)).toBeLessThan(1);
      expect(positions[i + 1].x).toBeGreaterThan(positions[i].x);
    }
    expect(positions[2].y).toBeGreaterThan(positions[0].y);
  }

  for (const width of [320, 1000]) {
    await page.setViewportSize({ width, height: 720 });
    await selectWardrobe(page, "Hats");
    for (const name of ["Hats", "Pants", "Shoes"]) {
      await page.getByRole("group", { name: "Wardrobe categories" }).getByRole("button", { name, exact: true }).click();
      const group = page.locator(".wardrobe-gear-group").filter({ has: page.getByRole("heading", { name, exact: true }) });
      await expect(group.locator(".pgrid")).toHaveCount(1);
      await expectFilledRows(group.locator(".pgrid"));
    }

    await selectWardrobe(page, "Pants");
    await page.getByRole("button", { name: /Wayfarer pants/ }).evaluate((button) => button.click());
    await expect(page.locator('#wbody [data-k="Pants color"]')).toBeVisible();
    await expectFilledRows(page.locator(".wardrobe-gear-group:visible .pgrid"));
    await selectWardrobe(page, "Shoes");
    await expectFilledRows(page.locator(".wardrobe-gear-group:visible .pgrid"));
  }
});

test("town gear groups clothing and unlocks distinct pants and boots alongside old rewards", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.evaluate(() => {
    S.tutorialDone = true;
    S.p.pants = "none";
    S.p.shoes = "none";
    save();
  });
  if (await page.locator("#sp").isVisible()) await page.locator("#spgo").click();
  await page.locator("#prof").click();
  await page.locator("#go-wd").click();
  await expect(page.getByRole("combobox", { name: "Wardrobe category" })).toHaveCount(0);
  await expect(page.locator("#wbody .wardrobe-gear-group h4"))
    .toHaveText(["Hats", "Tops", "Pants", "Shoes", "Accessories"]);
  expect(await page.evaluate(() => {
    const sheet = document.querySelector("#pm .sheet");
    return sheet.scrollWidth <= sheet.clientWidth;
  })).toBe(true);
  const pants = page.locator("#wbody .wardrobe-gear-group").filter({ has: page.getByText("Pants", { exact: true }) });
  const shoes = page.locator("#wbody .wardrobe-gear-group").filter({ has: page.getByText("Shoes", { exact: true }) });
  const hats = page.locator("#wbody .wardrobe-gear-group").filter({ has: page.getByText("Hats", { exact: true }) });
  const tops = page.locator("#wbody .wardrobe-gear-group").filter({ has: page.getByText("Tops", { exact: true }) });
  await expect(hats.locator(".chip")).toHaveCount(0);
  await expect(hats.getByRole("button", { name: /Midnight top hat/ })).toHaveClass(/pcard/);
  for (const name of ["Trailblazer cap", "Dune Ranger hat", "Starweaver hat", "Skykeeper crown"]) {
    await expect(hats.getByRole("button", { name: new RegExp(name) })).toHaveCount(1);
  }
  for (const name of ["Halo", "Headphones", "Party", "Beanie"]) {
    await expect(hats.getByRole("button", { name: new RegExp(name, "i") })).toHaveCount(0);
  }
  await expect(pants.locator(".pcard")).toHaveCount(4);
  await expect(shoes.locator(".pcard")).toHaveCount(5);
  await expect(page.locator('#wbody [data-k="Color"], #wbody [data-k="Pants color"], #wbody [data-k="Shoe color"]')).toHaveCount(0);
  const categories = page.getByRole("group", { name: "Wardrobe categories" });
  await expect(categories.getByRole("button", { name: "Hats" })).toHaveAttribute("aria-pressed", "true");
  await expect(hats).toBeVisible();
  await expect(pants).toBeHidden();
  await categories.getByRole("button", { name: "Tops" }).click();
  await expect(tops.getByRole("button", { name: /T-shirt/ })).toHaveClass(/pcard/);
  await expect(tops.getByRole("button", { name: /^None/ })).toHaveCount(0);
  await tops.getByRole("button", { name: /T-shirt/ }).click();
  await expect(tops.locator('[data-k="Color"]')).toBeVisible();
  await tops.locator('[data-k="Color"]').getByRole("button", { name: "Red", exact: true }).click();
  expect(await page.evaluate(() => S.p.topColor)).toBe("red");
  await expect(categories.getByRole("button", { name: "Tops" })).toHaveAttribute("aria-pressed", "true");
  await categories.getByRole("button", { name: "Pants" }).click();
  await expect(hats).toBeHidden();
  await expect(pants).toBeVisible();
  await expect(pants.getByRole("button", { name: /^(None|No pants)/ })).toHaveCount(0);
  const trail = pants.getByRole("button", { name: /Trailblazer trousers/ });
  await expect(trail).toBeDisabled();
  await expect(trail).toContainText("Meadow Valley");
  await page.evaluate(() => {
    for (const id of ["meadow", "seaside", "snowy", "oasis", "autumn", "crystal"]) S.nb.xp[id] = MAXAT;
    save();
    buildWd();
  });
  expect(await page.evaluate(() => townRewards("meadow").map((gear) => gear.name)))
    .toEqual(["Trailblazer cap", "Trailblazer trousers"]);
  const leg = page.locator(".wardrobe-preview .leg-l");
  const pantsArt = [];
  for (const name of ["Trailblazer trousers", "Harbor cargo pants", "Frostguard trousers"]) {
    await pants.getByRole("button", { name: new RegExp(name) }).click();
    await expect(pants.locator('[data-k="Pants color"]')).toBeVisible();
    pantsArt.push(await leg.innerHTML());
  }
  expect(new Set(pantsArt).size).toBe(3);
  const shoeArt = [];
  const shoeHeights = [];
  await categories.getByRole("button", { name: "Shoes" }).click();
  for (const name of ["Sunstride boots", "Woodland boots", "Crystalstride boots"]) {
    await shoes.getByRole("button", { name: new RegExp(name) }).click();
    await expect(shoes.locator('[data-k="Shoe color"]')).toBeVisible();
    shoeArt.push(await leg.innerHTML());
    shoeHeights.push(await leg.locator(".shoe-art").evaluate((element) => element.getBBox().height));
  }
  expect(new Set(shoeArt).size).toBe(3);
  expect(Math.max(...shoeHeights) - Math.min(...shoeHeights)).toBeGreaterThanOrEqual(3);
  expect(await page.evaluate(() => [S.p.pants, S.p.pantsStyle, S.p.shoes, S.p.shoeStyle]))
    .toEqual(["black", "winter", "black", "crystal"]);
  await page.reload();
  await continueLocally(page);
  expect(await page.evaluate(() => [S.p.pantsStyle, S.p.shoeStyle])).toEqual(["winter", "crystal"]);
  await page.locator("#prof").click();
  await page.locator("#go-wd").click();
  await categories.getByRole("button", { name: "Pants" }).click();
  await page.getByRole("button", { name: /Frostguard trousers/ }).click();
  await categories.getByRole("button", { name: "Shoes" }).click();
  await page.getByRole("button", { name: /Crystalstride boots/ }).click();
  expect(await page.evaluate(() => [S.p.pantsStyle, S.p.shoeStyle])).toEqual(["classic", "classic"]);
  await selectWardrobe(page, "Tops");
  await expect(page.locator("#wbody .pcard").filter({ hasText: /^None/ })).toHaveCount(0);
  await expect(page.locator('#wbody [data-k="Color"]')).toHaveCount(0);
  await selectWardrobe(page, "Pants");
  await expect(page.locator("#wbody .pcard").filter({ hasText: /No pants/ })).toHaveCount(0);
  await expect(page.locator('#wbody [data-k="Pants color"], #wbody [data-k="Shoe color"]')).toHaveCount(0);
  await selectWardrobe(page, "Extras");
  await expect(page.locator("#wbody .pcard").filter({ hasText: /scarf/i })).toHaveCount(1);
});

test("merged hat cards retain level and town unlocks and preserve retired saved hats", async ({ page }) => {
  await page.evaluate(() => {
    S.p.hat = "beanie";
    save();
  });
  await page.reload();
  await continueLocally(page);
  expect(await page.evaluate(() => [S.p.hat, personLayers(S.p).includes('class="person-hat"')]))
    .toEqual(["beanie", true]);
  const preserved = await page.evaluate(() => ["halo", "phones", "party", "beanie"].map((hat) => {
    const saved = structuredClone(S);
    saved.p.hat = hat;
    const loaded = hydrateState(saved);
    return loaded.p.hat === hat && personLayers(loaded.p).includes('class="person-hat"') &&
      personLayers(loaded.p) !== personLayers({ ...loaded.p, hat: "none" });
  }));
  expect(preserved).toEqual([true, true, true, true]);
  await page.locator("#prof").evaluate((button) => button.click());
  await page.locator("#go-wd").evaluate((button) => button.click());
  const dune = page.getByRole("button", { name: /Dune Ranger hat/ });
  await expect(dune).toBeDisabled();
  await page.evaluate(() => { S.xp = LV_START(2); buildWd(); });
  await expect(dune).toBeEnabled();
  await page.evaluate(() => { S.xp = 0; S.nb.xp.oasis = MAXAT; save(); buildWd(); });
  await expect(dune).toBeEnabled();
  await dune.evaluate((button) => button.click());
  expect(await page.evaluate(() => S.p.hat)).toBe("cowboy");
  await dune.evaluate((button) => button.click());
  expect(await page.evaluate(() => S.p.hat)).toBe("none");
});

test("legacy off-world progress remains accessible on the single world map", async ({ page }) => {
  await page.evaluate(() => {
    S.nb.cur = "neptune_sky";
    S.nb.view = "meadow";
    S.nb.planet = "neptune";
    S.nb.xp.neptune_sky = MAXAT;
    S.nb.xp.mars_snowy = 900;
    save();
  });
  await page.reload();
  await continueLocally(page);
  await page.locator('button[data-p="t"]').evaluate((button) => button.click());
  await expect(page.locator("#tnb")).toHaveText("Pigpatch Sky Farm");
  await page.locator("#wbtn").evaluate((button) => button.click());
  await expect(page.locator("#glt")).toContainText("Your world");
  await expect(page.locator("#glist .wc")).toHaveCount(48);
  await expect(page.locator("#wc-meadow")).toBeAttached();
  await expect(page.locator("#wc-mars_snowy")).toBeAttached();
  await expect(page.locator("#wc-neptune_sky")).toBeAttached();
  await expect(page.locator("#glist .wc").first()).toHaveId("wc-neptune_sky");
  await expect(page.locator("#glh")).toContainText("of 48 towns helped");
  expect(await page.evaluate(() => new Set(Object.values(GP).map((g) => g.join(","))).size)).toBe(48);
  expect(await page.evaluate(() => {
    const g = GP.mars_snowy;
    GLB.lon = -g[0];
    GLB.lat = g[1];
    renderGlobeFrame();
    const pin = document.querySelector('#gpins [data-id="mars_snowy"]');
    if (!pin) return false;
    GLB.moved = false;
    pin.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    return true;
  })).toBe(true);
  await expect(page.locator("#wc-mars_snowy")).toHaveClass(/sel/);
  await page.locator("#wc-mars_snowy .wbt").evaluate((button) => button.click());
  expect(await page.evaluate(() => [S.nb.cur, S.nb.xp.mars_snowy, S.nb.xp.neptune_sky])).toEqual(["mars_snowy", 900, 3000]);
});

test("pixel scenery keeps biome artwork, buildings, and the world map interactive", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.evaluate(() => {
    S.nb.xp.meadow = MAXAT;
    for (const id of ["seaside", "snowy", "oasis", "autumn", "starlight", "crystal", "sky", "neptune_sky"]) {
      S.nb.xp[id] = MAXAT;
    }
  });

  const scenes = await page.evaluate(() => {
    const ids = ["meadow", "seaside", "snowy", "oasis", "autumn", "starlight", "crystal", "sky", "neptune_sky"];
    return ids.map((id) => {
      S.nb.cur = id;
      drawScene(false);
      return {
        id: document.querySelector("#scene").dataset.nb,
        art: document.querySelector("#decB").innerHTML,
        buildings: document.querySelectorAll("#bld .bd").length,
        rounded: document.querySelectorAll("#decB circle, #decB ellipse, #decF circle, #decF ellipse, #bld circle, #bld ellipse").length,
      };
    });
  });
  expect(scenes.map((scene) => scene.id)).toEqual(["meadow", "seaside", "snowy", "oasis", "autumn", "starlight", "crystal", "sky", "neptune_sky"]);
  expect(new Set(scenes.map((scene) => scene.art)).size).toBe(9);
  expect(scenes.every((scene) => scene.buildings === 12 && scene.rounded === 0)).toBe(true);

  await page.evaluate(() => { S.nb.cur = "meadow"; drawScene(false); });
  await page.locator('button[data-p="t"]').evaluate((button) => button.click());
  await page.locator("#bld .bd").first().locator("rect").first().dispatchEvent("click");
  await expect(page.locator("#toast")).toContainText("First Home");
  await page.locator("#wbtn").evaluate((button) => button.click());
  await expect(page.locator("#gpins .pin")).not.toHaveCount(0);
  expect(await page.locator("#gisl ellipse, #gpins circle, #gcld ellipse").count()).toBe(0);
  await expect(page.locator("#ggrid, #gcld")).toHaveCount(0);
  await expect(page.locator("#gland path")).toHaveAttribute("fill", "#64b96b");
  const spinningFrom = await page.evaluate(() => GLB.lon);
  await page.waitForFunction((initial) => Math.abs(GLB.lon - initial) > 0.3, spinningFrom);
  expect(await page.evaluate(() => GLB.lat)).toBe(0);
  await page.evaluate(() => stopGlobe());
  const box = await page.locator("#gsv").boundingBox();
  const before = await page.evaluate(() => ({
    lon: GLB.lon,
    lat: GLB.lat,
    land: document.querySelector("#gland path").getAttribute("d"),
  }));
  expect(before.land.length).toBeGreaterThan(100);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 40, { steps: 4 });
  await page.mouse.up();
  expect(await page.evaluate(() => [GLB.lon, GLB.lat])).toEqual([before.lon, before.lat]);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 40, box.y + box.height / 2, { steps: 4 });
  await page.mouse.up();
  expect(await page.evaluate((initial) => Math.abs(GLB.lon - initial), before.lon)).toBeGreaterThan(10);
  expect(await page.evaluate(() => GLB.lat)).toBe(before.lat);
  expect(await page.locator("#gland path").getAttribute("d")).not.toBe(before.land);
  expect(errors).toEqual([]);
});

test("React World SVGs retain animated elements across updates", async ({ page }) => {
  await page.locator('button[data-p="t"]').evaluate((button) => button.click());
  await expect(page.locator("#app-shell")).toHaveAttribute("data-react-root", "");
  const sceneStable = await page.evaluate(() => {
    const bird = document.querySelector("#town-birds .fly");
    const building = document.querySelector("#bld .bd");
    const flight = bird.getAnimations()[0];
    tickClock();
    renderWorldActions();
    const unrelatedStable = !!flight && bird === document.querySelector("#town-birds .fly") &&
      flight === bird.getAnimations()[0] && building === document.querySelector("#bld .bd");
    dayShade();
    const shadeStable = bird === document.querySelector("#town-birds .fly") &&
      flight === bird.getAnimations()[0] && building === document.querySelector("#bld .bd");
    drawScene(false);
    return unrelatedStable && shadeStable && bird === document.querySelector("#town-birds .fly") &&
      flight === bird.getAnimations()[0] &&
      building !== document.querySelector("#bld .bd");
  });
  expect(sceneStable).toBe(true);

  await page.locator("#wbtn").evaluate((button) => button.click());
  await page.evaluate(() => stopGlobe());
  await expect(page.locator("#gsvg")).not.toHaveAttribute("data-react-root", "");
  const pinStable = await page.evaluate(() => {
    const pin = document.querySelector('#gpins [data-id="meadow"]');
    GLB.lon += 0.1;
    renderGlobeFrame();
    return !!pin && pin === document.querySelector('#gpins [data-id="meadow"]');
  });
  expect(pinStable).toBe(true);
  await page.locator("#glx").click();
  await expect(page.locator("#gl")).not.toHaveClass(/show/);
});
