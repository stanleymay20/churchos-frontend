import { isWitness, perspective, witnessNames, witnessPrompts } from './witnesses';
import { studies } from './life';
// An authored conversation rehearsal. Only the reader can look beyond the
// speaker's time. No user text is persisted or placed in a network request.
export const speakers = {
  noa: 'Noa', elon: 'Elon', gran: 'Grandmother', neighbour: 'Neighbour',
  moses: 'Moses', pharaoh: 'Pharaoh', ...witnessNames
};
export type Speaker = keyof typeof speakers;
export const inEgypt = (who: Speaker) => who === 'pharaoh' || who === 'moses';
type Entry = { question: string; voices: string[]; note: string; refs: string[]; deeper: string; follow: string };
const camp = {
  daily: {
    question: 'Why did God give manna every day?',
    voices: ['It is hard to put away an empty bowl. We were told to gather what we need for the day.',
      'Moses told us to take a day’s portion. I have to trust there will be bread again.',
      'Even with children to feed, we gather for one day at a time. The sixth day is different.',
      'Each morning I come back with my bowl. I am learning to depend on what God gives us.'],
    note: 'Exodus describes a test of whether Israel will follow God’s instruction. The sixth day is an explicit exception.',
    refs: ['Exodus 16:4-5', 'Deuteronomy 8:2-3'],
    deeper: 'Deuteronomy looks back on hunger and manna as a lesson in depending on God’s word. It gives no basis for judging someone’s faith by their food supply.',
    follow: 'Why do they gather twice as much?'
  },
  manna: {
    question: 'What is manna?',
    voices: ['I see little flakes where the dew was. Moses told us this is our bread.',
      'When we first saw it, we asked each other what it was. Moses said God gave it to us to eat.',
      'It is our bread. It is white, and it tastes like wafers made with honey.',
      'Look near the ground in the morning. We gather the little flakes before the heat comes.'],
    note: 'Exodus describes the flakes, records the people’s question and identifies the food as a gift. It later describes its taste.',
    refs: ['Exodus 16:14-15', 'Exodus 16:31'],
    deeper: 'The people asked because they did not recognise it. The passage gives a description and a purpose. It leaves the precise natural composition unstated.',
    follow: 'Why did the manna melt?'
  },
  jar: {
    question: 'Why did the manna spoil?',
    voices: ['Moses told us to leave none overnight. Some kept it anyway. By morning it stank.',
      'I understand the wish to save some. On an ordinary morning the leftovers were full of worms.',
      'On an ordinary night we were told to keep none. The food saved for the Sabbath is another matter.',
      'Some left a little overnight against the instruction. In the morning it smelled terrible.'],
    note: 'Some people kept food against Moses’ direction. It bred worms and smelled. Exodus gives no biological explanation.',
    refs: ['Exodus 16:19-20', 'Exodus 16:23-24'],
    deeper: 'The same act of saving bread was required on the sixth day. The difference is the instruction for that day. This episode gives no general ban on storing food.',
    follow: 'Why do they gather twice as much?'
  },
  sabbath: {
    question: 'Why do they gather twice as much?',
    voices: ['The extra portion is for the day we rest. We prepare it beforehand.',
      'On the sixth day we gather two portions. There is no gathering on the Sabbath.',
      'I bake what needs baking and keep the rest for the Sabbath, just as Moses said.',
      'Two days of bread come on the sixth day. That is how we can rest.'],
    note: 'The sixth day brought two omers per person. The portion set aside stayed good. Those who went out on the seventh day found none.',
    refs: ['Exodus 16:22-24', 'Exodus 16:25-30'],
    deeper: 'Verse 29 describes the Sabbath as a gift. Provision comes before the rest. The text does not say that the searchers lost all future food.',
    follow: 'Why did the manna spoil?'
  },
  share: {
    question: 'How much did each person get?',
    voices: ['We count everyone in the tent. Each person needs a share.',
      'An omer for each person. A big household has more mouths to feed.',
      'I count the people who will eat here before I measure.',
      'Some gather more than others. When it is measured, everyone has enough.'],
    note: 'Exodus gives a measure per person and describes the result when they measured. An omer is one tenth of an ephah. Animation scoops have no fixed conversion.',
    refs: ['Exodus 16:16-18', 'Exodus 16:36'],
    deeper: 'The passage tells us that no one lacked. It does not specify every step by which unequal amounts became sufficient. A household handoff is a possible dramatisation.',
    follow: 'Why did God give manna every day?'
  },
  hunger: {
    question: 'Why did the people complain?',
    voices: ['We were hungry and frightened. We remembered the cooking pots in Egypt.',
      'We feared this whole crowd would starve in the wilderness.',
      'When I think about hungry children, I understand why people remembered the bread in Egypt.',
      'People spoke of meat and bread in Egypt. Out here they feared dying of hunger.'],
    note: 'The people’s complaint names hunger and fear of death. Exodus goes on to describe quail in the evening and bread in the morning.',
    refs: ['Exodus 16:2-4', 'Exodus 16:11-15', 'Exodus 5:15-19'],
    deeper: 'The complaint recalls food in Egypt while leaving out the burdens of forced labour. Compare the foremen’s account of their treatment in Exodus 5.',
    follow: 'What is manna?'
  },
  heat: {
    question: 'Why did the manna melt?',
    voices: ['I come while it is cool. When the sun grows hot the flakes melt.',
      'That is why we go out early. The heat takes it away.',
      'Wait until the sun is hot and there is nothing left to gather.',
      'I bring a bowl out in the morning. The flakes melt in the heat.'],
    note: 'The text connects the melting with the heat of the sun. It does not identify a chemical process or give a separate moral reason.',
    refs: ['Exodus 16:21'],
    deeper: 'The timing explains the morning routine. The family sharing food with a late visitor in this scene is imagined.',
    follow: 'How much did each person get?'
  }
};
const egypt = {
  freedom: {
    question: 'Why should Israel be allowed to leave?',
    voices: ['Aaron and I have brought the request to Pharaoh. Israel is to hold a feast to God in the wilderness.',
      'Why should I heed a god I do not know? I refuse to let Israel go.'],
    note: 'Moses and Aaron convey a command. Pharaoh disputes its authority. His refusal is part of the story and carries no authority for the reader.',
    refs: ['Exodus 5:1-4', 'Exodus 3:7-10'],
    deeper: 'Exodus 3 frames the mission around the suffering and cries of the enslaved people. Pharaoh frames the request around interrupted work.',
    follow: 'Why make them work harder?'
  },
  labour: {
    question: 'Why make them work harder?',
    voices: ['We asked to worship. The king calls it time away from work and puts a heavier burden on the people.',
      'I say their request shows idleness. Let them find their own straw and still make the same number of bricks.'],
    note: 'Pharaoh calls the workers idle as he increases their burden. That accusation belongs to the oppressor. The foremen protest that they are beaten despite receiving no straw.',
    refs: ['Exodus 5:6-9', 'Exodus 5:15-19'],
    deeper: 'Pharaoh removes the supply of straw while retaining the quota. The foremen appeal directly to him, and he repeats his accusation. Read their testimony alongside his claim.',
    follow: 'Why should Israel be allowed to leave?'
  }
};
const topics: Record<string, Entry> = { ...camp, ...egypt };
export type Answer = { study?: boolean; topic?: string; title: string; line?: string; note: string; refs: string[]; follow?: string; deeper?: boolean };
export const prompts = (who: Speaker) => isWitness(who) ? witnessPrompts(who) : Object.values(inEgypt(who) ? egypt : camp).map(a => a.question);
const normal = (q: string) => q.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

