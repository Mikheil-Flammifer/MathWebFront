import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import useAuthStore from './store/authStore'
import AdminRoute from './components/layout/AdminRoute'
import ErrorBoundary from './components/common/ErrorBoundary'
import PageLoader from './components/common/PageLoader'
import BackendWakeUp from './components/common/BackendWakeUp'

// Auth pages
import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'
import VerifyOtpPage from './pages/auth/VerifyOtpPage'
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage'
import ResetPasswordPage from './pages/auth/ResetPasswordPage'

// Eager main pages
import HomePage from './pages/home/HomePage'
import SubscriptionPage from './pages/subscription/SubscriptionPage'
import ProfilePage from './pages/profile/ProfilePage'
import NotificationsPage from './pages/notification/NotificationsPage'

// Public pages
import LandingPage from './pages/landing/LandingPage'
import TermsPage from './pages/legal/TermsPage'
import PrivacyPage from './pages/legal/PrivacyPage'
import RefundPage from './pages/legal/RefundPage'
import NotFoundPage from './pages/error/NotFoundPage'

// Layout
import MainLayout from './components/layout/MainLayout'
import PublicLayout from './components/layout/PublicLayout'
import StaffRoute from './components/layout/StaffRoute'

// Lazy pages (heavy libraries or staff/admin only)
const VideoPlayerPage = lazy(() => import('./pages/video/VideoPlayerPage'))          // react-player
const ProblemPage = lazy(() => import('./pages/problem/ProblemPage'))                // KaTeX
const ProblemCatalogPage = lazy(() => import('./pages/problem/ProblemCatalogPage'))
const MistakesPage = lazy(() => import('./pages/progress/MistakesPage'))             // KaTeX
const ProgressPage = lazy(() => import('./pages/progress/ProgressPage'))
const QuestMapPage = lazy(() => import('./pages/quest/QuestMapPage'))
const QuestDetailPage = lazy(() => import('./pages/quest/QuestDetailPage'))
const QuestMapEditorPage = lazy(() => import('./pages/quest/QuestMapEditorPage'))
const AdminQuestsPage = lazy(() => import('./pages/quest/AdminQuestsPage'))
const AdminQuestCreatePage = lazy(() => import('./pages/quest/AdminQuestCreatePage'))
const AdminQuestSettingsPage = lazy(() => import('./pages/quest/AdminQuestSettingsPage'))
const AdminProblemCreatePage = lazy(() => import('./pages/problem/AdminProblemCreatePage')) // MathLive
const AdminProblemEditPage = lazy(() => import('./pages/problem/AdminProblemEditPage'))     // MathLive
const AdminVideosPage = lazy(() => import('./pages/video/AdminVideosPage'))
const AdminVideoCreatePage = lazy(() => import('./pages/video/AdminVideoCreatePage'))
const AdminVideoEditPage = lazy(() => import('./pages/video/AdminVideoEditPage'))
const AdminCategoriesPage = lazy(() => import('./pages/category/AdminCategoriesPage'))
const AdminUsersPage = lazy(() => import('./pages/user/AdminUsersPage'))
const ExamsPage = lazy(() => import('./pages/exams/ExamsPage'))
const HomeworkPage = lazy(() => import('./pages/homework/HomeworkPage'))
const HomeworkDetailPage = lazy(() => import('./pages/homework/HomeworkDetailPage'))
const HomeworkCreatePage = lazy(() => import('./pages/homework/HomeworkCreatePage'))

// Protected route wrapper
const ProtectedRoute = ({ children }) => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const location = useLocation()
  if (isAuthenticated) return children
  // remember where the visitor wanted to go, LoginPage sends them back there
  return (
    <Navigate
      to="/login"
      replace
      state={{ from: location.pathname + location.search }}
    />
  )
}

// Public only route (redirect if logged in)
const PublicRoute = ({ children }) => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  return !isAuthenticated ? children : <Navigate to="/home" replace />
}

// "/" shows the landing page to visitors and the app to logged-in users
const RootRoute = () => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  return isAuthenticated ? <Navigate to="/home" replace /> : <LandingPage />
}

export default function App() {
  const location = useLocation()

  return (
    // resetKey: navigating to another URL clears a caught error
    <ErrorBoundary resetKey={location.pathname}>
      <BackendWakeUp />
        <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Public pages with header and footer, open to everyone */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<RootRoute />} />
          <Route path="/subscribe" element={<SubscriptionPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/refund" element={<RefundPage />} />
        </Route>

        {/* Public routes */}
        <Route path="/login" element={
          <PublicRoute><LoginPage /></PublicRoute>
        } />
        <Route path="/register" element={
          <PublicRoute><RegisterPage /></PublicRoute>
        } />
        <Route path="/verify-otp" element={<VerifyOtpPage />} />
        <Route path="/forgot-password" element={
          <PublicRoute><ForgotPasswordPage /></PublicRoute>
        } />
        <Route path="/reset-password" element={
          <PublicRoute><ResetPasswordPage /></PublicRoute>
        } />

        {/* Protected routes with layout */}
        <Route element={
          <ProtectedRoute><MainLayout /></ProtectedRoute>
        }>
          <Route path="/home" element={<HomePage />} />
          <Route path="/videos/:id" element={<VideoPlayerPage />} />

          <Route path="/quests" element={<QuestMapPage />} />
          <Route path="/quests/:id" element={<QuestDetailPage />} />

          <Route path="/problems" element={<ProblemCatalogPage />} />
          <Route path="/problems/:id" element={<ProblemPage />} />
          <Route path="/progress" element={<ProgressPage />} />
          <Route path="/progress/mistakes" element={<MistakesPage />} />

          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/exams" element={<ExamsPage />} /><Route path="/exams/:id" element={<ExamsPage />} /><Route path="/homework" element={<HomeworkPage />} />
          <Route path="/homework/invitations" element={<HomeworkPage />} />
          <Route path="/homework/:id" element={<HomeworkDetailPage />} />

          <Route path="/profile" element={<ProfilePage />} />

          {/* Staff only: ADMIN or TEACHER */}
          <Route element={<StaffRoute />}>
            <Route path="/homework/new" element={<HomeworkCreatePage />} />
            <Route path="/admin/problems/new" element={<AdminProblemCreatePage />} />
            <Route path="/admin/problems/:id/edit" element={<AdminProblemEditPage />} />

            <Route path="/quests/:id/edit" element={<QuestMapEditorPage />} />
            <Route path="/admin/quests" element={<AdminQuestsPage />} />
            <Route path="/admin/quests/new" element={<AdminQuestCreatePage />} />
            <Route path="/admin/quests/:id/settings" element={<AdminQuestSettingsPage />} />

            <Route path="/admin/videos" element={<AdminVideosPage />} />
            <Route path="/admin/videos/new" element={<AdminVideoCreatePage />} />
            <Route path="/admin/videos/:id/edit" element={<AdminVideoEditPage />} />
          </Route>

          {/* Admin only */}
          <Route element={<AdminRoute />}>
            <Route path="/admin/categories" element={<AdminCategoriesPage />} />
            <Route path="/admin/users" element={<AdminUsersPage />} />
          </Route>
        </Route>


        {/* Catch all */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      </Suspense>
    </ErrorBoundary>
  )
}
