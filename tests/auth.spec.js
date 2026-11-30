const { test, expect, newTestContext } = require("./helpers/test");
const { continueLocally, reachStartupChoice } = require("./helpers/onboarding");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const site = "http://localhost:43999";
const supabase = "https://dnnpakvhiipflpvmkymf.supabase.co";
const signInProviders = [
  { id: "google", name: "Google" },
  { id: "custom:youversion", name: "YouVersion" },
];

async function serveApp(page, prefix = "/") {
  await page.route(`${supabase}/rest/v1/walk_profiles**`, (route) =>
    route.fulfill({ json: [], headers: { "Access-Control-Allow-Origin": "*" } }));
  await page.route(`${site}/**`, async (route) => {
    const url = new URL(route.request().url());
    if (!url.pathname.startsWith(prefix)) throw new Error(`Unexpected path: ${url.pathname}`);
    const file = url.pathname === prefix ? "index.html" : url.pathname.slice(prefix.length);
    await route.fulfill({ path: path.join(root, file) });
  });
}

async function openAccounts(page) {
  await page.locator("#prof").evaluate((element) => element.click());
}

function snapshotFor(save, owner) {
  const { p, tasks, checks, days, jr, waterHistory, ...progress } = save.state;
  return {
    profile: {
      id: save.profile_id, owner_id: owner, profile: p, habits: tasks, progress,
      xp: save.state.xp, lifetime_xp: save.state.life, state_version: save.state.v,
      client_modified_at: save.modified_at,
    },
    activity: save.activity.map((item) => ({
      activity_date: item.date, habit_checks: item.checks, completed: item.completed,
      water_count: item.water, journal: item.journal,
    })),
  };
}

test("Google and YouVersion sign-in are above Done on the main profile menu", async ({ page }) => {
  await serveApp(page);
  await page.goto(site);
  await continueLocally(page);
  await openAccounts(page);
  await expect(page.locator("#v-menu #google-auth")).toBeVisible();
  await expect(page.locator("#google-auth")).not.toHaveAttribute("data-react-root", "");
  await expect(page.locator("#google-auth .google-account-icon[aria-hidden='true'] svg")).toBeVisible();
  await expect(page.locator("#google-auth + #pdone")).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Sign in with Google" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign in with YouVersion" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Test YouVersion SDK login" })).toHaveCount(0);
  await expect(page.locator("#profile-banner-stage .pv")).toBeVisible();
  await expect(page.locator("#google-auth .acct-box")).toBeVisible();
  await page.evaluate(() => {
    window.menuNodes = ["#v-menu .banner", "#profile-banner-stage .pv", "#google-auth",
      "#google-auth .acct-box", "#pdone"].map((selector) => document.querySelector(selector));
  });
  await page.locator("#go-info").evaluate((button) => button.click());
  await expect(page.locator("#google-auth")).toBeHidden();
  await expect(page.locator("#v-info #ulist")).toBeVisible();
  await page.locator("#profile-header button").evaluate((button) => button.click());
  await expect(page.locator("#google-auth")).toBeVisible();
  expect(await page.evaluate(() => window.menuNodes.every((node, index) => node ===
    document.querySelector(["#v-menu .banner", "#profile-banner-stage .pv", "#google-auth",
      "#google-auth .acct-box", "#pdone"][index])))).toBe(true);
  await page.locator("#pdone").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#pm")).not.toHaveClass(/show/);
});

