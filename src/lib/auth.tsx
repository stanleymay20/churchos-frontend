import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { Auth } from 'firebase/auth';
import { api, messageFor, setTokenSource } from './api';
import { FIREBASE, signInConfigured } from './config';

export interface Me { id: number; name: string; role: string; permissions: string[] }
interface AuthState {
  me: Me | null; loading: boolean; error: string;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
}
export const AuthContext = createContext<AuthState>({
  me: null, loading: false, error: '', signIn: async () => undefined, signOut: async () => undefined,
});
export const useAuth = () => useContext(AuthContext);

let authPromise: Promise<Auth> | null = null;
const loadAuth = () => {
  authPromise = authPromise || Promise.all([import('firebase/app'), import('firebase/auth')])
    .then(([app, auth]) => auth.getAuth(app.initializeApp(FIREBASE)));
  return authPromise;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(signInConfigured);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!signInConfigured) return undefined;
    let stop = () => undefined as void;
    let cancelled = false;
    (async () => {
      try {
        const auth = await loadAuth();
        if (cancelled) return;
        setTokenSource(async () => (auth.currentUser ? auth.currentUser.getIdToken() : null));
        stop = auth.onAuthStateChanged(async user => {
          setError('');
          if (!user) { setMe(null); setLoading(false); return; }
          setLoading(true);
          try { setMe((await api.get<Me>('/me')).data); }
          catch (e) { setMe(null); setError(messageFor(e)); }
          finally { setLoading(false); }
        });
      } catch { setError('Sign-in could not be loaded.'); setLoading(false); }
    })();
    return () => { cancelled = true; stop(); };
  }, []);

  const value = useMemo<AuthState>(() => ({
    me, loading, error,
    signIn: async (email, password) => {
      const [auth, sdk] = await Promise.all([loadAuth(), import('firebase/auth')]);
      await sdk.signInWithEmailAndPassword(auth, email, password);
    },
    signOut: async () => { (await loadAuth()).signOut(); },
  }), [me, loading, error]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
