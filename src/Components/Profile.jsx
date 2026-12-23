import { useEffect, useState } from "react";
import { IoLogOutOutline, IoPersonOutline } from "react-icons/io5";
import { signInWithGoogle, logout, onAuthChange } from "../firebase";

function getAuthErrorMessage(err) {
  switch (err?.code) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return null;
    case "auth/popup-blocked":
      return "Popup was blocked by your browser. Allow popups for this site and try again.";
    case "auth/unauthorized-domain":
      return `Domain "${window.location.hostname}" is not authorized in Firebase Console → Authentication → Settings → Authorized domains.`;
    case "auth/operation-not-allowed":
      return "Google sign-in is disabled. Enable it in Firebase Console → Authentication → Sign-in method → Google.";
    case "auth/configuration-not-found":
      return "Firebase Authentication is not configured yet for this project. Enable Authentication in Firebase Console.";
    case "auth/network-request-failed":
      return "Network error during sign-in. Check your internet connection or ad-blocker.";
    default:
      return err?.code
        ? `Sign-in failed (${err.code}).`
        : "Sign-in failed. Please try again.";
  }
}

export default function ProfilePage({ tasks = [] }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const unsub = onAuthChange((u) => {
      setUser(u);
      setLoading(false);
    });
    return () => unsub && unsub();
  }, []);

  const totalCount = tasks.length;
  const completedCount = tasks.filter((t) => t.status === "Completed").length;
  const importantCount = tasks.filter(
    (t) => t.important === "Yes" || t.important === true
  ).length;

  const handleLogin = async () => {
    setError(null);
    try {
      setLoading(true);
      await signInWithGoogle();
    } catch (err) {
      console.error("Google sign-in error:", err);
      const message = getAuthErrorMessage(err);
      if (message) setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setError(null);
    try {
      setLoading(true);
      await logout();
    } catch (err) {
      console.error(err);
      setError("Sign-out failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto py-4">
      <div className="mb-6">
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
          Profile
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Manage your account and view your Taskify activity.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/85 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-sm text-slate-500">
            Loading account...
          </div>
        ) : (
          <div className="p-6 sm:p-8">
            {user ? (
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || "Avatar"}
                    className="w-20 h-20 rounded-full object-cover ring-4 ring-slate-100"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center ring-4 ring-slate-100">
                    <IoPersonOutline className="text-3xl" />
                  </div>
                )}

                <div className="flex-1 text-center sm:text-left min-w-0">
                  <h3 className="text-lg font-semibold text-slate-900 truncate">
                    {user.displayName}
                  </h3>
                  <p className="text-sm text-slate-500 truncate">
                    {user.email}
                  </p>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-4 inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-slate-200 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 text-slate-700 text-sm font-medium transition-colors"
                  >
                    <IoLogOutOutline className="text-base" />
                    Sign out
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center text-center py-2">
                <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mb-4">
                  <IoPersonOutline className="text-2xl" />
                </div>
                <h3 className="text-base font-semibold text-slate-900">
                  Sign in to your account
                </h3>
                <p className="text-sm text-slate-500 mt-1 max-w-sm">
                  Connect with Google to personalize your workspace and manage
                  your Taskify profile.
                </p>
                <button
                  type="button"
                  onClick={handleLogin}
                  className="mt-5 w-full sm:w-auto inline-flex items-center justify-center gap-2.5 h-10 px-5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-sm font-medium shadow-xs transition-colors"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4.5 w-4.5"
                    viewBox="0 0 48 48"
                  >
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.5 0 6.5 1.3 8.9 3.4l6.7-6.7C34.1 2.9 29.4 1 24 1 14.8 1 6.9 6.1 3 13.9l7.8 6.1C12.9 13.1 18 9.5 24 9.5z"
                    />
                    <path
                      fill="#34A853"
                      d="M46.5 24c0-1.6-.2-3.1-.6-4.6H24v8.7h12.7c-.6 3-2.8 5.6-5.9 7.2l9.1 7C43.8 37 46.5 31 46.5 24z"
                    />
                    <path
                      fill="#4A90E2"
                      d="M10.8 29.9A14.9 14.9 0 0 1 9.2 24c0-1.9.4-3.7 1-5.4L3 12.5A23 23 0 0 0 1 24c0 3.6.9 7 2.6 10.1l7.2-4.2z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M24 46c6.5 0 12-2.1 16-5.8l-7.7-6.1c-2.3 1.6-5.2 2.6-8.3 2.6-5.9 0-10.9-3.9-12.7-9.2L3 34.1C6.9 41.9 14.8 47 24 47z"
                    />
                  </svg>
                  Continue with Google
                </button>
              </div>
            )}

            {error && (
              <p className="mt-4 text-sm text-rose-600 text-center">{error}</p>
            )}
          </div>
        )}

        {/* Activity Summary Strip */}
        <div className="grid grid-cols-3 border-t border-slate-100 bg-slate-50/70 divide-x divide-slate-200/70">
          <div className="py-4 text-center">
            <p className="text-lg font-semibold text-slate-900 tabular-nums">
              {totalCount}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">Total</p>
          </div>
          <div className="py-4 text-center">
            <p className="text-lg font-semibold text-amber-600 tabular-nums">
              {importantCount}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">Important</p>
          </div>
          <div className="py-4 text-center">
            <p className="text-lg font-semibold text-emerald-600 tabular-nums">
              {completedCount}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">Completed</p>
          </div>
        </div>
      </div>
    </div>
  );
}
