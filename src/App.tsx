import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { RouterProvider } from 'react-router-dom';
import { SpeedInsights } from '@vercel/speed-insights/react';
import AuroraBackground from '@/components/background/AuroraBackground';
import ErrorBoundary from '@/components/ErrorBoundary';
import { AuthProvider } from '@/contexts/AuthContext';
import { UIProvider } from '@/contexts/UIContext';
import { router } from '@/routes';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      // With a phone and a laptop on the same account, coming back to a tab is
      // the moment you most need fresh data.
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
      refetchOnMount: false,
      staleTime: 20_000,
      gcTime: 5 * 60_000,
    },
  },
});

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <UIProvider>
          <AuthProvider>
            <AuroraBackground />
            <RouterProvider router={router} />
            <Toaster
              position="bottom-right"
              toastOptions={{
                duration: 3800,
                style: {
                  background: 'rgb(24,29,51)',
                  color: '#F8FAFC',
                  border: '1px solid rgba(255,255,255,0.15)',
                  borderRadius: '16px',
                  boxShadow: '0 20px 60px -20px rgba(2,6,23,0.9)',
                  fontSize: '13.5px',
                  padding: '12px 16px',
                },
                success: { iconTheme: { primary: '#22C55E', secondary: '#0F172A' } },
                error: { iconTheme: { primary: '#EF4444', secondary: '#0F172A' } },
              }}
            />
            <SpeedInsights />
          </AuthProvider>
        </UIProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
