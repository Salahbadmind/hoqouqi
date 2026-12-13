import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { APP_NAME } from '@/src/config/app.ts';
import { AppProvider, useApp } from '@/src/providers/AppContext.tsx';
import { ErrorBoundary } from '@/src/components/common/ErrorBoundary.tsx';
import { LoadingState, ToastContainer } from '@/src/components/ui/Primitives.tsx';

const HomePage = lazy(() =>
  import('@/src/pages/HomePage.tsx').then((m) => ({ default: m.HomePage }))
);
const DirectoryPage = lazy(() =>
  import('@/src/pages/DirectoryPage.tsx').then((m) => ({ default: m.DirectoryPage }))
);
const ProfessionalProfilePage = lazy(() =>
  import('@/src/pages/ProfessionalProfilePage.tsx').then((m) => ({
    default: m.ProfessionalProfilePage,
  }))
);
const AboutPage = lazy(() =>
  import('@/src/pages/AboutPage.tsx').then((m) => ({ default: m.AboutPage }))
);
const FaqPage = lazy(() =>
  import('@/src/pages/FaqPage.tsx').then((m) => ({ default: m.FaqPage }))
);
const ContactPage = lazy(() =>
  import('@/src/pages/ContactPage.tsx').then((m) => ({ default: m.ContactPage }))
);
const LegalPage = lazy(() =>
  import('@/src/pages/LegalPage.tsx').then((m) => ({ default: m.LegalPage }))
);
const AuthPage = lazy(() =>
  import('@/src/pages/AuthPage.tsx').then((m) => ({ default: m.AuthPage }))
);
const OnboardingPage = lazy(() =>
  import('@/src/pages/OnboardingPage.tsx').then((m) => ({ default: m.OnboardingPage }))
);
const ProfessionalEditorPage = lazy(() =>
  import('@/src/pages/dashboard/ProfessionalEditorPage.tsx').then((m) => ({
    default: m.ProfessionalEditorPage,
  }))
);
const VerificationPage = lazy(() =>
  import('@/src/pages/dashboard/VerificationPage.tsx').then((m) => ({
    default: m.VerificationPage,
  }))
);
const SettingsPage = lazy(() =>
  import('@/src/pages/dashboard/SettingsPage.tsx').then((m) => ({ default: m.SettingsPage }))
);
const AdminPage = lazy(() =>
  import('@/src/pages/dashboard/AdminPage.tsx').then((m) => ({ default: m.AdminPage }))
);

function DashboardIndexRedirect() {
  const { authReady, sessionUser, userProfile, isAdmin, t } = useApp();
  if (!authReady) return <LoadingState message={t.common.loading} />;
  if (!sessionUser) return <Navigate to="/auth" replace />;
  if (isAdmin) return <Navigate to="/dashboard/admin" replace />;
  if (!userProfile) return <Navigate to="/onboarding" replace />;
  if (userProfile.role === 'professional') return <Navigate to="/dashboard/profile" replace />;
  return <Navigate to="/dashboard/settings" replace />;
}

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { authReady, sessionUser, userProfile, isAdmin, t } = useApp();
  if (!authReady) return <LoadingState message={t.common.loading} />;
  if (!sessionUser) return <Navigate to="/auth" replace />;
  if (!isAdmin) {
    if (userProfile?.role === 'professional') {
      return <Navigate to="/dashboard/profile" replace />;
    }
    return <Navigate to="/professionals" replace />;
  }
  return <>{children}</>;
}

function AppRoutes() {
  const { toasts, dismissToast, t } = useApp();

  useEffect(() => {
    if (APP_NAME && APP_NAME !== 'Al-Mizan Legal') {
      document.title = APP_NAME;
    }
  }, []);

  return (
    <>
      <Suspense fallback={<LoadingState message={t.common.loading} />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/professionals" element={<DirectoryPage />} />
          <Route path="/professionals/:id" element={<ProfessionalProfilePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route path="/contact" element={<ContactPage />} />

          <Route path="/legal/terms" element={<LegalPage kind="terms" />} />
          <Route path="/legal/privacy" element={<LegalPage kind="privacy" />} />
          <Route path="/legal/cookies" element={<LegalPage kind="cookies" />} />
          <Route
            path="/legal/professional-conditions"
            element={<LegalPage kind="professional-conditions" />}
          />
          <Route path="/legal/documents" element={<LegalPage kind="documents" />} />
          <Route path="/legal/disputes" element={<LegalPage kind="disputes" />} />

          <Route path="/auth" element={<AuthPage />} />
          <Route path="/onboarding" element={<OnboardingPage />} />

          <Route path="/dashboard" element={<DashboardIndexRedirect />} />
          <Route path="/dashboard/profile" element={<ProfessionalEditorPage />} />
          <Route path="/dashboard/verification" element={<VerificationPage />} />
          <Route path="/dashboard/settings" element={<SettingsPage />} />
          <Route
            path="/dashboard/admin"
            element={
              <RequireAdmin>
                <AdminPage />
              </RequireAdmin>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AppProvider>
    </ErrorBoundary>
  );
}
