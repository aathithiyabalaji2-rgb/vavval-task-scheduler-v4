import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import AppLayout from '@/layouts/AppLayout';
import BootScreen from '@/components/BootScreen';
import ProtectedRoute, { PublicOnlyRoute } from './ProtectedRoute';

const Login = lazy(() => import('@/pages/Login'));
const Register = lazy(() => import('@/pages/Register'));
const Dashboard = lazy(() => import('@/pages/Dashboard'));
const Tasks = lazy(() => import('@/pages/Tasks'));
const CalendarPage = lazy(() => import('@/pages/CalendarPage'));
const Analytics = lazy(() => import('@/pages/Analytics'));
const HistoryPage = lazy(() => import('@/pages/HistoryPage'));
const SettingsPage = lazy(() => import('@/pages/SettingsPage'));
const NotFound = lazy(() => import('@/pages/NotFound'));
const ServerError = lazy(() => import('@/pages/ServerError'));

const withSuspense = (node: React.ReactNode) => (
  <Suspense fallback={<BootScreen message="Loading module" />}>{node}</Suspense>
);

export const router = createBrowserRouter([
  {
    element: <PublicOnlyRoute />,
    children: [
      { path: '/login', element: withSuspense(<Login />) },
      { path: '/register', element: withSuspense(<Register />) },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: '/', element: <Navigate to="/dashboard" replace /> },
          { path: '/dashboard', element: withSuspense(<Dashboard />) },
          { path: '/tasks', element: withSuspense(<Tasks />) },
          { path: '/calendar', element: withSuspense(<CalendarPage />) },
          { path: '/analytics', element: withSuspense(<Analytics />) },
          { path: '/history', element: withSuspense(<HistoryPage />) },
          { path: '/settings', element: withSuspense(<SettingsPage />) },
        ],
      },
    ],
  },
  { path: '/500', element: withSuspense(<ServerError />) },
  { path: '*', element: withSuspense(<NotFound />) },
]);