for (const provider of signInProviders) {
test(`${provider.name} sign-in and sign-out preserve an existing local profile`, async ({ page }) => {
  await serveApp(page);
  let authorization;
  const saves = [];
  await page.route(`${supabase}/rest/v1/rpc/**`, async (route) => {
    const request = route.request();
    if (request.url().endsWith("/save_walk_profile_checked")) {
      saves.push(request.postDataJSON());
      await route.fulfill({ json: true, headers: { "Access-Control-Allow-Origin": "*" } });
    } else {
      expect(request.postDataJSON().profile_id).toBe(saves[0].profile_id);
      await route.fulfill({ json: snapshotFor(saves.at(-1), "test-user"),
        headers: { "Access-Control-Allow-Origin": "*" } });
    }
  });
  await page.route(`${supabase}/auth/v1/**`, async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith("/authorize")) {
      authorization = url;
      await route.fulfill({ body: `${provider.name} authorization` });
    } else if (url.pathname.endsWith("/token")) {
      expect(url.searchParams.get("grant_type")).toBe("pkce");
      await route.fulfill({ headers: { "Access-Control-Allow-Origin": "*" }, json: {
        access_token: "test-access-token",
        refresh_token: "test-refresh-token",
        token_type: "bearer",
        expires_in: 3600,
        user: { id: "test-user", email: "walker@example.com", app_metadata: { provider: provider.id }, user_metadata: {}, aud: "authenticated", created_at: "2026-01-01T00:00:00Z" },
      } });
    } else if (url.pathname.endsWith("/logout")) {
      await route.fulfill({ status: 204, headers: { "Access-Control-Allow-Origin": "*" } });
    } else {
      throw new Error(`Unexpected Supabase request: ${url.pathname}`);
    }
  });

  await page.goto(site);
  await continueLocally(page);
  await page.evaluate(() => {
    S.p.name = "Local Walker";
    S.xp = 123;
    S.life = 123;
    S.checks["2025-01-02"] = { wake: true };
    S.days["2025-01-02"] = true;
    S.waterHistory["2025-01-02"] = 4;
    S.jr["2025-01-02"] = "Journal";
    S.water = { d: today(), n: 6 };
    S.waterHistory[today()] = 2;
    save();
  });
  const profileId = await page.evaluate(() => CUR_UID);
  await openAccounts(page);
  const signIn = page.getByRole("button", { name: `Sign in with ${provider.name}` });
  await expect(signIn).toBeEnabled();
  await signIn.evaluate((element) => element.click());
  await expect(page).toHaveURL(/\/auth\/v1\/authorize/);
  await page.goto(`${site}/?code=test-code`);
  await page.getByRole("button", { name: "Create cloud profile" }).click();
  await expect(page.locator("#google-auth")).toContainText("Signed in as walker@example.com");
  await expect(page.locator("#google-auth .acct-h")).toContainText(`${provider.name} account`);
  await expect(page.locator("#google-auth")).toContainText("Linked Player 1");
  expect(saves).toHaveLength(1);
  expect(saves[0]).toMatchObject({
    expected_modified_at: 0,
    state: { p: { name: "Player 1" }, xp: 0 },
  });
  expect(authorization.searchParams.get("provider")).toBe(provider.id);
  expect(authorization.searchParams.get("redirect_to")).toBe(`${site}/`);
  expect(authorization.searchParams.get("code_challenge")).toBeTruthy();
  expect(await page.evaluate((id) => ({ name: readStoredProfile(id).p.name, xp: readStoredProfile(id).xp }), profileId))
    .toEqual({ name: "Local Walker", xp: 123 });
  await openAccounts(page);
  const signOut = page.getByRole("button", { name: "Sign out" });
  await signOut.focus();
  const stable = await page.evaluate(() => {
    const account = document.querySelector("#google-auth .acct-box");
    const button = document.activeElement;
    tickClock();
    paint();
    go("l");
    go("h");
    return account === document.querySelector("#google-auth .acct-box") &&
      button === document.activeElement && document.getElementById("pm").classList.contains("show");
  });
  expect(stable).toBe(true);
  await expect(page.locator("#google-auth")).toContainText("Signed in as walker@example.com");
  await expect(page.locator("#google-auth")).toContainText("Linked Player 1");
  expect(saves).toHaveLength(1);
  await page.reload();
  await openAccounts(page);
  await expect(page.locator("#google-auth")).toContainText("Signed in as walker@example.com");
  await expect(page.locator("#google-auth")).toContainText("Linked Player 1");
  expect(saves).toHaveLength(1);
  await page.getByRole("button", { name: "Sign out" }).evaluate((element) => element.click());
  await expect(page.locator("#google-auth")).toContainText("Not signed in");
  expect(await page.evaluate((id) => ({ name: readStoredProfile(id).p.name, xp: readStoredProfile(id).xp }), profileId))
    .toEqual({ name: "Local Walker", xp: 123 });
});
}

