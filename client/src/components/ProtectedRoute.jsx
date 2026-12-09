// client/src/components/ProtectedRoute.jsx
import { Navigate, useLocation } from "react-router-dom";
import { homeFor, useAuth } from "../context/AuthContext";

// Guests go to /login (and come back after logging in).
// Logged-in users without the right role go to their own home:
// customer -> store, employee -> employee dashboard, admin -> admin dashboard.
export default function ProtectedRoute({ roles, children }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }
  if (roles && !roles.includes(user.role))
    return <Navigate to={homeFor(user)} replace />;
  return children;
}
