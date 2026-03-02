// ----------
// FILE: src/firebase.js
// ----------
// Replace the placeholder values with your Firebase project's config.
// Make sure Google sign-in is enabled in the Firebase console (Authentication -> Sign-in method -> Google).
import { signInWithGoogle, logout, onAuthChange } from "../firebase";

import React, { useEffect, useState } from "react";

export default function ProfilePage() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const unsub = onAuthChange((u) => {
      setUser(u);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const handleLogin = async () => {
    setError(null);
    try {
      setLoading(true);
      await signInWithGoogle();
    } catch (err) {
      console.error(err);
      setError("Login failed. Check console for details.");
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
      setError("Logout failed. Check console for details.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-6">
        <h1 className="text-2xl font-semibold mb-4 text-center">Profile</h1>

        {loading ? (
          <div className="text-center py-8">Loading...</div>
        ) : (
          <div>
            {user ? (
              <div className="flex flex-col items-center gap-4">
                <img
                  src={user.photoURL}
                  alt="avatar"
                  className="w-28 h-28 rounded-full object-cover shadow-sm"
                />
                <div className="text-center">
                  <div className="text-lg font-semibold">{user.displayName}</div>
                  <div className="text-sm text-gray-500">{user.email}</div>
                </div>

                <div className="w-full mt-4 flex gap-3">
                  <button
                    onClick={handleLogout}
                    className="flex-1 px-4 py-2 rounded-xl border border-red-500 text-red-600 hover:bg-red-50 transition"
                    aria-label="Logout"
                  >
                    Logout
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-4">
                <div className="text-center text-gray-600">Not signed in</div>
                <button
                  onClick={handleLogin}
                  className="w-full inline-flex items-center justify-center gap-3 px-4 py-2 rounded-xl bg-blue-600 text-white hover:brightness-95 transition"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 48 48">
                    <path fill="#EA4335" d="M24 9.5c3.5 0 6.5 1.3 8.9 3.4l6.7-6.7C34.1 2.9 29.4 1 24 1 14.8 1 6.9 6.1 3 13.9l7.8 6.1C12.9 13.1 18 9.5 24 9.5z"/>
                    <path fill="#34A853" d="M46.5 24c0-1.6-.2-3.1-.6-4.6H24v8.7h12.7c-.6 3-2.8 5.6-5.9 7.2l9.1 7C43.8 37 46.5 31 46.5 24z"/>
                    <path fill="#4A90E2" d="M10.8 29.9A14.9 14.9 0 0 1 9.2 24c0-1.9.4-3.7 1-5.4L3 12.5A23 23 0 0 0 1 24c0 3.6.9 7 2.6 10.1l7.2-4.2z"/>
                    <path fill="#FBBC05" d="M24 46c6.5 0 12-2.1 16-5.8l-7.7-6.1c-2.3 1.6-5.2 2.6-8.3 2.6-5.9 0-10.9-3.9-12.7-9.2L3 34.1C6.9 41.9 14.8 47 24 47z"/>
                  </svg>
                  Sign in with Google
                </button>
              </div>
            )}

            {error && <div className="mt-4 text-sm text-red-500">{error}</div>}
          </div>
        )}
      </div>
    </div>
  );
}


// ----------
// FILE: src/App.jsx (example integration)
// ----------

/*
import React from 'react'
import ProfilePage from './components/ProfilePage'

export default function App(){
  return (
    <ProfilePage />
  )
}
*/

// ----------
// USAGE NOTES (quick):
// 1) npm install firebase
// 2) Ensure Tailwind CSS is configured (you said it's already installed).
// 3) Replace firebaseConfig in src/firebase.js with your project's settings.
// 4) In Firebase console enable Google provider.
// 5) Import <ProfilePage /> in your router or App.jsx.
// 6) npm run dev

// Security: never commit your real apiKey & secrets to a public repo. Use environment variables or .env for production.
