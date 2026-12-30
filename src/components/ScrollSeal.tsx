import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, messageFor } from '../lib/api';

interface Roles { note: string; roles: { name: string; level: number; permissions: string[] }[] }
interface Person { id: number; name: string; role: string }
const ScrollSeal: React.FC = () => {
  const client = useQueryClient();
  const [user, setUser] = useState(''), [role, setRole] = useState('');
  const roles = useQuery<Roles>({ queryKey: ['roles'], queryFn: async () => (await api.get('/roles')).data });
  const people = useQuery<Person[]>({ queryKey: ['people'], queryFn: async () => (await api.get('/users')).data });
  const assign = useMutation({ mutationFn: () => api.put(`/users/${user}/role`, { role }), onSuccess: () => client.invalidateQueries({ queryKey: ['people'] }) });
  const error = roles.error || people.error;
  if (error) return <p className="page" role="alert">{messageFor(error)}</p>;
  return (
    <div className="page"><h1 className="text-3xl">Scroll Seal</h1><p className="mt-2 text-linen/80">{roles.data?.note}</p>
      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <form className="space-y-3" onSubmit={e => { e.preventDefault(); assign.mutate(); }}><h2 className="text-xl">Change someone’s access</h2>
          <label className="block">Person<select className="field mt-1" required value={user} onChange={e => setUser(e.target.value)}><option value="">Choose a person</option>{people.data?.map(p => <option key={p.id} value={p.id}>{p.name} ({p.role})</option>)}</select></label>
          <label className="block">Role<select className="field mt-1" required value={role} onChange={e => setRole(e.target.value)}><option value="">Choose a role</option>{roles.data?.roles.map(r => <option key={r.name}>{r.name}</option>)}</select></label>
          <button type="submit" className="btn" disabled={assign.isPending}>Change access</button>
          {assign.isError && <p role="alert" className="text-scroll-300">{messageFor(assign.error)}</p>}{assign.isSuccess && <p role="status">Access changed and recorded in the audit log.</p>}</form>
        <div><h2 className="mb-2 text-xl">What each role can do</h2>{roles.data?.roles.map(r => <div key={r.name} className="border-b border-linen/10 py-3"><p className="font-semibold">{r.name}</p><p className="text-sm text-linen/75">{r.permissions.map(p => p.replace(/_/g, ' ')).join(', ') || 'Public areas only'}</p></div>)}</div>
      </div></div>
  );
};
export default ScrollSeal;
