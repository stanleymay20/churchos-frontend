import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api, messageFor } from '../lib/api';

interface Listing { enabled: boolean; disclosure: string; characters: { id: string; name: string; sources: string }[] }
const BibleCharacterRoom: React.FC = () => {
  const [id, setId] = useState('paul'), [text, setText] = useState('');
  const { data, error } = useQuery<Listing>({ queryKey: ['characters'], queryFn: async () => (await api.get('/characters')).data });
  const ask = useMutation({ mutationFn: async () => (await api.post(`/characters/${id}/chat`, { message: text })).data as { character: string; reply: string; disclosure: string } });
  if (error) return <p className="page" role="alert">{messageFor(error)}</p>;
  if (!data) return <p className="page" role="status">Loading…</p>;
  return (
    <div className="page"><div className="max-w-2xl">
      <h1 className="text-3xl">Bible Character Room</h1><p className="card mt-4" role="note">{data.disclosure}</p>
      {!data.enabled ? <p className="mt-6">Conversations are switched off until a theological review is complete.</p> :
        <form className="mt-6 space-y-3" onSubmit={e => { e.preventDefault(); ask.mutate(); }}>
          <label className="block">Study the account of<select className="field mt-1" value={id} onChange={e => { setId(e.target.value); ask.reset(); }}>{data.characters.map(c => <option key={c.id} value={c.id}>{c.name}, from {c.sources}</option>)}</select></label>
          <label className="block">Your question<textarea className="field mt-1 h-28" maxLength={1000} required value={text} onChange={e => setText(e.target.value)} /></label>
          <button type="submit" className="btn" disabled={ask.isPending}>{ask.isPending ? 'Preparing an answer…' : 'Ask'}</button>
          {ask.isError && <p role="alert" className="text-scroll-300">{messageFor(ask.error)}</p>}
          {ask.data && <div className="card" aria-live="polite"><p className="text-sm text-scroll-300">AI-generated study answer about {ask.data.character}</p><p className="mt-2 whitespace-pre-line">{ask.data.reply}</p></div>}
        </form>}
    </div></div>
  );
};
export default BibleCharacterRoom;
