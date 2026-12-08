import { lazy } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ErrorBoundary, ProtectedRoute } from '@/components/common'
import { AuthProvider, MotionProvider } from '@/contexts'
import { PublicLayout, WorkspaceLayout } from '@/layouts'

const LandingPage = lazy(() => import('@/pages/public/LandingPage'))
const LoginPage = lazy(() => import('@/pages/public/LoginPage'))
const RegisterPage = lazy(() => import('@/pages/public/RegisterPage'))
const AdminLoginPage = lazy(() => import('@/pages/public/AdminLoginPage'))
const ResetPasswordPage = lazy(() => import('@/pages/public/ResetPasswordPage'))

const StudentDashboardPage = lazy(() => import('@/pages/student/StudentDashboardPage'))
const StudentComplaintsPage = lazy(() => import('@/pages/student/StudentComplaintsPage'))
const StudentAssistantPage = lazy(() => import('@/pages/student/StudentAssistantPage'))
const StudentMapPage = lazy(() => import('@/pages/student/StudentMapPage'))
const StudentOpportunitiesPage = lazy(
  () => import('@/pages/student/StudentOpportunitiesPage'),
)
const StudentProfilePage = lazy(() => import('@/pages/student/StudentProfilePage'))

const AdminDashboardPage = lazy(() => import('@/pages/admin/AdminDashboardPage'))
const AdminComplaintsPage = lazy(() => import('@/pages/admin/AdminComplaintsPage'))
const AdminAnalyticsPage = lazy(() => import('@/pages/admin/AdminAnalyticsPage'))
const AdminStudentsPage = lazy(() => import('@/pages/admin/AdminStudentsPage'))
const AdminEventsPage = lazy(() => import('@/pages/admin/AdminEventsPage'))

const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'))

export function App() {
  return (
    <ErrorBoundary fallbackTitle="CAMPUSX failed to initialize">
      <AuthProvider>
        <MotionProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<PublicLayout />}>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/admin/login" element={<AdminLoginPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>

              <Route
                path="/student"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <WorkspaceLayout workspace="student" />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="/student/dashboard" replace />} />
                <Route path="dashboard" element={<StudentDashboardPage />} />
                <Route path="complaints" element={<StudentComplaintsPage />} />
                <Route path="assistant" element={<StudentAssistantPage />} />
                <Route path="map" element={<StudentMapPage />} />
                <Route path="opportunities" element={<StudentOpportunitiesPage />} />
                <Route path="profile" element={<StudentProfilePage />} />
              </Route>

              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <WorkspaceLayout workspace="admin" />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="dashboard" element={<AdminDashboardPage />} />
                <Route path="complaints" element={<AdminComplaintsPage />} />
                <Route path="analytics" element={<AdminAnalyticsPage />} />
                <Route path="students" element={<AdminStudentsPage />} />
                <Route path="events" element={<AdminEventsPage />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </MotionProvider>
      </AuthProvider>
    </ErrorBoundary>
  )
}

export default App
