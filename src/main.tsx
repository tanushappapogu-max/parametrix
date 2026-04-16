import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import {
  createBrowserRouter,
  Navigate,
  RouterProvider,
} from 'react-router-dom';
import App from '@/App.tsx';
import '@/index.css';
import { ErrorView } from '@/views/ErrorView.tsx';
import { PromptView } from '@/views/PromptView.tsx';
import { HistoryView } from '@/views/HistoryView.tsx';
import EditorView from '@/views/EditorView.tsx';
import CompetitionView from '@/views/CompetitionView.tsx';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/contexts/AuthProvider.tsx';
import { Toaster } from '@/components/ui/toaster.tsx';
import { TooltipProvider } from '@/components/ui/tooltip.tsx';
import { ModeProvider } from '@/contexts/ModeContext.tsx';

const queryClient = new QueryClient();

// Competition mode — a Vite build flag (`--mode competition`) that
// turns the app into an offline, no-GenAI, no-network CAD editor for
// the TSA competition. When true we swap the root route and skip the
// AuthProvider so Supabase / OpenRouter never get touched.
const COMPETITION_MODE = import.meta.env.VITE_COMPETITION_MODE === 'true';

// Standalone router for competition mode — no AuthProvider, no
// ModeProvider, no chat UI. Anything a proctor might see on-screen
// stays strictly offline.
const competitionRouter = createBrowserRouter(
  [
    {
      path: '/competition',
      element: <CompetitionView />,
      errorElement: <ErrorView />,
    },
    { path: '*', element: <Navigate to="/competition" replace /> },
  ],
  { future: { v7_relativeSplatPath: true } },
);

// Normal app router — chat / editor / history flows. Still exposes
// /competition as a sibling so a dev build can preview the mode
// without a full rebuild.
const appRouter = createBrowserRouter(
  [
    {
      path: '/competition',
      element: <CompetitionView />,
      errorElement: <ErrorView />,
    },
    {
      path: '/',
      element: <App />,
      errorElement: <ErrorView />,
      children: [
        {
          path: '/',
          element: <PromptView />,
          errorElement: <ErrorView />,
        },
        {
          path: '/editor/:id',
          element: <EditorView />,
          errorElement: <ErrorView />,
        },
        {
          path: '/history',
          errorElement: <ErrorView />,
          element: <HistoryView />,
        },
        { path: '*', element: <Navigate to="/" replace /> },
      ],
    },
  ],
  { future: { v7_relativeSplatPath: true } },
);

// Register offline service worker ONLY in competition mode. In normal
// development / prod modes we never want the SW intercepting auth or
// chat requests.
if (
  COMPETITION_MODE &&
  'serviceWorker' in navigator &&
  typeof window !== 'undefined'
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/competition-sw.js')
      .catch((err) =>
        console.warn('[competition] service worker registration failed', err),
      );
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {COMPETITION_MODE ? (
      // Offline build — no AuthProvider, no QueryClientProvider, no
      // ModeProvider. Nothing that could hit the network.
      <TooltipProvider delayDuration={0}>
        <Toaster />
        <RouterProvider
          router={competitionRouter}
          future={{ v7_startTransition: true }}
        />
      </TooltipProvider>
    ) : (
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ModeProvider>
            <TooltipProvider delayDuration={0}>
              <Toaster />
              <RouterProvider
                router={appRouter}
                future={{ v7_startTransition: true }}
              />
            </TooltipProvider>
          </ModeProvider>
        </AuthProvider>
      </QueryClientProvider>
    )}
  </StrictMode>,
);
