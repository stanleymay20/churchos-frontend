import React from 'react';

/** A control that floats over a scene. Always at least 44 pixels high. */
export const SceneButton: React.FC<{ onClick(): void; label?: string; children: React.ReactNode; wide?: boolean; pressed?: boolean }> = ({ onClick, label, children, wide, pressed }) => (
  <button type="button" onClick={onClick} aria-label={label} aria-pressed={pressed} className={`hud pointer-events-auto min-h-[44px] ${wide ? 'px-4 py-2 font-semibold' : 'grid h-11 w-11 shrink-0 place-items-center'}`}>{children}</button>
);
