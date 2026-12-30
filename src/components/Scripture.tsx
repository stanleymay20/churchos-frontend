import React from 'react';
import { passage, TRANSLATION } from '../data/scripture';

export const Scripture: React.FC<{ reference: string }> = ({ reference }) => (
  <figure className="my-4">
    <blockquote className="scripture">
      {passage(reference).map(v => <span key={v.verse}><sup className="mr-1 text-xs text-scroll-300">{v.verse}</sup>{v.text} </span>)}
    </blockquote>
    <figcaption className="mt-2 pl-4 text-sm text-linen/70">{reference}, {TRANSLATION}</figcaption>
  </figure>
);