function storedSession(userId) {
  return {
    access_token: "token-" + userId,
    refresh_token: "refresh-" + userId,
    token_type: "bearer",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    user: { id: userId, email: `${userId}@example.com`, app_metadata: {}, user_metadata: {}, aud: "authenticated", created_at: "2026-01-01T00:00:00Z" },
  };
}

test("a lost link response can be retried without overwriting local progress", async ({ page }) => {
  await serveApp(page);
  await page.addInitScript((session) => {
    localStorage.setItem("sb-dnnpakvhiipflpvmkymf-auth-token", JSON.stringify(session));
  }, storedSession("retry-user"));
  let uploaded;
  let writes = 0;
  await page.route(`${supabase}/rest/v1/rpc/**`, async (route) => {
    if (route.request().url().endsWith("/save_walk_profile_checked")) {
      writes++;
      uploaded = route.request().postDataJSON();
      await route.abort("failed");
    } else {
      expect(route.request().postDataJSON().profile_id).toBe(uploaded.profile_id);
      await route.fulfill({ json: snapshotFor(uploaded, "retry-user"),
        headers: { "Access-Control-Allow-Origin": "*" } });
    }
  });
  await page.goto(site);
  await page.getByRole("button", { name: "Create cloud profile" }).click();
  await openAccounts(page);
  const local = await page.evaluate(() => ({ id: CUR_UID, name: S.p.name, xp: S.xp }));
  await expect(page.getByText("Could not link the current profile.", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Retry linking" }).evaluate((button) => button.click());
  await expect(page.locator("#google-auth")).toContainText("Linked Player 1");
  expect(writes).toBe(1);
  expect(await page.evaluate(() => ({ id: CUR_UID, name: S.p.name, xp: S.xp }))).toEqual(local);
});

test("a failed link retries the same cloud ID when requested", async ({ page }) => {
  await serveApp(page);
  await page.addInitScript((session) => {
    localStorage.setItem("sb-dnnpakvhiipflpvmkymf-auth-token", JSON.stringify(session));
  }, storedSession("offline-user"));
  const writes = [];
  let allowed = false;
  let uploaded;
  await page.route(`${supabase}/rest/v1/rpc/**`, async (route) => {
    if (route.request().url().endsWith("/read_walk_profile")) {
      await route.fulfill({ body: JSON.stringify(uploaded ? snapshotFor(uploaded, "offline-user") : null), contentType: "application/json",
        headers: { "Access-Control-Allow-Origin": "*" } });
    } else {
      writes.push(route.request().postDataJSON());
      if (!allowed) await route.abort("failed");
      else {
        uploaded = writes.at(-1);
        await route.fulfill({ json: true, headers: { "Access-Control-Allow-Origin": "*" } });
      }
    }
  });
  await page.goto(site);
  await page.getByRole("button", { name: "Create cloud profile" }).click();
  await openAccounts(page);
  await expect(page.getByText("Could not link the current profile.", { exact: false })).toBeVisible();
  await page.evaluate(() => { S.p.name = "Still local"; save(); });
  allowed = true;
  await page.getByRole("button", { name: "Retry linking" }).evaluate((button) => button.click());
  await expect(page.locator("#google-auth")).toContainText("Linked Still local");
  expect(writes.length).toBeGreaterThanOrEqual(2);
  expect(writes.at(-1).profile_id).toBe(writes[0].profile_id);
  expect(writes.at(-1).state.p.name).toBe("Still local");
});

test("link metadata storage failure is visible and does not upload", async ({ page }) => {
  await serveApp(page);
  await page.addInitScript((session) => {
    localStorage.setItem("sb-dnnpakvhiipflpvmkymf-auth-token", JSON.stringify(session));
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith("dailywalk_admin_max:profile-link:v1:")) throw new Error("Storage blocked");
      return original.call(this, key, value);
    };
  }, storedSession("storage-user"));
  let writes = 0;
  await page.route(`${supabase}/rest/v1/rpc/**`, async (route) => {
    writes++;
    await route.fulfill({ json: true, headers: { "Access-Control-Allow-Origin": "*" } });
  });
  await page.goto(site);
  await page.getByRole("button", { name: "Create cloud profile" }).click();
  await openAccounts(page);
  await expect(page.getByText("Could not link the current profile.", { exact: false })).toBeVisible();
  expect(writes).toBe(0);
  expect(await page.evaluate(() => S.p.name)).toBe("Player 1");
});

