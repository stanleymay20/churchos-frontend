import { Experience } from './types';

export const tabernacle: Experience = {
  id: 'tabernacle',
  title: 'The Tabernacle at Sinai',
  period: 'Exodus: the second year after leaving Egypt (Exodus 40:17)',
  mainPassage: 'Exodus 40:17-34',
  objectives: [
    'Name the seven furnishings and say where each one stood.',
    'Explain, from Exodus 25:8, why God told Israel to build it.',
    'Tell apart what Exodus states, what is inferred, and what is an artist’s choice.',
    'Describe how John and Hebrews speak of Jesus using the language of the tabernacle.',
  ],
  context: [
    'Israel has left Egypt and is camped at Mount Sinai. God has made a covenant with them, and Moses has received instructions on the mountain (Exodus 24:16-18).',
    'The people give the materials freely, men and women alike (Exodus 35:20-22). Bezalel and Oholiab lead the work (Exodus 31:1-6).',
    'Portable tent shrines and wooden frames covered with gold are known from ancient Egypt and the wider region, so the form was not strange to its first hearers. No remains of the tabernacle itself have been identified.',
  ],
  geography: [
    'Exodus places these events in the wilderness of Sinai. The mountain is also called Horeb (1 Kings 19:8).',
    'Its location is not certain. Jebel Musa in the southern Sinai Peninsula is the long-standing traditional site, and other places have been proposed.',
    'The mountain in this scene is an artist’s setting. It is not a survey of any real mountain.',
  ],
  explanation: {
    beginner: [
      'The tabernacle was a tent where God chose to live among his people. God said, “Let them make me a sanctuary, that I may dwell among them.”',
      'People came in through one gate. First they met the altar, then the basin for washing, and then the tent.',
      'Inside the tent was a lamp, bread, and incense. Behind a veil was the ark. Christians read this as a picture that helps us understand Jesus, who opens the way to God.',
    ],
    intermediate: [
      'The Hebrew word usually translated “tabernacle” is mishkan, a dwelling place, from the verb shakan, to dwell. The name states the purpose.',
      'The layout moves from the open court to the Holy Place and then to the Most Holy Place, with bronze outside and gold inside. Access narrows as the visitor comes closer: the high priest alone entered behind the veil, once a year (Leviticus 16:34; Hebrews 9:7).',
      'Exodus frames the building with God’s own reason: “that I might dwell among them” (Exodus 29:46). It ends with the cloud covering the tent (Exodus 40:34).',
    ],
    advanced: [
      'John 1:14 says the Word “lived among us”. The Greek verb is eskēnōsen, related to skēnē, tent, which is the word the Greek Old Testament uses for the tabernacle. In the same verse John speaks of seeing his glory, so many readers hear an echo of Exodus 40:34.',
      'Hebrews calls the earthly sanctuary “a copy and shadow of the heavenly things” (Hebrews 8:5) and “a symbol of the present age” (Hebrews 9:9). Its argument rests on contrast: repeated offerings and one offering, a closed way and a new and living way.',
      'Exodus 30:6 sets the incense altar before the veil. Hebrews 9:4 lists it with the Most Holy Place. Explanations include its function being tied to the ark, and a different sense of the Greek word. Work through both texts before settling on one.',
    ],
  },
  interpretations: [
    {
      topic: 'How far should each detail be read as a symbol of Christ?',
      views: [
        'Some Christians look for a meaning in many details, such as each metal, colour and board.',
        'Others limit symbolism to what the New Testament itself draws out, mainly in John and Hebrews.',
        'This lesson makes only the links the New Testament states, and says so when it does.',
      ],
    },
    {
      topic: 'When was the account written down?',
      views: [
        'Many readers hold the traditional view that it goes back to Moses.',
        'Many academic scholars think the priestly sections reached their present form much later, and they differ on how much older tradition lies behind them.',
      ],
    },
  ],
  teachingOutline: [
    'Text: Exodus 25:8-9 and 40:17-34. Ask the room what God wanted, before asking what the building looked like.',
    'Walk the route together: gate, altar, basin, lamp and bread, incense, veil, ark. Read one short passage at each stop.',
    'Turn to Hebrews 10:19-25. Let the passage make the connection to Jesus in its own words.',
    'Close with the three “let us” statements in Hebrews 10:22-24, and ask what each would look like this week.',
  ],
  crossReferences: [
    { reference: 'John 1:14', note: 'The Word became flesh and lived among us.' },
    { reference: 'Hebrews 9:1-9', note: 'A New Testament description of the tent and its meaning.' },
    { reference: 'Hebrews 9:11-12', note: 'Christ as high priest of the greater tabernacle.' },
    { reference: 'Hebrews 10:19-25', note: 'Boldness to enter, and how to live because of it.' },
    { reference: '1 Corinthians 6:19-20', note: 'Your body as a temple of the Holy Spirit.' },
  ],
  stations: [
    {
      id: 'gate', name: 'The gate', stand: [64, 0], look: [50, 3, 0],
      summary: 'One gate, on the east side, twenty cubits wide. Everyone who entered the court came this way.',
      passages: ['Exodus 27:16', 'Exodus 27:18'],
      basis: [
        { what: 'Gate 20 cubits wide, on the east, with four pillars; court 100 by 50 cubits, hangings 5 cubits high', kind: 'scripture', source: 'Exodus 27:13-18' },
        { what: 'One cubit shown as 0.45 metres', kind: 'inference', source: 'Ancient cubits varied, roughly 0.44 to 0.53 m' },
        { what: 'The pattern on the screen', kind: 'artistic', source: 'Exodus gives the colours only' },
      ],
    },
    {
      id: 'altar', name: 'The altar of burnt offering', stand: [33, 4], look: [22, 1.5, 0],
      summary: 'The first thing inside the gate. A lamb was offered here every morning and every evening.',
      passages: ['Exodus 27:1-2', 'Exodus 29:42-46'],
      basis: [
        { what: '5 by 5 cubits, 3 high, horns on the corners, overlaid with bronze', kind: 'scripture', source: 'Exodus 27:1-2' },
        { what: 'Exact distance from the gate', kind: 'inference', source: 'Exodus 40:29 says only “at the door of the tabernacle”' },
      ],
    },
    {
      id: 'basin', name: 'The bronze basin', stand: [9, 5], look: [2, 1.5, 0],
      summary: 'Priests washed their hands and feet here before they served.',
      passages: ['Exodus 30:17-21', 'Exodus 38:8'],
      basis: [
        { what: 'Bronze, between the tent and the altar, made from mirrors given by women', kind: 'scripture', source: 'Exodus 30:18; 38:8' },
        { what: 'Its size and shape', kind: 'artistic', source: 'Exodus gives no measurements' },
      ],
    },
    {
      id: 'lampstand', name: 'The lampstand', stand: [-14, -1.5], look: [-20, 2, 3], openRoof: true,
      summary: 'Seven lamps on one stand of hammered gold, on the south side of the Holy Place.',
      passages: ['Exodus 25:31-32', 'Exodus 25:37', 'Exodus 40:24-25'],
      basis: [
        { what: 'Pure gold, six branches, seven lamps, south side', kind: 'scripture', source: 'Exodus 25:31-37; 40:24' },
        { what: 'Its height, and the curve of the branches', kind: 'artistic', source: 'Exodus gives a weight but no height' },
      ],
    },
    {
      id: 'table', name: 'The table of the bread of the presence', stand: [-14, 1.5], look: [-20, 1.5, -3], openRoof: true,
      summary: 'Bread was set before God always, on the north side, facing the lamps.',
      passages: ['Exodus 25:23-24', 'Exodus 25:30', 'Exodus 40:22-23'],
      basis: [
        { what: '2 by 1 cubits, 1.5 high, gold over acacia, north side', kind: 'scripture', source: 'Exodus 25:23; 40:22' },
        { what: 'The look of the loaves', kind: 'artistic', source: 'Leviticus 24:5-6 gives twelve, in two rows' },
      ],
    },
    {
      id: 'incense', name: 'The altar of incense', stand: [-20, 0], look: [-28, 2, 0], openRoof: true,
      summary: 'A small golden altar in front of the veil, where incense burned morning and evening.',
      passages: ['Exodus 30:1-2', 'Exodus 30:6-8'],
      basis: [
        { what: '1 by 1 cubit, 2 high, before the veil', kind: 'scripture', source: 'Exodus 30:2, 6' },
        { what: 'The veil’s design', kind: 'artistic', source: 'Exodus 26:31 names colours and cherubim, not a pattern' },
      ],
    },
    {
      id: 'ark', name: 'Beyond the veil: the ark', stand: [-31, 1.5], look: [-35.5, 1.6, 0], openRoof: true,
      summary: 'In Israel’s worship the high priest alone came here, once a year. You see it here in order to study it; the scene does not re-enact entering.',
      passages: ['Exodus 25:10-11', 'Exodus 25:17-22', 'Leviticus 16:2', 'Hebrews 10:19-22'],
      basis: [
        { what: 'Ark 2.5 by 1.5 by 1.5 cubits; two cherubim, wings spread, facing each other', kind: 'scripture', source: 'Exodus 25:10-20' },
        { what: 'The Most Holy Place as a 10-cubit cube', kind: 'inference', source: 'Worked out from Exodus 26' },
        { what: 'The form of the cherubim', kind: 'artistic', source: 'Shown as plain shapes because Exodus does not describe their bodies' },
      ],
    },
  ],
  questions: [
    { id: 'why', prompt: 'What reason does God give for the sanctuary in Exodus 25:8?', options: ['That he may dwell among them', 'That Israel may be feared by the nations', 'That Moses may have a place to judge'], answer: 0, why: '“Let them make me a sanctuary, that I may dwell among them.”', reference: 'Exodus 25:8' },
    { id: 'first', prompt: 'Coming in through the gate, what stood before the basin?', options: ['The lampstand', 'The altar of burnt offering', 'The ark of the covenant'], answer: 1, why: 'The basin was set between the Tent of Meeting and the altar, so the altar came first.', reference: 'Exodus 40:29-30' },
    { id: 'side', prompt: 'On which side of the Holy Place was the lampstand?', options: ['North', 'West', 'South'], answer: 2, why: 'The lampstand was on the south side, opposite the table.', reference: 'Exodus 40:24' },
    { id: 'mirrors', prompt: 'What was the bronze basin made from?', options: ['Weapons taken from Egypt', 'Mirrors of the women who ministered at the door', 'Bells from the priests’ robes'], answer: 1, why: 'Exodus says it was made out of the mirrors of the ministering women.', reference: 'Exodus 38:8' },
    { id: 'veil', prompt: 'What did the veil separate?', options: ['The Holy Place from the Most Holy Place', 'The court from the camp', 'The priests from the Levites'], answer: 0, why: 'The veil separated the Holy Place from the Most Holy.', reference: 'Exodus 26:33' },
    { id: 'evidence', prompt: 'Which of these does Exodus NOT tell us?', options: ['The length of the ark', 'The height of the court hangings', 'The size of the basin'], answer: 2, why: 'Exodus gives the basin’s metal, place and purpose, but no measurements. In this scene its size is an artist’s choice.', reference: 'Exodus 30:18' },
    { id: 'hebrews', prompt: 'According to Hebrews 10:19-20, how do believers enter the holy place?', options: ['By keeping the yearly feast', 'By the blood of Jesus, a new and living way', 'By becoming priests in Aaron’s family'], answer: 1, why: 'Hebrews speaks of boldness to enter by the blood of Jesus, by a new and living way.', reference: 'Hebrews 10:19-20' },
  ],
  reflection: [
    'God asked for a dwelling place among people who had already failed him. What does that tell you about him?',
    'Which stop on the route held your attention longest, and why?',
    'Hebrews says “let’s draw near”. What makes that easy or hard for you at the moment?',
  ],
  application: [
    'Set aside one quiet time this week to read Hebrews 10:19-25 slowly and pray through it.',
    'The people gave freely and used their skills. Choose one skill you have and offer it to someone in your church this week.',
    'Hebrews 10:24-25 speaks of encouraging one another. Contact one person who has been absent or discouraged.',
  ],
  memoryVerses: ['Exodus 25:8', 'John 1:14', 'Hebrews 10:23'],
  furtherStudy: [
    'Read Exodus 25-31 beside Exodus 35-40: the instructions, then the work. Note what is repeated.',
    'Read Leviticus 16 on the Day of Atonement, then Hebrews 9.',
    'Compare Solomon’s temple in 1 Kings 6-8. What is kept, and what is larger?',
    'Talk through the interpretation questions with your pastor or study group.',
  ],
  guide: [
    { question: 'Who made all this?', reply: 'Exodus names two leaders: Bezalel of Judah and Oholiab of Dan, with every skilled person whose heart was stirred. I am an invented helper, so you will not find me in the text.', references: ['Exodus 31:1-6'] },
    { question: 'Where did the gold come from?', reply: 'From the people. Men and women brought brooches, earrings, rings and armlets, and Exodus says their hearts were willing.', references: ['Exodus 35:20-22'] },
    { question: 'Why only one gate?', reply: 'Exodus records one gate, on the east. It does not explain why there was only one, so be careful with anyone who says it does, including me.', references: ['Exodus 27:16'] },
    { question: 'How sure are you about what I see?', reply: 'The measurements of the court, altars, table and ark come from Exodus. The basin’s size, the lampstand’s height and the look of the cherubim do not. Open “What this is based on” at each stop to check.', references: ['Exodus 25:9'] },
    { question: 'What does this have to do with Jesus?', reply: 'Read John 1:14 and Hebrews 10:19-25 for yourself. John says the Word lived among us, and Hebrews speaks of a new and living way through the veil.', references: ['John 1:14', 'Hebrews 10:19-22'] },
  ],
  review: {
    theological: 'Not yet reviewed by a qualified theologian. Do not publish as approved teaching.',
    historical: 'Not yet reviewed by a historian or archaeologist.',
    assets: 'All shapes and textures are generated by this project’s own code. No third-party 3D assets.',
  },
};
