import React, { useState } from 'react';

// Present-day application. No choice changes the biblical text or gives
// a rating of a person's faith.
export function Family(){
  const [picked,choose]=useState(0);
  return <section className="space-y-3 rounded-xl border border-linen/20 p-4">
    <h3 className="text-xl">A place at the table</h3>
    <p className="text-sm text-scroll-300">Imagined family discussion · Genesis 1:27–30</p>
    <p>Your group has one plot for growing food. A new neighbour arrives after everyone has chosen their jobs. How might you include them?</p>
    <div className="flex flex-wrap gap-2">
      {['Offer your task','Ask what they enjoy','Plan together'].map((title,i)=>
        <button key={title} className={picked===i+1?'btn':'btn-quiet'} aria-pressed={picked===i+1} onClick={()=>choose(i+1)}>{title}</button>)}
    </div>
    <p aria-live="polite">{['','You offer the watering can. How could you find out whether they want that job?',
      'They love growing herbs. How could you make space for their idea with the seeds you have?',
      'You redraw the garden together. Whose needs should shape how the harvest is shared?'][picked]}</p>
    {picked>0 && <p>Which part of your reasoning comes from the passage? What did you add?</p>}
  </section>;
}
