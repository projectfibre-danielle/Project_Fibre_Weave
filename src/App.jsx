import { Toaster } from "@/components/ui/toaster"
import { Toaster as SonnerToaster } from "@/components/ui/sonner"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import { ThemeProvider } from '@/components/ThemeProvider';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ProtectedRoute from '@/components/ProtectedRoute';
import SiteFooter from '@/components/SiteFooter';
import LoomSquirrelLoader from '@/components/weaving/LoomSquirrelLoader';
import ErrorBoundary from '@/components/ErrorBoundary';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
import Landing from '@/pages/Landing';
import DraftEditor from '@/pages/DraftEditor';
import Library from '@/pages/Library';
import WeavingCompanion from '@/pages/WeavingCompanion';
import WarpingCompanion from '@/pages/WarpingCompanion';
import YarnStash from '@/pages/YarnStash';
import PrivacyPolicy from '@/pages/PrivacyPolicy';
import About from '@/pages/About';
import Contact from '@/pages/Contact';
import CompletedProject from '@/pages/CompletedProject';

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
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/privacy" element={<PrivacyPolicy />} />
      <Route path="/about" element={<About />} />
      <Route path="/contact" element={<Contact />} />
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
  );
};

function App() {
  return (
    <ThemeProvider>
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router basename={import.meta.env.BASE_URL}>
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
        </Router>
        <Toaster />
        <SonnerToaster />
      </QueryClientProvider>
    </AuthProvider>
    </ThemeProvider>
  )
}

export default App
