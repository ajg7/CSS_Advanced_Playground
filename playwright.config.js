import { defineConfig, devices } from '@playwright/test';

const use = {
  ...devices['Desktop Chrome'],
  viewport: { width: 1280, height: 800 },
  deviceScaleFactor: 1,
  baseURL: 'http://localhost:3200',
};

export default defineConfig({
  testDir: '.',
  testIgnore: '**/node_modules/**',
  use,
  webServer: {
    command: 'npx vite --port 3200 --strictPort',
    url: 'http://localhost:3200/package.json',
    reuseExistingServer: true,
  },
  projects: [
    { name: 'labs', testMatch: 'labs/*/tests/*.spec.js', use },
    { name: 'experiments', testMatch: 'labs/*/experiment/*.spec.js', use },
    { name: 'tooling', testMatch: 'tools/tests/*.spec.js', use },
  ],
});