test("retrying a link does not overwrite profile changes from another tab", async ({ page }) => {
  await serveApp(page);
  await page.addInitScript((session) => {
    localStorage.setItem("sb-dnnpakvhiipflpvmkymf-auth-token", JSON.stringify(session));
  }, storedSession("link-retry-user"));
  let requests = 0;
  await page.route(`${supabase}/rest/v1/rpc/**`, async (route) => {
    requests++;
    await route.abort("failed");
  });
  await page.goto(site);
  await page.getByRole("button", { name: "Create cloud profile" }).click();
  await openAccounts(page);
  await expect(page.getByText("Could not link the current profile.", { exact: false })).toBeVisible();
  await page.context().setOffline(true);
  await page.evaluate(() => {
    const stored = readStoredProfile(CUR_UID);
    stored.p.name = "Other tab";
    localStorage.setItem(uKey(CUR_UID), JSON.stringify(stored));
  });
  const requestsBeforeRetry = requests;
  const failure = page.waitForEvent("console", {
    predicate: (message) => message.type() === "error" && message.text().includes("Could not link profile"),
  });
  await page.getByRole("button", { name: "Retry linking" }).evaluate((button) => button.click());
  await failure;
  await expect(page.getByText("Local profiles changed. Reload before linking.")).toBeVisible();
  expect(await page.evaluate(() => readStoredProfile(CUR_UID).p.name)).toBe("Other tab");
  expect(requests).toBe(requestsBeforeRetry);
});

test("isolated browsers link separate local profiles to the signed-in account", async ({ browser }) => {
  const contexts = await Promise.all([newTestContext(browser), newTestContext(browser)]);
  const saves = [];
  try {
    for (const [index, context] of contexts.entries()) {
      const page = await context.newPage();
      await serveApp(page);
      await page.addInitScript((session) => {
        localStorage.setItem("sb-dnnpakvhiipflpvmkymf-auth-token", JSON.stringify(session));
      }, storedSession("same-user"));
      await page.route(`${supabase}/rest/v1/rpc/**`, async (route) => {
        const request = route.request();
        expect(request.headers().authorization).toBe("Bearer token-same-user");
        if (request.url().endsWith("/save_walk_profile_checked")) {
          saves.push(request.postDataJSON());
          await route.fulfill({ json: true, headers: { "Access-Control-Allow-Origin": "*" } });
        } else {
          const save = saves.find((item) => item.profile_id === request.postDataJSON().profile_id);
          await route.fulfill({ json: snapshotFor(save, "same-user"), headers: { "Access-Control-Allow-Origin": "*" } });
        }
      });
      await page.goto(site);
      await page.getByRole("button", { name: "Create cloud profile" }).click();
      await openAccounts(page);
      await expect(page.locator("#google-auth")).toContainText("Linked Player 1");
      expect(await page.evaluate(() => S.p.name)).toBe("Player 1");
      expect(saves).toHaveLength(index + 1);
    }
    expect(saves[0].profile_id).not.toBe(saves[1].profile_id);
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
  }
});

