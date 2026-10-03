import { createBrowserRouter } from 'react-router-dom';
import { ProtectedRoute, PublicRoute } from './ProtectedRoute';
import Layout from '@/shared/components/layout/Layout';
import DashboardPage from '@/pages/DashboardPage';
import LoginPage from '@/pages/LoginPage';
import RegisterPage from '@/pages/RegisterPage';
import AuthCallbackPage from '@/pages/AuthCallbackPage';
import OnboardingPage from '@/pages/OnboardingPage';
import PeoplePage from '@/pages/PeoplePage';
import PersonDetailPage from '@/pages/PersonDetailPage';
import PersonFormPage from '@/pages/PersonFormPage';
import GroupsPage from '@/pages/GroupsPage';
import GroupDetailPage from '@/pages/GroupDetailPage';
import GroupFormPage from '@/pages/GroupFormPage';
import CalendarPage from '@/pages/CalendarPage';
import SettingsPage from '@/pages/SettingsPage';
import NotFoundPage from '@/pages/NotFoundPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      {
        index: true,
        element: (
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'people',
        element: (
          <ProtectedRoute>
            <PeoplePage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'people/new',
        element: (
          <ProtectedRoute>
            <PersonFormPage mode="create" />
          </ProtectedRoute>
        ),
      },
      {
        path: 'people/:id',
        element: (
          <ProtectedRoute>
            <PersonDetailPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'people/:id/edit',
        element: (
          <ProtectedRoute>
            <PersonFormPage mode="edit" />
          </ProtectedRoute>
        ),
      },
      {
        path: 'groups',
        element: (
          <ProtectedRoute>
            <GroupsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'groups/new',
        element: (
          <ProtectedRoute>
            <GroupFormPage mode="create" />
          </ProtectedRoute>
        ),
      },
      {
        path: 'groups/:id/edit',
        element: (
          <ProtectedRoute>
            <GroupFormPage mode="edit" />
          </ProtectedRoute>
        ),
      },
      {
        path: 'groups/:id',
        element: (
          <ProtectedRoute>
            <GroupDetailPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'calendar',
        element: (
          <ProtectedRoute>
            <CalendarPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'settings',
        element: (
          <ProtectedRoute>
            <SettingsPage />
          </ProtectedRoute>
        ),
      },
      {
        // Catch-all inside Layout so a bad URL still renders the nav and gives
        // the user a way out, instead of React Router's raw ErrorBoundary.
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
  {
    path: '/auth',
    element: <PublicRoute />,
    children: [
      { path: 'login', element: <LoginPage /> },
      { path: 'register', element: <RegisterPage /> },
      { path: 'callback', element: <AuthCallbackPage /> },
    ],
  },
  {
    path: '/onboarding',
    element: <OnboardingPage />,
  },
]);
