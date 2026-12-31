import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, messageFor } from '../lib/api';

interface Session { id: number; title: string; description: string; startTime: string }
interface Prayer { id: number; user_name: string; prayer_text: string; timestamp: string; private: boolean }

const ScrollPrayerPortal: React.FC = () => {
  const client = useQueryClient();
  const [text, setText] = useState(''), [share, setShare] = useState(false);
  const sessions = useQuery<Session[]>({ queryKey: ['sessions'], queryFn: async () => (await api.get('/prayer-sessions')).data });
  const prayers = useQuery<Prayer[]>({ queryKey: ['prayers'], queryFn: async () => (await api.get('/prayer-logs')).data });
  const add = useMutation({
    mutationFn: () => api.post('/prayer-logs', { prayer_text: text, share_with_prayer_team: share }),
    onSuccess: () => { setText(''); setShare(false); client.invalidateQueries({ queryKey: ['prayers'] }); },
  });
  return (
    <div className="page">
      <h1 className="text-3xl">Prayer Portal</h1>
      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <form onSubmit={e => { e.preventDefault(); add.mutate(); }}>
          <label className="block font-semibold" htmlFor="prayer">Write a prayer or request</label>
          <textarea id="prayer" className="field mt-2 h-32" maxLength={5000} required value={text} onChange={e => setText(e.target.value)} />
          <label className="my-3 flex min-h-[44px] items-center gap-3"><input type="checkbox" className="h-5 w-5" checked={share} onChange={e => setShare(e.target.checked)} />Share with the prayer team</label>
          <p className="mb-3 text-sm text-linen/75">Prayers are private unless you share them. Ask before you name someone else or their health.</p>
          <button type="submit" className="btn" disabled={add.isPending || !text.trim()}>{add.isPending ? 'Saving…' : 'Save prayer'}</button>
          {add.isError && <p role="alert" className="mt-3 text-scroll-300">{messageFor(add.error)}</p>}
        </form>
        <div>
          <h2 className="mb-3 text-xl">Prayer sessions</h2>
          {sessions.isError && <p role="alert">{messageFor(sessions.error)}</p>}{sessions.data?.length === 0 && <p>No open sessions.</p>}
          <ul className="space-y-2">{sessions.data?.map(s => <li key={s.id} className="card"><p className="font-semibold">{s.title}</p><p className="text-sm text-linen/75">{new Date(s.startTime).toLocaleString()}</p></li>)}</ul>
          <h2 className="mb-3 mt-8 text-xl">Prayers</h2>
          {prayers.isError && <p role="alert">{messageFor(prayers.error)}</p>}{prayers.data?.length === 0 && <p>No prayers saved yet.</p>}
          <ul className="space-y-2">{prayers.data?.map(p => <li key={p.id} className="card"><p>{p.prayer_text}</p><p className="mt-2 text-sm text-linen/75">{p.private ? 'Only you can see this' : `Shared by ${p.user_name}`}</p></li>)}</ul>
        </div>
      </div>
    </div>
  );
};
export default ScrollPrayerPortal;