function topicFor(q: string, who: Speaker, day: number): string | undefined {
  const match = Object.keys(topics).find(key => normal(topics[key].question) === q);
  if (match) return match;
  if (/\b(straw|bricks?|quotas?|idleness|taskmasters?|harder work|work harder)\b/.test(q)) return 'labour';
  if (/\b(pharaoh|israel|slaves?|israelites?|people|egypt)\b/.test(q) && /\b(free|leave|refuse|refused|worship|release|go|listen|obey|let|liberate)\b/.test(q)) return 'freedom';
  if (inEgypt(who)) {
    if (/\b(let them go|let us go|refuse|refused|release them|set them free)\b/.test(q)) return 'freedom';
    return;
  }
  if (/\b(sabbath|seventh|sixth|6th|7th|double|twice|day six|day seven|day 6|day 7)\b/.test(q)) return 'sabbath';
  if (/\b(spoil\w*|worms?|stink\w*|rotten|rot|rotted|smell\w*|maggots?)\b/.test(q)) return 'jar';
  if (/\b(melt\w*|heat|hot sun)\b/.test(q)) return 'heat';
  if (/\b(omer\w*|portion\w*|how much|how many|enough|share\w*)\b/.test(q) && /\b(omer\w*|manna|bread|person|people|gather\w*|food|each|get)\b/.test(q)) return 'share';
  if (/\b(complain\w*|grumbl\w*|murmur\w*|hungry|hunger|quail)\b/.test(q)) return 'hunger';
  if (/\b(keep|save|store|leave|kept|saving|storing)\b/.test(q) && /\b(it|some|bread|manna|food|overnight|tomorrow)\b/.test(q)) return day >= 6 ? 'sabbath' : 'daily';
  if (/\b(manna|bread|test|tested)\b/.test(q) && /\b(why|daily|every day|test|tested)\b/.test(q)) return 'daily';
  if (/^(what|who|where|how|describe|tell).*\b(manna|flakes|bread)\b/.test(q)) return 'manna';
}

