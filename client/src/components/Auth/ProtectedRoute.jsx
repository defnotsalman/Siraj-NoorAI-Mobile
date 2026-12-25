import { Navigate, useLocation } from "react-router-dom";
import useAuth from "../../hooks/useAuth";

function ProtectedRoute({ children }) {
  const { user, loading, profile } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="surface-night flex h-screen items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-[#F5A623] border-t-transparent"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // If the user is an admin, they should not access the user portal.
  if (profile?.is_admin) {
    return <Navigate to="/admin" replace />;
  }

  // Profile completion redirect logic:
  // If a user has registered but hasn't completed their profile, we force them to /complete-profile.
  // We check location.pathname to avoid an infinite redirect loop if they are already on that page.
  // Legacy support: If an old profile has a displayName but no profileComplete flag, we consider it complete.
  if ((!profile || (!profile.profileComplete && !profile.displayName)) && location.pathname !== "/complete-profile") {
    return <Navigate to="/complete-profile" replace />;
  }

  return children;
}

export default ProtectedRoute;