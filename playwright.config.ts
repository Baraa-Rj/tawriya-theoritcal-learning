import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const MOCK_RESEND_PORT = 3199;
const baseURL = `http://localhost:${PORT}`;

export const MOCK_RESEND_URL = `http://127.0.0.1:${MOCK_RESEND_PORT}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL, trace: "retain-on-failure", locale: "ar" },
  projects: [
    {
      // Most learners are on phones: 390px is the primary target.
      name: "mobile",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: [
    {
      command: "node e2e/mock-resend.mjs",
      url: `${MOCK_RESEND_URL}/health`,
      env: { MOCK_RESEND_PORT: String(MOCK_RESEND_PORT) },
      reuseExistingServer: false,
    },
    {
      // CI builds once in the e2e job, then serves the production build.
      command: process.env.CI ? `npx next start -p ${PORT}` : `npx next dev -p ${PORT}`,
      url: baseURL,
      // Magic-link emails go to the mock above, through the real sending code.
      env: { AUTH_RESEND_KEY: "e2e-test-key", AUTH_RESEND_API_URL: MOCK_RESEND_URL },
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