test("different Google accounts keep separate cloud profile caches", async ({ page }) => {
  await serveApp(page);
  const uploads = [];
  await page.addInitScript((session) => {
    if (!localStorage.getItem("sb-dnnpakvhiipflpvmkymf-auth-token")) {
      localStorage.setItem("sb-dnnpakvhiipflpvmkymf-auth-token", JSON.stringify(session));
    }
  }, storedSession("first-user"));
  await page.route(`${supabase}/rest/v1/rpc/**`, async (route) => {
    const request = route.request();
    if (request.url().endsWith("/save_walk_profile_checked")) {
      uploads.push({ token: request.headers().authorization, body: request.postDataJSON() });
      await route.fulfill({ json: true, headers: { "Access-Control-Allow-Origin": "*" } });
    } else {
      const upload = uploads.find((item) => item.body.profile_id === request.postDataJSON().profile_id);
      const owner = upload.token === "Bearer token-first-user" ? "first-user" : "second-user";
      await route.fulfill({ json: snapshotFor(upload.body, owner), headers: { "Access-Control-Allow-Origin": "*" } });
    }
  });
  await page.goto(site);
  await page.getByRole("button", { name: "Create cloud profile" }).click();
  await openAccounts(page);
  await expect(page.locator("#google-auth")).toContainText("Linked Player 1");
  const id = await page.evaluate(() => CUR_UID);
  await page.evaluate((session) => {
    localStorage.setItem("sb-dnnpakvhiipflpvmkymf-auth-token", JSON.stringify(session));
  }, storedSession("second-user"));
  await page.reload();
  await page.getByRole("button", { name: "Create cloud profile" }).click();
  await openAccounts(page);
  await expect(page.locator("#google-auth")).toContainText("Signed in as second-user@example.com");
  await expect(page.locator("#google-auth")).toContainText("Linked Player 1");
  expect(uploads.map((upload) => upload.token)).toEqual(["Bearer token-first-user", "Bearer token-second-user"]);
  expect(uploads[0].body.profile_id).not.toBe(uploads[1].body.profile_id);
  expect(await page.evaluate(() => CUR_UID)).not.toBe(id);
  expect(await page.evaluate((localId) => readStoredProfile(localId).p.name, id)).toBe("Player 1");
});

test("a missing linked cloud profile is reported without replacing local progress", async ({ page }) => {
  await serveApp(page);
  await page.addInitScript((session) => {
    localStorage.setItem("sb-dnnpakvhiipflpvmkymf-auth-token", JSON.stringify(session));
  }, storedSession("missing-user"));
  let writes = 0;
  await page.route(`${supabase}/rest/v1/rpc/**`, async (route) => {
    if (route.request().url().endsWith("/save_walk_profile_checked")) {
      writes++;
      await route.fulfill({ json: true, headers: { "Access-Control-Allow-Origin": "*" } });
    } else {
      await route.fulfill({ body: "null", contentType: "application/json",
        headers: { "Access-Control-Allow-Origin": "*" } });
    }
  });
  await page.goto(site);
  await page.getByRole("button", { name: "Create cloud profile" }).click();
  await openAccounts(page);
  await expect(page.locator("#google-auth")).toContainText("Linked Player 1");
  await page.reload();
  await openAccounts(page);
  await expect(page.getByRole("button", { name: "Sync now" })).toBeEnabled();
  await page.getByRole("button", { name: "Sync now" }).evaluate((button) => button.click());
  await expect(page.getByText("Could not sync this profile.", { exact: false })).toBeVisible();
  expect(writes).toBe(1);
  expect(await page.evaluate(() => S.p.name)).toBe("Player 1");
});

for (const provider of signInProviders) {
test(`${provider.name} sign-in redirects back to the GitHub Pages app path`, async ({ page }) => {
  await serveApp(page, "/daily-walk/");
  let redirectTo;
  await page.route(`${supabase}/auth/v1/authorize**`, async (route) => {
    redirectTo = new URL(route.request().url()).searchParams.get("redirect_to");
    await route.fulfill({ body: "Google authorization" });
  });
  await page.goto(`${site}/daily-walk/`);
  await continueLocally(page);
  await openAccounts(page);
  const signIn = page.getByRole("button", { name: `Sign in with ${provider.name}` });
  await expect(signIn).toBeEnabled();
  await signIn.evaluate((element) => element.click());
  await expect(page).toHaveURL(/\/auth\/v1\/authorize/);
  expect(redirectTo).toBe(`${site}/daily-walk/`);
});
}

