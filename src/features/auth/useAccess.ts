import { useEffect, useState } from 'react';
import type { QueryClient } from '@tanstack/react-query';
import { client } from '../../lib/supabase/client';
type Access = 'loading' | 'guest' | 'private' | 'error';
export function useAccess(cache: QueryClient) {
  const [access, set] = useState<Access>('loading');
  useEffect(() => {
    const auth = client?.auth;
    if (!auth) {
      set('error');
      return;
    }
    let revision = 0;
    let owner: string | undefined;
    let timer: ReturnType<typeof setTimeout>;
    const { data } = auth.onAuthStateChange((_event, session) => {
      const current = ++revision;
      clearTimeout(timer);
      if (!session || owner !== session.user.id) cache.clear();
      owner = session?.user.id;
      if (!session) {
        set('guest');
        return;
      }
      set('loading');
      // Keep remote validation outside the auth listener's lock.
      void Promise.resolve().then(async () => {
        try {
          const { data, error } = await auth.getUser(session.access_token);
          if (current !== revision) return;
          if (error || data.user?.id !== session.user.id) {
            cache.clear();
            set(
              error?.status === 401 || error?.status === 403
                ? 'guest'
                : 'error',
            );
            return;
          }
          const ttl = (session.expires_at ?? 0) * 1000 - Date.now();
          if (ttl <= 0) {
            cache.clear();
            set('guest');
            return;
          }
          set('private');
          timer = setTimeout(() => {
            cache.clear();
            set('guest');
          }, ttl);
        } catch {
          if (current === revision) {
            cache.clear();
            set('error');
          }
        }
      });
    });
    return () => {
      revision++;
      clearTimeout(timer);
      data.subscription.unsubscribe();
    };
  }, [cache]);
  return access;
}
