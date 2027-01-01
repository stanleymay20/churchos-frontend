import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { Auth } from 'firebase/auth';
import { finish } from '../learning/private';
import { api, messageFor, setTokenSource } from './api';
import { AUTH_EMULATOR, FIREBASE, signInConfigured } from './config';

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
    .then(([app, sdk]) => {
      const auth = sdk.getAuth(app.initializeApp(FIREBASE));
      if (AUTH_EMULATOR) sdk.connectAuthEmulator(auth, AUTH_EMULATOR, { disableWarnings: true });
      return auth;
    });
  return authPromise;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(signInConfigured);
  const [error, setError] = useState('');
  const cache = useQueryClient();

  useEffect(() => {
    if (!signInConfigured) return undefined;
    let stop = () => undefined as void;
    let cancelled = false;
    (async () => {
      try {
        const auth = await loadAuth();
        if (cancelled) return;
        setTokenSource(async () => (auth.currentUser ? auth.currentUser.getIdToken() : null));
        let last: string | null | undefined;
        stop = auth.onAuthStateChanged(async user => {
          setError('');
          // On a shared computer, nothing one person loaded may be there for the next
          if (last !== undefined && last !== (user?.uid || null)) { setMe(null); cache.clear(); finish(); }
          last = user?.uid || null;
          if (!user) { setMe(null); setLoading(false); return; }
          setLoading(true);
          try { setMe((await api.get<Me>('/me')).data); }
          catch (e) { setMe(null); setError(messageFor(e)); }
          finally { setLoading(false); }
        });
      } catch { setError('Sign-in could not be loaded.'); setLoading(false); }
    })();
    return () => { cancelled = true; stop(); };
  }, [cache]);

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
