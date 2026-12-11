import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, signInWithGoogle, signOutUser, syncUserProfile } from './firebase';
import { LoginPage } from './components/LoginPage';
import { WhimsicalLogo } from './components/WhimsicalLogo';

const AuthenticatedWorkspace = lazy(
  () => import('./components/AuthenticatedWorkspace')
);

function formatAuthErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('auth/popup-closed-by-user')) {
    return 'Google sign-in popup was closed before completing authentication. Please try again.';
  }
  if (raw.includes('auth/popup-blocked')) {
    return 'Browser blocked the Google sign-in popup. Please allow popups for this site and retry.';
  }
  if (raw.includes('auth/cancelled-popup-request')) {
    return 'Another sign-in request is already open. Please complete or close the active window.';
  }
  if (raw.includes('auth/network-request-failed')) {
    return 'Network error while connecting to Google sign-in. Check your connection and retry.';
  }
  if (raw.includes('auth/unauthorized-domain')) {
    return 'This domain is not yet authorized in Firebase Authentication settings.';
  }
  return 'Unable to sign in with Google right now. Please try again.';
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      (currentUser) => {
        setUser(currentUser);
        if (currentUser) {
          setAuthError(null);
          void syncUserProfile(currentUser).catch((err) => {
            console.error('Failed to sync user profile:', err);
          });
        }
      },
      (err) => {
        console.error('Auth state listener error:', err);
      }
    );

    return () => unsubscribe();
  }, []);

  const handleGoogleLogin = useCallback(async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(formatAuthErrorMessage(err));
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    try {
      await signOutUser();
    } catch (err) {
      console.error('Sign-out error:', err);
    }
  }, []);

  if (!user) {
    return (
      <LoginPage
        onGoogleLogin={handleGoogleLogin}
        loading={authLoading}
        error={authError}
      />
    );
  }

  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#FFFDF7] via-[#EEF2FF] to-[#FCE7F3] text-[#1E1B4B]">
          <div className="flex flex-col items-center gap-4 text-center">
            <WhimsicalLogo size="lg" />
            <div>
              <div className="font-display text-xl font-extrabold tracking-tight">
                AttritionLens
              </div>
              <div className="mt-1 text-xs font-semibold text-violet-700">
                Loading your 3D study desk...
              </div>
            </div>
          </div>
        </div>
      }
    >
      <AuthenticatedWorkspace user={user} onSignOut={handleSignOut} />
    </Suspense>
  );
}
