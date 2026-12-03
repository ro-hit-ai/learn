import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Loading } from './PageState.jsx';

export default function ProtectedRoute({ children }) {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <Loading label="Checking your session..." />;
  if (status === 'guest') return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}
