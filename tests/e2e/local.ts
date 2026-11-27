import { execFileSync } from 'node:child_process';
import { createClient } from '@supabase/supabase-js';
export function localBackend() {
  const workdir = process.env.PREVISTO_TEST_SUPABASE_WORKDIR;
  const raw = execFileSync(
    'pnpm',
    [
      'exec',
      'supabase',
      'status',
      '-o',
      'env',
      ...(workdir ? ['--workdir', workdir] : []),
    ],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
  );
  const values = Object.fromEntries(
    Array.from(raw.matchAll(/^([A-Z_]+)="([^"\n]+)"$/gm), (m) => [m[1], m[2]]),
  );
  const url = values.API_URL;
  if (
    url !== 'http://127.0.0.1:54321' ||
    !values.ANON_KEY ||
    !values.SERVICE_ROLE_KEY
  )
    throw Error('Supabase local indisponível para E2E.');
  return {
    url,
    key: values.ANON_KEY,
    admin: createClient(url, values.SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    }),
  };
}