test("YouVersion is available at startup and sign-in failures preserve local profiles", async ({ page }) => {
  await serveApp(page);
  await page.goto(site);
  await continueLocally(page);
  await page.reload();
  await reachStartupChoice(page);
  const before = await page.evaluate(() => ({ id: CUR_UID, state: readStoredProfile(CUR_UID) }));
  await page.evaluate(() => {
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.endsWith("-code-verifier")) throw new Error("PKCE storage blocked");
      return setItem.call(this, key, value);
    };
  });
  const startup = page.getByRole("main", { name: "Welcome to Daily Walk" });
  await startup.getByRole("button", { name: "Sign in with YouVersion" }).click();
  await expect(startup.getByRole("alert")).toHaveText("Could not start YouVersion sign-in. Please try again.");
  await expect(startup.getByRole("button", { name: "Sign in with Google" })).toBeEnabled();
  await expect(startup.getByRole("button", { name: "Continue locally" })).toBeEnabled();
  expect(await page.evaluate(() => ({ id: CUR_UID, state: readStoredProfile(CUR_UID) }))).toEqual(before);
});

test("OAuth callback errors are visible without changing local profiles", async ({ page }) => {
  await serveApp(page);
  await page.goto(`${site}/#error=access_denied&error_description=Denied`);
  await continueLocally(page);
  await openAccounts(page);
  await expect(page.locator("#google-auth [role=alert]")).toContainText("Could not initialize sign-in");
  await expect(page.getByRole("button", { name: "Sign in with Google" })).toBeEnabled();
  expect(await page.evaluate(() => USERS.length)).toBeGreaterThan(0);
});

for (const prefix of ["/", "/daily-walk/"]) {
test(`SDK-only YouVersion login handles both callbacks without Supabase at ${prefix}`, async ({ page }) => {
  await serveApp(page, prefix);
  await page.route("https://api.youversion.com/v1/**", (route) => route.fulfill({ status: 503 }));
  await page.addInitScript(() => {
    window.DailyWalkYouVersionAppKey = "sdk-test-app-key";
    window.DailyWalkShowYouVersionSdkLogin = true;
  });
  const supabaseRequests = [];
  await page.route(`${supabase}/auth/v1/**`, async (route) => {
    supabaseRequests.push(route.request().url());
    await route.fulfill({ status: 400, json: { error: "Unexpected Supabase auth request" } });
  });
  let authorization;
  let tokenExchanges = 0;
  await page.route("https://api.youversion.com/auth/**", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith("/authorize")) {
      authorization = url;
      await route.fulfill({ body: "SDK authorization" });
    } else if (url.pathname.endsWith("/callback")) {
      expect([...url.searchParams.keys()]).toEqual(["auth", "state"]);
      expect(url.searchParams.get("auth")).toBe("youversion-sdk");
      expect(url.searchParams.get("state")).toBe(authorization.searchParams.get("state"));
      const callback = new URL(authorization.searchParams.get("redirect_uri"));
      callback.searchParams.set("state", url.searchParams.get("state"));
      callback.searchParams.set("code", "sdk-test-code");
      // Redirect-chain requests bypass routing; start a navigation to the mocked app.
      await route.fulfill({ contentType: "text/html",
        body: `<script>location.href=${JSON.stringify(callback.href)}</script>` });
    } else if (url.pathname.endsWith("/token")) {
      tokenExchanges++;
      const body = new URLSearchParams(route.request().postData());
      expect(body.get("code")).toBe("sdk-test-code");
      expect(body.get("redirect_uri")).toBe(`${site}${prefix}?auth=youversion-sdk`);
      expect(body.get("client_id")).toBe("sdk-test-app-key");
      const challenge = require("node:crypto").createHash("sha256")
        .update(body.get("code_verifier")).digest("base64url");
      expect(challenge).toBe(authorization.searchParams.get("code_challenge"));
      const claims = Buffer.from(JSON.stringify({ sub: "sdk-user", name: "SDK Walker" })).toString("base64url");
      await route.fulfill({ headers: { "Access-Control-Allow-Origin": "*" }, json: {
        access_token: "sdk-access-token", refresh_token: "sdk-refresh-token",
        id_token: `header.${claims}.signature`, expires_in: 3600,
        scope: "openid profile email", token_type: "Bearer",
      } });
    } else {
      throw new Error(`Unexpected SDK endpoint: ${url.pathname}`);
    }
  });
  await page.goto(`${site}${prefix}`);
  await continueLocally(page);
  await page.evaluate(() => {
    S.p.name = "Local Walker";
    S.xp = 123;
    S.jr["2025-01-02"] = "Local journal";
    save();
  });
  const before = await page.evaluate(() => ({ id: CUR_UID, ids: USERS.map((user) => user.id),
    name: S.p.name, xp: S.xp, journal: S.jr }));
  await openAccounts(page);
  await page.getByRole("button", { name: "Test YouVersion SDK login" }).click();
  await expect(page).toHaveURL(/api\.youversion\.com\/auth\/authorize/);
  expect(authorization.searchParams.get("scope").split(" ").sort()).toEqual(["email", "openid", "profile"]);
  expect(authorization.searchParams.get("nonce")).toBeTruthy();
  expect(authorization.searchParams.get("code_challenge_method")).toBe("S256");
  const firstCallback = new URL(authorization.searchParams.get("redirect_uri"));
  firstCallback.searchParams.set("state", authorization.searchParams.get("state"));
  await page.goto(firstCallback.href);
  await expect(page).toHaveURL(`${site}${prefix}`);
  const startup = page.getByRole("main", { name: "Welcome to Daily Walk" });
  await expect(startup.getByRole("status")).toContainText("SDK reports sign-in as SDK Walker");
  await expect(startup).toContainText("does not sign in to Supabase or sync profiles");
  await continueLocally(page);
  await openAccounts(page);
  await expect(page.locator("#google-auth")).toContainText("Not signed in");
  expect(tokenExchanges).toBe(1);
  expect(supabaseRequests).toEqual([]);
  expect(await page.evaluate(() => ({ id: CUR_UID, ids: USERS.map((user) => user.id),
    name: S.p.name, xp: S.xp, journal: S.jr }))).toEqual(before);
  await page.reload();
  await continueLocally(page);
  await openAccounts(page);
  await expect(page.locator(".youversion-sdk-test")).toContainText("SDK Walker");
  const tokenKeys = await page.evaluate(() => Object.entries(localStorage)
    .filter(([, value]) => ["sdk-access-token", "sdk-refresh-token"].includes(value))
    .map(([key]) => key));
  expect(tokenKeys).toHaveLength(2);
  await page.getByRole("button", { name: "Sign out of YouVersion SDK test" }).click();
  await expect(page.getByRole("button", { name: "Test YouVersion SDK login" })).toBeEnabled();
  expect(await page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), tokenKeys)).toEqual([null, null]);
  expect(await page.evaluate(() => ({ id: CUR_UID, name: S.p.name, xp: S.xp })))
    .toEqual({ id: before.id, name: before.name, xp: before.xp });
});
}

