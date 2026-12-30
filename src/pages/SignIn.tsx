import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Notice } from '../components/Guard';
import { useAuth } from '../lib/auth';
import { signInConfigured } from '../lib/config';

const SignIn: React.FC = () => {
  const { me, error, signIn } = useAuth();
  const [email, setEmail] = useState(''), [password, setPassword] = useState('');
  const [problem, setProblem] = useState(''), [busy, setBusy] = useState(false);
  if (!signInConfigured) return <Notice title="Not connected yet"><p>Sign-in is not connected to this site.</p></Notice>;
  if (me) return <Navigate to={me.permissions.length ? '/dashboard' : '/'} replace />;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setProblem('');
    try { await signIn(email, password); } catch { setProblem('That email and password did not match an account.'); } finally { setBusy(false); }
  };
  return (
    <form className="page max-w-md space-y-4" onSubmit={submit}>
      <h1 className="text-3xl">Sign in</h1>
      <label className="block">Email<input className="field mt-1" type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} /></label>
      <label className="block">Password<input className="field mt-1" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></label>
      {(problem || error) && <p role="alert" className="text-scroll-300">{problem || error}</p>}
      <button type="submit" className="btn w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
    </form>
  );
};
export default SignIn;
