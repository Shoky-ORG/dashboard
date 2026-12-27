import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '@/auth/AuthContext';
import { ProtectedRoute } from '@/auth/routeGuards';
import { AppLayout } from '@/components/layout/AppLayout';
import { LoadingState } from '@/components/ui/LoadingState';

// Route-level code splitting: staff download only the page they open
// (the course workspace is the largest chunk) instead of one bundle.
function lazyPage<T extends Record<string, React.ComponentType<any>>>(
  load: () => Promise<T>,
  name: keyof T,
) {
  return lazy(async () => {
    try {
      const mod = await load();
      return { default: mod[name] };
    } catch (error) {
      // A deploy can retire the chunk an already-open tab asks for.
      // Reload once to pick up the new shell instead of crashing.
      const key = 'shoky-chunk-reload';
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, '1');
        window.location.reload();
        return new Promise<never>(() => {});
      }
      throw error;
    }
  });
}

const LoginPage = lazyPage(() => import('@/pages/auth/LoginPage'), 'LoginPage');
const ForgotPasswordPage = lazyPage(() => import('@/pages/auth/ForgotPasswordPage'), 'ForgotPasswordPage');
const ResetPasswordPage = lazyPage(() => import('@/pages/auth/ResetPasswordPage'), 'ResetPasswordPage');
const DashboardPage = lazyPage(() => import('@/pages/dashboard/DashboardPage'), 'DashboardPage');
const CoursesListPage = lazyPage(() => import('@/pages/courses/CoursesListPage'), 'CoursesListPage');
const CourseDetailsPage = lazyPage(() => import('@/pages/courses/CourseDetailsPage'), 'CourseDetailsPage');
const UsersListPage = lazyPage(() => import('@/pages/users/UsersListPage'), 'UsersListPage');
const StudentProfilesPage = lazyPage(() => import('@/pages/students/StudentProfilesPage'), 'StudentProfilesPage');
const NotificationsPage = lazyPage(() => import('@/pages/notifications/NotificationsPage'), 'NotificationsPage');
const ProfilePage = lazyPage(() => import('@/pages/profile/ProfilePage'), 'ProfilePage');
const AppReleasePage = lazyPage(() => import('@/pages/settings/AppReleasePage'), 'AppReleasePage');

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <Suspense fallback={<LoadingState message="Loading..." />}>
        <Routes>
          {/* Public Auth Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/activate" element={<ForgotPasswordPage activation />} />
          <Route path="/set-password" element={<ResetPasswordPage activation />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/reset-password/:sessionId" element={<ResetPasswordPage />} />

          {/* Protected Dashboard Shell Routes */}
          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/courses" element={<CoursesListPage />} />
            <Route path="/courses/:id" element={<CourseDetailsPage />} />
            <Route path="/users" element={<ProtectedRoute action="users.view"><UsersListPage /></ProtectedRoute>} />
            <Route path="/student-profiles" element={<ProtectedRoute action="students.view_all_profiles"><StudentProfilesPage /></ProtectedRoute>} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/settings/app-release" element={<ProtectedRoute action="app_release.manage"><AppReleasePage /></ProtectedRoute>} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Suspense>
    </AuthProvider>
  );
};

export default App;