test("SDK callback state mismatch is visible and never exchanged with either provider", async ({ page }) => {
  await serveApp(page);
  await page.route("https://api.youversion.com/v1/**", (route) => route.fulfill({ status: 503 }));
  await page.addInitScript(() => {
    window.DailyWalkYouVersionAppKey = "sdk-test-app-key";
    window.DailyWalkShowYouVersionSdkLogin = true;
    localStorage.setItem("youversion-auth-state", "expected-state");
  });
  const tokenRequests = [];
  await page.route(/\/auth\/(?:v1\/)?token/, async (route) => {
    tokenRequests.push(route.request().url());
    await route.fulfill({ status: 400 });
  });
  await page.goto(`${site}/?auth=youversion-sdk&state=wrong-state&code=wrong-code`);
  await reachStartupChoice(page);
  const startup = page.getByRole("main", { name: "Welcome to Daily Walk" });
  await expect(startup.locator(".youversion-sdk-test [role=alert]")).toHaveText("YouVersion SDK login failed. Please try again.");
  await expect(startup.getByRole("button", { name: "Test YouVersion SDK login" })).toBeEnabled();
  await expect(page).toHaveURL(`${site}/`);
  expect(tokenRequests).toEqual([]);
  await continueLocally(page);
  expect(await page.evaluate(() => USERS.length)).toBe(1);
});

