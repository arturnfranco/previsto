import { lazy, Suspense, useState } from 'react';
import {
  BrowserRouter,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { client } from '../lib/supabase/client';
import { useAccess } from '../features/auth/useAccess';
import { Login } from '../features/auth/Login';
import { ThemePicker, useTheme } from '../features/settings/Theme';
import { CategorySettings } from '../features/categories/CategorySettings';
import { CardsPage } from '../features/cards/CardsPage';
import { PurchasesPage } from '../features/purchases/PurchasesPage';
import { SubscriptionsPage } from '../features/subscriptions/SubscriptionsPage';
const DashboardPage = lazy(() => import('../features/dashboard/DashboardPage'));
const pages = [
  ['/dashboard', 'Dashboard'],
  ['/parceladas', 'Parceladas'],
  ['/assinaturas', 'Assinaturas'],
  ['/cartoes', 'Cartões'],
  ['/configuracoes', 'Configurações'],
] as const;
function Navigation({ cache }: { cache: QueryClient }) {
  const access = useAccess(cache);
  const theme = useTheme();
  const location = useLocation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  async function logout() {
    setBusy(true);
    setError(false);
    try {
      const result = await client?.auth.signOut({ scope: 'local' });
      setError(!!result?.error);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  if (access === 'error')
    return (
      <main>
        <p role="alert">Não foi possível verificar o acesso.</p>
        <button onClick={() => window.location.reload()}>
          Tentar novamente
        </button>
      </main>
    );
  if (access === 'loading')
    return <main role="status">Verificando sessão…</main>;
  if (access === 'guest')
    return location.pathname === '/login' ? (
      <Login />
    ) : (
      <Navigate replace to="/login" state={{ from: location.pathname }} />
    );
  const from = pages.find(([path]) => path === location.state?.from)?.[0];
  return (
    <div className="shell">
      <aside>
        <span className="brand">Previsto</span>
        <nav aria-label="Módulos">
          {pages.map(([path, name]) => (
            <NavLink key={path} to={path}>
              {name}
            </NavLink>
          ))}
        </nav>
        <button onClick={logout} disabled={busy}>
          Sair
        </button>
        {error && <p role="alert">Não foi possível sair. Tente novamente.</p>}
      </aside>
      <main>
        <Routes>
          {pages.map(([path, name]) => (
            <Route
              key={path}
              path={path}
              element={
                <>
                  <h1>{name}</h1>
                  {path === '/dashboard' && (
                    <Suspense
                      fallback={<p role="status">Carregando projeções…</p>}
                    >
                      <DashboardPage />
                    </Suspense>
                  )}
                  {path === '/cartoes' && <CardsPage />}
                  {path === '/parceladas' && <PurchasesPage />}
                  {path === '/assinaturas' && <SubscriptionsPage />}
                  {path === '/configuracoes' && (
                    <>
                      <ThemePicker {...theme} />
                      <CategorySettings />
                    </>
                  )}
                </>
              }
            />
          ))}
          <Route
            path="*"
            element={<Navigate replace to={from ?? '/dashboard'} />}
          />
        </Routes>
      </main>
    </div>
  );
}
export function App() {
  const [cache] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={cache}>
      <BrowserRouter>
        <Navigation cache={cache} />
      </BrowserRouter>
    </QueryClientProvider>
  );
}
