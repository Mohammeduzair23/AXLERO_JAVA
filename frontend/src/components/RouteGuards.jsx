import { Navigate, Outlet, useLocation, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import NotFoundPage from '../pages/NotFoundPage';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function CheckingSession() {
  return (
    <p className="loading-line" role="status" style={{ padding: '2rem' }}>
      Checking your session…
    </p>
  );
}

/** Pages that need a signed-in user. Remembers where the person was heading. */
export function ProtectedRoute() {
  const { isAuthenticated, isChecking } = useAuth();
  const location = useLocation();
  if (isChecking) return <CheckingSession />;
  return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace state={{ from: location }} />;
}

/** Login and signup: signed-in users are sent on to where they were going (or home). */
export function PublicOnlyRoute() {
  const { isAuthenticated, isChecking } = useAuth();
  const location = useLocation();
  if (isChecking) return <CheckingSession />;
  if (!isAuthenticated) return <Outlet />;
  return <Navigate to={location.state?.from?.pathname ?? '/'} replace />;
}

/** Wraps a page whose address holds ids: an id that is not a UUID can never exist, so show "not found" right away. */
export function UuidParams({ children }) {
  const params = useParams();
  return Object.values(params).every((value) => UUID.test(value)) ? children : <NotFoundPage />;
}