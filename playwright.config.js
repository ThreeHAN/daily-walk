const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
  timeout: 60_000,
  expect: {
    timeout: 10_000,
  },
  use: {
    actionTimeout: 10_000,
  },
});
