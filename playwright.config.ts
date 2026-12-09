import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4321' },
  webServer: { command: 'npm run preview -- --port 4321', url: 'http://localhost:4321', reuseExistingServer: !process.env.CI },
  projects: [
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
    { name: 'mobile-escuro', use: { ...devices['Pixel 7'], colorScheme: 'dark' } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
  ],
});
