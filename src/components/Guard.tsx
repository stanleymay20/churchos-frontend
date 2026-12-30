import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { signInConfigured } from '../lib/config';

export const Notice: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className="page"><div className="card max-w-xl"><h1 className="mb-3 text-2xl">{title}</h1><div className="space-y-3 text-linen/85">{children}</div></div></div>
);
/** Hides screens the account cannot use. The server enforces the same rule on every request. */
export const Guard: React.FC<{ permission: string; children: React.ReactElement }> = ({ permission, children }) => {
  const { me, loading, error } = useAuth();
  if (!signInConfigured) return <Notice title="Not connected yet"><p>This ministry tool needs the ChurchOS server and sign-in, and neither is connected to this site.</p><Link className="btn" to="/holy-land">Explore the Holy Land</Link></Notice>;
  if (loading) return <p className="page" role="status">Checking your access…</p>;
  if (error) return <Notice title="Your account could not be checked"><p>{error}</p></Notice>;
  if (!me) return <Notice title="Sign in to continue"><Link className="btn" to="/sign-in">Sign in</Link></Notice>;
  if (!me.permissions.includes(permission)) return <Notice title="No access"><p>Your account does not have access to this tool. Ask an administrator of your church.</p></Notice>;
  return children;
};
