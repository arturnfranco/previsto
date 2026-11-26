import { defineConfig } from '@playwright/test';
import { localBackend } from './tests/e2e/local';
const { url, key } = localBackend();
export default defineConfig({
  testDir: 'tests/e2e',
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:5199' },
  webServer: {
    command: 'pnpm dev --port 5199 --strictPort --mode test',
    url: 'http://127.0.0.1:5199',
    env: { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key },
  },
});
