import { Suspense, lazy } from 'react';
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClientInstance } from '@/lib/query-client';
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import { ThemeProvider } from '@/components/ThemeProvider';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ProtectedRoute from '@/components/ProtectedRoute';
import SiteFooter from '@/components/SiteFooter';
import LoomSquirrelLoader from '@/components/weaving/LoomSquirrelLoader';
import ErrorBoundary from '@/components/ErrorBoundary';
import { DiagnosticProvider } from '@/lib/DiagnosticContext';
import { TryDraftProvider } from '@/lib/TryDraftContext';

const Login = lazy(() => import('@/pages/Login'));
const Register = lazy(() => import('@/pages/Register'));
const ForgotPassword = lazy(() => import('@/pages/ForgotPassword'));
const ResetPassword = lazy(() => import('@/pages/ResetPassword'));
const EmailChange = lazy(() => import('@/pages/EmailChange'));
const Landing = lazy(() => import('@/pages/Landing'));
const DraftEditor = lazy(() => import('@/pages/DraftEditor'));
const Library = lazy(() => import('@/pages/Library'));
const WeavingCompanion = lazy(() => import('@/pages/WeavingCompanion'));
const WarpingCompanion = lazy(() => import('@/pages/WarpingCompanion'));
const YarnStash = lazy(() => import('@/pages/YarnStash'));
const PrivacyPolicy = lazy(() => import('@/pages/PrivacyPolicy'));
const About = lazy(() => import('@/pages/About'));
const Contact = lazy(() => import('@/pages/Contact'));
const CompletedProject = lazy(() => import('@/pages/CompletedProject'));

const RouteFallback = () => (
  <div className="flex flex-1 items-center justify-center bg-background p-6">
    <div className="h-7 w-7 animate-spin rounded-full border-2 border-primary/30 border-t-primary" aria-label="Loading page" />
  </div>
);

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-background p-6">
        <LoomSquirrelLoader size="lg" label="Loading Project Fibre: Weave..." />
      </div>
    );
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      navigateToLogin();
      return null;
    }
  }

  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/email-change" element={<EmailChange />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/try" element={<DraftEditor demoMode />} />
        <Route path="/try/warping" element={<WarpingCompanion demoMode />} />
        <Route path="/try/weaving" element={<WeavingCompanion demoMode />} />
        <Route path="/" element={<Landing />} />
        <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/login" replace />} />}>
          <Route path="/editor" element={<DraftEditor />} />
          <Route path="/library" element={<Library />} />
          <Route path="/stash" element={<YarnStash />} />
          <Route path="/companion/weaving/:draftId" element={<WeavingCompanion />} />
          <Route path="/companion/warping/:draftId" element={<WarpingCompanion />} />
          <Route path="/completed/:projectId" element={<CompletedProject />} />
        </Route>
        <Route path="*" element={<PageNotFound />} />
      </Routes>
    </Suspense>
  );
};

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <QueryClientProvider client={queryClientInstance}>
          <Router basename={import.meta.env.BASE_URL}>
            <TryDraftProvider>
              <DiagnosticProvider>
                <div className="min-h-screen flex flex-col bg-background">
                  <div className="flex-1 flex flex-col">
                    <ErrorBoundary
                      title="Something went wrong"
                      description="Try returning to the page or refreshing your browser — your saved drafts remain safe."
                    >
                      <AuthenticatedApp />
                    </ErrorBoundary>
                  </div>
                  <SiteFooter />
                </div>
              </DiagnosticProvider>
            </TryDraftProvider>
          </Router>
          <Toaster />
          <SonnerToaster />
        </QueryClientProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
