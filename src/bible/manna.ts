// The movie dramatises selected events. These times locate a related scene,
// never a claim that the given verse is quoted or fully represented.
export function filmEntry(v:number) {
  if (!Number.isInteger(v) || v<1 || v>36) return 0;
  if (v<=3) return 0;
  if (v<=13) return 15.5;
  if (v<=18) return 24;
  if (v<=21) return 60;
  if (v<=23) return 83;
  if (v<=31) return 123;
  if (v<=34) return 146;
  return 152;
}
export function timeParam(raw:string|null) {
  const t=Number(raw);
  return raw!==null && Number.isFinite(t) && t>=0 && t<158 ? t : undefined;
}
export const lessons = [
  {
    label:'Discover', title:'What was on the ground?',
    story:'Picture yourself stepping outside before breakfast. The dew lifts. Someone crouches down and picks up a flake. Would you know what it was?',
    reading:'Exodus 16:13-15', verse:13, watch:13,
    question:'What arrived in the evening?',
    options:['Quail','The second portion of manna','A jar of grain'], correct:0,
    why:'Verse 13 puts the quail in the evening. The flakes appear after the morning dew. The jar comes much later in the chapter.',
    discuss:'Invite someone to tell the story using just three words. What did they leave out?',
    action:'Name one ordinary thing you received today. Thank the person who helped you receive it.'
  },
  {
    label:'Understand', title:'Two nights, one jar',
    story:'A parent saves food to protect a child from hunger. Imagine the worry behind that decision. Now compare what Moses told the people on two different days.',
    reading:'Exodus 16:19-24', verse:19, watch:19,
    question:'Why was saving food for the Sabbath different?',
    options:['A better jar kept it fresh','The food was hidden','The instruction changed on the sixth day'], correct:2,
    why:'Moses told the people to prepare and keep the extra portion for rest. This passage gives a specific instruction to Israel in the wilderness. It does not forbid planning for tomorrow.',
    discuss:'What would you say to someone who feels guilty for saving money or storing food?',
    action:'Make one practical plan for rest this week. Ask whose work makes your rest possible.'
  },
  {
    label:'Deepen', title:'Who gives the bread?',
    story:'Centuries after the wilderness journey, a crowd brings up the manna while speaking with Jesus. Notice how the conversation moves from the bread to the giver.',
    reading:'Exodus 16:14-18', verse:14, watch:15, compare:'John 6:31-35', path:'/bible/john/6/31',
    question:'In John’s account, how does Jesus describe himself?',
    options:['As the keeper of the jar','As the bread of life','As the one who measured the grain'], correct:1,
    why:'John identifies Jesus with the bread of life. Exodus describes actual food for hungry households. The later Christian reading should leave that physical need in view.',
    discuss:'How could a church speak about spiritual hunger while making sure people have enough to eat?',
    action:'Think of a practical way to share a meal, with respect for the other person’s privacy and choice.'
  },
  {
    label:'Research', title:'What can a vessel tell us?',
    story:'Freeze a frame showing the family’s jar. The film needs a colour, a shape and a household. Read what the chapter actually specifies about the sample kept for future generations.',
    reading:'Exodus 16:32-36', verse:32, watch:32, compare:'Hebrews 9:1-5', path:'/bible/hebrews/9/4',
    question:'Which claim can we support from Exodus 16 alone?',
    options:['Every family used the same red jar','The measure was an omer','The preservation jar was gold'], correct:1,
    why:'Exodus specifies an omer and relates it to an ephah. Hebrews describes a golden vessel. The film’s household pot is an artistic choice. It cannot establish the material of the memorial vessel or the appearance of an ancient campsite.',
    discuss:'Make three lists together. What does the passage say? What does a later writer add? What has the filmmaker imagined?',
    action:'Choose one object from the scene. Write down what evidence you would need to verify its design before using it as a teaching aid.'
  }
];
