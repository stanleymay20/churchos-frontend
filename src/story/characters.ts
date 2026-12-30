import type { Who } from './story';

/** Who the people of the workshop are. All of them are invented for this story: none is in the Bible. */
export interface Character { who: Exclude<Who, 'herald'>; name: string; work: string; temper: string; wants: string; day: string; ties: { to: Exclude<Who, 'herald'>; how: string }[]; warmth: number }
export const characters: Character[] = [
  { who: 'guide', name: 'Hanan', work: 'Carries and fetches for the workshop', temper: 'Good-humoured, patient, forgets to eat', wants: 'To see everything where it belongs before evening', day: 'Brings cord and wood, checks the loom, looks out over the camp', ties: [{ to: 'weaver', how: 'She taught him to tie a knot that holds. They tease each other.' }, { to: 'smith', how: 'Keeps his fire in wood' }], warmth: 0.8 },
  { who: 'weaver', name: 'Adah', work: 'Spins and weaves', temper: 'Warm, dry, sure of her hands', wants: 'An even thread, and no more baskets', day: 'Spins, looks over the thread, works at the loom, turns gifts away kindly', ties: [{ to: 'guide', how: 'Looks out for him, and makes sure he knows it' }, { to: 'smith', how: 'Says he sings in his sleep' }], warmth: 0.75 },
  { who: 'smith', name: 'Shemer', work: 'Works bronze', temper: 'Quiet, exact, kinder than he sounds', wants: 'A bowl without a flaw, and dry wood', day: 'Hammers, stops to look, warms the bronze again', ties: [{ to: 'guide', how: 'Complains about his firewood' }, { to: 'weaver', how: 'Denies the singing' }], warmth: 0.35 },
];
export const character = (who: Who) => characters.find(c => c.who === who);
