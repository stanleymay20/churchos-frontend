import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, messageFor } from '../lib/api';

interface Item { id: number; message: string; timestamp: string; urgency: string; assignedTo: string; status: string; author: string }
interface Cycle { id: number; name: string; startTime: string; endTime: string; status: string }
interface Data { currentUser: { name: string; role: string }; prophecies: Item[]; scrollCycles: Cycle[] }

const ScrollDashboard: React.FC = () => {
  const { data, isLoading, error, refetch } = useQuery<Data>({ queryKey: ['dashboard'], queryFn: async () => (await api.get('/dashboard')).data });
  if (isLoading) return <p className="page" role="status">Loading the dashboard…</p>;
  if (error || !data) return <div className="page"><p role="alert">{messageFor(error)}</p><button type="button" className="btn mt-3" onClick={() => refetch()}>Try again</button></div>;
  return (
    <div className="page">
      <h1 className="text-3xl">Scroll Dashboard</h1><p className="mt-1 text-linen/75">{data.currentUser.name}, {data.currentUser.role}</p>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2"><h2 className="mb-3 text-xl">Recorded messages</h2>
          <p className="mb-3 text-sm text-linen/75">Each message belongs to the person who wrote it, and should be tested and weighed by church leaders.</p>
          {data.prophecies.length === 0 && <p>Nothing recorded yet.</p>}
          <ul className="space-y-3">{data.prophecies.map(p => <li key={p.id} className="card"><p>{p.message}</p><p className="mt-2 text-sm text-linen/75">Written by {p.author}, for {p.assignedTo}. {p.urgency} urgency, {p.status}. {new Date(p.timestamp).toLocaleString()}</p></li>)}</ul></section>
        <section><h2 className="mb-3 text-xl">Scroll cycles</h2>{data.scrollCycles.length === 0 && <p>No cycles yet.</p>}
          <ul className="space-y-3">{data.scrollCycles.map(c => <li key={c.id} className="card"><p className="font-semibold">{c.name}</p><p className="text-sm text-linen/75">{c.status}, from {new Date(c.startTime).toLocaleString()}</p></li>)}</ul></section>
      </div>
    </div>
  );
};
export default ScrollDashboard;
