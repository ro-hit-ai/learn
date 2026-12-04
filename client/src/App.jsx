import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import AppShell from './components/AppShell.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { Loading } from './components/PageState.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Roadmap from './pages/Roadmap.jsx';
import ModulePage from './pages/ModulePage.jsx';
import AssessmentPage from './pages/AssessmentPage.jsx';
import ResultsPage from './pages/ResultsPage.jsx';
import ReviewPage from './pages/ReviewPage.jsx';
import ProjectPage from './pages/ProjectPage.jsx';
import NotesPage from './pages/NotesPage.jsx';
import NotFound from './pages/NotFound.jsx';

// The lesson page pulls in Monaco and Sandpack, so it is loaded only when needed.
const LessonPage = lazy(() => import('./pages/LessonPage.jsx'));
const ScratchpadPage = lazy(() => import('./pages/ScratchpadPage.jsx'));

function GuestOnly({ children }) {
  const { status } = useAuth();
  if (status === 'loading') return <Loading />;
  return status === 'authed' ? <Navigate to="/" replace /> : children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
      <Route path="/register" element={<GuestOnly><RegisterPage /></GuestOnly>} />
      <Route element={<ProtectedRoute><AppShell /></ProtectedRoute>}>
        <Route index element={<Dashboard />} />
        <Route path="roadmap" element={<Roadmap />} />
        <Route path="modules/:slug" element={<ModulePage />} />
        <Route path="modules/:slug/project" element={<ProjectPage />} />
        <Route path="lessons/:slug" element={<Suspense fallback={<Loading />}><LessonPage /></Suspense>} />
        <Route path="assessments/:id" element={<AssessmentPage />} />
        <Route path="assessments/:id/attempts/:attemptId" element={<ResultsPage />} />
        <Route path="review" element={<ReviewPage />} />
        <Route path="notes" element={<NotesPage />} />
        <Route path="scratchpad" element={<Suspense fallback={<Loading />}><ScratchpadPage /></Suspense>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
