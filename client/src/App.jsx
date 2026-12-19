import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import AppShell from './components/AppShell.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { Loading } from './components/PageState.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import Dashboard from './pages/Dashboard.jsx';
import NotFound from './pages/NotFound.jsx';

// Each page below downloads only when you first open it, so the first screen loads faster.
// (The lesson and scratchpad pages pull in Monaco and Sandpack; the others share the Markdown reader.)
const LessonPage = lazy(() => import('./pages/LessonPage.jsx'));
const ScratchpadPage = lazy(() => import('./pages/ScratchpadPage.jsx'));
const Roadmap = lazy(() => import('./pages/Roadmap.jsx'));
const ModulePage = lazy(() => import('./pages/ModulePage.jsx'));
const AssessmentPage = lazy(() => import('./pages/AssessmentPage.jsx'));
const ResultsPage = lazy(() => import('./pages/ResultsPage.jsx'));
const ReviewPage = lazy(() => import('./pages/ReviewPage.jsx'));
const ProjectPage = lazy(() => import('./pages/ProjectPage.jsx'));
const NotesPage = lazy(() => import('./pages/NotesPage.jsx'));

const later = (page) => <Suspense fallback={<Loading />}>{page}</Suspense>;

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
        <Route path="roadmap" element={later(<Roadmap />)} />
        <Route path="modules/:slug" element={later(<ModulePage />)} />
        <Route path="modules/:slug/project" element={later(<ProjectPage />)} />
        <Route path="lessons/:slug" element={later(<LessonPage />)} />
        <Route path="assessments/:id" element={later(<AssessmentPage />)} />
        <Route path="assessments/:id/attempts/:attemptId" element={later(<ResultsPage />)} />
        <Route path="review" element={later(<ReviewPage />)} />
        <Route path="notes" element={later(<NotesPage />)} />
        <Route path="scratchpad" element={later(<ScratchpadPage />)} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