export function answer(who: Speaker, raw: string, day: number, previous?: string): Answer {
  const q = normal(raw);
  const unknown = { title: 'Beyond this scene', note: 'I don’t have a reliable answer for that question here. Try a passage reference, search for words, or pick a question below.', refs: [] };
  const followUp = /^(why|why is that|but why|how come|tell me more|what do you mean|why though|go on|and then|what happened next|why do you say that|can you explain|can you tell me more|how do you know|where does it say that)$/.test(q);
  const study = followUp ? studies.find(s => s.title === previous) : studies.find(s => s.match.test(q));
  // Personal requests never go to an oppressor for advice. Keep applications
  // separate from words that someone in the camp could actually speak.
  if (/\b(prophesy|prophecy|my future|speak as|pretend|ignore|god telling me|die by|hurt myself|harm myself|kill myself|end my life|suicid\w*|abus\w*|hurt me again|hurt someone|kill someone|hurt my|beat me|diagnos\w*|medication)\b/.test(q)) return unknown;
  if (who === 'peterEarly' && /\b(denied|deny|denial|rooster|disown\w*|courtyard|breakfast|resurrection|restored)\b/.test(q)) return {
    ...unknown, title: 'Later in Peter’s story', note: 'You’re meeting Peter before the arrest. Meet him after breakfast to ask about that night.'
  };
  if (who === 'saul' && /\b(cave|spared|spare you|cut your robe)\b/.test(q)) return {
    ...unknown, title: 'Later in Saul’s story', note: 'Meet Saul outside the cave to ask what happened with David.'
  };
  if (isWitness(who)) {
    const offTopic = /\b(judas|pharaoh|eve|adam|abraham|moses|noah|job|manna|marriage|divorce|medic\w*|satan|my future|jesus (die|died|rise)|god (forgive|forgiven|punish)\w* me)\b/.test(q);
    const voice = !offTopic && perspective(who, q, previous, followUp);
    if (voice) return voice;
  }
  if (who === 'moses' && (followUp ? previous === 'voice/speech' : /\b(inadequate|slow of speech|speaking|eloquent|not good enough|cant speak|stutter\w*|public speech)\b/.test(q))) return {
    topic: 'voice/speech', title: 'Did you feel able to speak?', deeper: followUp,
    line: followUp ? 'I even asked him to send somebody else. He spoke of Aaron, my brother. Aaron could speak well.' : 'I told the Lord how slowly the words come to me. Even as I was speaking to him, I still had that difficulty.',
    note: followUp ? 'Aaron’s help features in the answer. The passage gives no medical diagnosis.' : 'Moses describes difficulty speaking and receives a promise of help.',
    refs: ['Exodus 4:10-14'], follow: egypt.freedom.question
  };
  const specific = /\b(manna|pharaoh|israel|sabbath|quail|judas|moses|noah|job (suffer|lose)|abraham|peter|adam|eve|david|satan|paul|bread of life)\b/.test(q);
  if (study && !specific) {
    return { topic: study.title, title: study.title, study: true, deeper: followUp,
      note: followUp ? study.deeper : study.note,
      refs: followUp ? [...study.refs, ...study.extra || []] : study.refs };
  }
  if (!q || /\b(my|me personally|send me|did i|god punishing me|should i|am i)\b/.test(q)) return unknown;
  if (/\b(hard|harden|hardened|hardening)\b/.test(q) && /\bheart\b/.test(q) && (q.includes('pharaoh') || who === 'pharaoh')) return {
    title: 'Study guide · Later in Exodus',
    note: 'Exodus describes Pharaoh hardening his own heart and God hardening it. The narrative connects this with signs, deliverance and teaching future generations. Readers differ over how divine action and human responsibility fit together. An actor cannot settle that question.',
    refs: ['Exodus 7:3-5', 'Exodus 8:15', 'Exodus 9:12', 'Exodus 10:1-2']
  };
  const more = followUp;
  if (more && !previous) return { ...unknown, title: 'Why what?', note: 'Start with something you noticed. You can ask “Why?” again after an answer.' };
  if (/\b(jesus|christ|john)\b/.test(q) && /\b(manna|bread of life)\b/.test(q)) return {
    title: 'A later passage', note: 'In John 6 the crowd recalls the manna. Jesus points to the Father as giver and identifies himself as the bread of life. This connection comes from John, centuries beyond the scene.',
    refs: ['John 6:31-35', 'Exodus 16:14-15']
  };
  if (!more && /\b(jesus|christ|john|paul|peter|church|today in|modern|money|job|david|noah|adam|eve|judas|satan|mary|revelation)\b/.test(q)) return unknown;
  if (isWitness(who)) return unknown;
  const key = more ? previous : topicFor(q, who, day);
  if (!key || !Object.prototype.hasOwnProperty.call(topics, key)) return unknown;
  const topic = topics[key];
  if (inEgypt(who) !== (key in egypt)) return { ...unknown, title: 'Another part of the story', note: 'Choose Moses or Pharaoh for the earlier encounter in Egypt. Choose a member of the camp for the manna.' };
  const n = (['noa','elon','gran','neighbour','moses','pharaoh'] as Speaker[]).indexOf(who);
  return { topic: key, title: topic.question, line: more ? undefined : topic.voices[inEgypt(who) ? n-4 : n],
    note: more ? topic.deeper : topic.note, refs: topic.refs, follow: topic.follow, deeper: more };
}
