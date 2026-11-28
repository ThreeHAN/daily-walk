const { test: base, expect } = require("@playwright/test");

async function isolateYouVersion(context) {
  await context.addInitScript(() => {
    window.DailyWalkYouVersionAppKey ??= "";
  });
  await context.route("https://api.youversion.com/**", async (route) => {
    await route.abort("blockedbyclient");
    throw new Error("Unexpected live YouVersion request. Mock API responses before navigating.");
  });
}

async function newTestContext(browser) {
  const context = await browser.newContext();
  await isolateYouVersion(context);
  return context;
}

const test = base.extend({
  context: async ({ context }, use) => {
    await isolateYouVersion(context);
    await use(context);
  },
});

module.exports = { test, expect, newTestContext };