test("SDK login without an App Key reports configuration error and stays local", async ({ page }) => {
  await serveApp(page);
  await page.addInitScript(() => {
    window.DailyWalkYouVersionAppKey = "";
    window.DailyWalkShowYouVersionSdkLogin = true;
  });
  await page.goto(site);
  await reachStartupChoice(page);
  const startup = page.getByRole("main", { name: "Welcome to Daily Walk" });
  await startup.getByRole("button", { name: "Test YouVersion SDK login" }).click();
  await expect(startup.locator(".youversion-sdk-test [role=alert]"))
    .toHaveText("Configure the YouVersion App Key before testing SDK login.");
  await expect(startup.getByRole("button", { name: "Test YouVersion SDK login" })).toBeEnabled();
  await expect(page).toHaveURL(`${site}/`);
});

test("failed SDK token exchange stays separate from Supabase and hides response details", async ({ page }) => {
  await serveApp(page);
  await page.route("https://api.youversion.com/v1/**", (route) => route.fulfill({ status: 503 }));
  await page.addInitScript(() => {
    window.DailyWalkYouVersionAppKey = "sdk-test-app-key";
    window.DailyWalkShowYouVersionSdkLogin = true;
    localStorage.setItem("youversion-auth-state", "expected-state");
    localStorage.setItem("youversion-auth-code-verifier", "test-code-verifier");
    localStorage.setItem("youversion-auth-redirect-uri", location.origin + "/?auth=youversion-sdk");
  });
  const messages = [];
  page.on("console", (message) => messages.push(message.text()));
  const supabaseRequests = [];
  await page.route(`${supabase}/auth/v1/**`, async (route) => {
    supabaseRequests.push(route.request().url());
    await route.fulfill({ status: 400 });
  });
  let exchanges = 0;
  await page.route("https://api.youversion.com/auth/token", async (route) => {
    exchanges++;
    await route.fulfill({ status: 200, headers: { "Access-Control-Allow-Origin": "*" },
      json: { access_token: "private-test-response", expires_in: "invalid" } });
  });
  await page.goto(`${site}/?auth=youversion-sdk&state=expected-state&code=failed-code`);
  await reachStartupChoice(page);
  await expect(page.locator(".startup-page .youversion-sdk-test [role=alert]"))
    .toHaveText("YouVersion SDK login failed. Please try again.");
  await expect(page).toHaveURL(`${site}/`);
  expect(exchanges).toBe(1);
  expect(supabaseRequests).toEqual([]);
  expect(messages.join("\n")).not.toContain("private-test-response");
});

test("SDK test controls are hidden at startup without removing a pending SDK login", async ({ page }) => {
  await serveApp(page);
  await page.addInitScript(() => {
    localStorage.setItem("youversion-auth-state", "preserved-sdk-state");
  });
  await page.goto(site);
  await reachStartupChoice(page);
  const startup = page.getByRole("main", { name: "Welcome to Daily Walk" });
  await expect(startup.getByRole("button", { name: "Test YouVersion SDK login" })).toHaveCount(0);
  await expect(startup.getByRole("button", { name: "Sign in with YouVersion", exact: true })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("youversion-auth-state"))).toBe("preserved-sdk-state");
});

test("direct file usage keeps profiles available without offering sign-in", async ({ page }) => {
  await page.goto(pathToFileURL(path.join(root, "index.html")).href);
  await reachStartupChoice(page);
  const startup = page.getByRole("main", { name: "Welcome to Daily Walk" });
  await expect(startup).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(startup).toContainText("Sign-in requires the hosted site or local development server");
  await expect(startup.getByRole("button", { name: "Sign in with Google" })).toHaveCount(0);
  await expect(startup.getByRole("button", { name: "Sign in with YouVersion" })).toHaveCount(0);
  await expect(startup.getByRole("button", { name: "Test YouVersion SDK login" })).toHaveCount(0);
  await continueLocally(page);
  await openAccounts(page);
  await expect(page.locator("#google-auth")).toContainText("Sign-in requires the hosted site or local development server");
  await page.locator("#go-info").evaluate((button) => button.click());
  await expect(page.locator("#ulist .uitem")).toHaveCount(1);
});
