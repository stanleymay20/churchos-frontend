import React from 'react';
import { Station } from '../learning/types';

/** The tabernacle's own floor plan as navigation. East, the way in, is on the right. */
export const FloorPlan: React.FC<{ stations: Station[]; current: number; onPick(i: number): void }> = ({ stations, current, onPick }) => {
  const spots: Record<string, [number, number]> = { gate: [50, 0], altar: [22, 0], basin: [2, 0], lampstand: [-18, 3.4], table: [-18, -3.4], incense: [-27, 0], ark: [-35.5, 0] };
  return (
    <svg viewBox="-54 -29 112 58" className="w-full" role="group" aria-label="Floor plan of the tabernacle">
      <g fill="none" stroke="#f7ecd9" strokeOpacity=".55" strokeWidth=".9">
        <path d="M50 -10V-25H-50V25H50V10" /><path d="M-10 -5.5H-40V5.5H-10" stroke="#f0b545" strokeOpacity=".9" /><path d="M-30 -5.5V5.5" stroke="#b9a0d8" strokeOpacity="1" strokeDasharray="1.6 1" />
      </g>
      <path d={stations.map((s, i) => `${i ? 'L' : 'M'}${spots[s.id].join(' ')}`).join('')} fill="none" stroke="#f59347" strokeOpacity=".45" strokeWidth=".7" strokeDasharray="1.4 1.4" />
      {stations.map((s, i) => {
        const [x, y] = spots[s.id], active = i === current;
        return (
          <g key={s.id} role="button" tabIndex={0} aria-label={s.name} aria-current={active ? 'step' : undefined} className="cursor-pointer" onClick={() => onPick(i)}
            onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(i); } }}>
            <circle cx={x} cy={y} r={active ? 3.2 : 2.3} fill={active ? '#f59347' : '#241811'} stroke="#ffb866" strokeWidth=".8" />
            <circle cx={x} cy={y} r="5.2" fill="transparent" />
          </g>);
      })}
    </svg>
  );
};
