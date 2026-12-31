import React, { useState } from 'react';
import { current, deleteOld, erase, finish, hasOld, keepAs, open, profiles } from '../learning/private';

/** Whose progress this is, and how to keep, close or delete it. */
export const StudyPrivacy: React.FC<{ onChange(): void }> = ({ onChange }) => {
  const [, again] = useState(0), [name, setName] = useState(''), me = current(), others = profiles().filter(p => p.id !== me?.id), done = () => { again(n => n + 1); onChange(); };
  return (
    <section aria-label="Your progress" className="card mt-8"><h2 className="text-lg">{me ? `Progress kept for ${me.name}` : 'You are a guest'}</h2>
      <p className="mt-1 text-sm text-linen/90">{me ? 'It stays in this browser until you delete it. Close it before someone else uses this device.' : 'Your progress goes when you close this tab. Nobody else will see it, and nothing is sent.'}</p>
      {me ? <div className="mt-3 flex flex-wrap gap-2"><button type="button" className="btn-quiet" onClick={() => { finish(); done(); }}>Close my progress</button><button type="button" className="btn-quiet" onClick={() => { erase(); done(); }}>Delete it</button></div>
        : <><form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={e => { e.preventDefault(); keepAs(name); setName(''); done(); }}><label className="flex-1 text-sm">Keep it on this device under a name<input className="field mt-1" value={name} maxLength={40} autoComplete="off" onChange={e => setName(e.target.value)} required /></label><button type="submit" className="btn-quiet">Keep</button></form>
          {others.length > 0 && <div className="mt-4"><p className="text-sm">Kept on this device:</p><div className="mt-2 flex flex-wrap gap-2">{others.map(p => <button type="button" key={p.id} className="btn-quiet" onClick={() => { open(p.id); done(); }}>Continue as {p.name}</button>)}</div></div>}
          <button type="button" className="btn-quiet mt-3" onClick={() => { erase(); done(); }}>Clear what I have done</button></>}
      {hasOld() && <p className="mt-4 text-sm">This browser holds progress from an older version, with no name on it. It is not shown. <button type="button" className="underline" onClick={() => { deleteOld(); done(); }}>Delete it</button></p>}
    </section>
  );
};
