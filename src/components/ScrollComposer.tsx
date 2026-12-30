import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, messageFor } from '../lib/api';

interface Slide { id: number; title: string; body: string; type: string }
const ScrollComposer: React.FC = () => {
  const client = useQueryClient();
  const [title, setTitle] = useState(''), [body, setBody] = useState(''), [type, setType] = useState('scripture');
  const saved = useQuery<Slide[]>({ queryKey: ['slides'], queryFn: async () => (await api.get('/compositions')).data });
  const add = useMutation({ mutationFn: () => api.post('/compositions', { title, body, type }), onSuccess: () => client.invalidateQueries({ queryKey: ['slides'] }) });
  return (
    <div className="page"><h1 className="text-3xl">Scroll Composer</h1>
      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <form className="space-y-3" onSubmit={e => { e.preventDefault(); add.mutate(); }}>
          <label className="block">Title<input className="field mt-1" required maxLength={255} value={title} onChange={e => setTitle(e.target.value)} /></label>
          <label className="block">Kind<select className="field mt-1" value={type} onChange={e => setType(e.target.value)}><option value="scripture">Scripture</option><option value="worship">Worship</option></select></label>
          <label className="block">Text<textarea className="field mt-1 h-40" value={body} onChange={e => setBody(e.target.value)} /></label>
          <button type="submit" className="btn" disabled={add.isPending}>{add.isPending ? 'Saving…' : 'Save slide'}</button>
          {add.isError && <p role="alert" className="text-scroll-300">{messageFor(add.error)}</p>}{add.isSuccess && <p role="status">Slide saved.</p>}
        </form>
        <div><h2 className="mb-2 text-xl">Preview</h2><div className="grid aspect-video place-content-center rounded-2xl bg-linen p-6 text-center text-ink"><p className="font-scroll text-2xl">{title || 'Slide title'}</p><p className="mt-3 whitespace-pre-line">{body}</p></div>
          <h2 className="mb-2 mt-8 text-xl">Saved slides</h2>{saved.isError && <p role="alert">{messageFor(saved.error)}</p>}{saved.data?.length === 0 && <p>No slides yet.</p>}
          <ul className="divide-y divide-linen/10">{saved.data?.map(s => <li key={s.id}><button type="button" className="min-h-[44px] w-full text-left" onClick={() => { setTitle(s.title); setBody(s.body); setType(s.type); add.reset(); }}>{s.title}</button></li>)}</ul></div>
      </div></div>
  );
};
export default ScrollComposer;
