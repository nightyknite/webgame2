import { defineConfig, devices } from '@playwright/test'
import { siteBase } from './site-base'

const root = `http://127.0.0.1:4173${siteBase}`

export default defineConfig({
  testDir: './e2e',
  use: { baseURL: root, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop-chromium', use: devices['Desktop Chrome'] },
    { name: 'mobile-chromium', use: devices['Pixel 7'] },
    { name: 'mobile-webkit', use: devices['iPhone 13'] },
  ],
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: root,
  },
})
