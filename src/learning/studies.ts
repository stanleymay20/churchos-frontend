import { Study } from './types';

export const studies: Study[] = [
  {
    id: 'enough', title: 'The Morning They Said Enough', aim: 'Follow Israel’s giving for the sanctuary, from the first invitation to the order to stop.',
    passages: ['Exodus 35:20-29', 'Exodus 36:2-7', 'Exodus 25:8-9'],
    says: [
      { point: 'Moses invited gifts from anyone with a willing heart.', reference: 'Exodus 35:5' },
      { point: 'Men and women came, and skilled women spun the thread with their own hands.', reference: 'Exodus 35:22, 25' },
      { point: 'The gifts kept coming every morning.', reference: 'Exodus 36:3' },
      { point: 'The craftsmen told Moses there was much more than enough.', reference: 'Exodus 36:5' },
      { point: 'It was announced through the camp that no one should make anything more, and the people were restrained.', reference: 'Exodus 36:6' },
    ],
    interpretation: [
      'Some preachers use this passage as a pattern for church giving. Others point out that it concerns one building, for one people, with a clear end. The text itself records the event and does not turn it into a rule.',
      'Christians connect God’s wish to dwell among Israel with John 1:14. That is a later reading, and it does not replace what Exodus meant to Israel.',
    ],
    explanation: {
      beginner: 'People gave because they wanted to. They gave so much that the workers had to say stop. The gifts were for a place where God would dwell among them.',
      intermediate: 'Watch the word willing in chapter 35. Then see who speaks up in chapter 36: the craftsmen. They could have kept the extra. They told the truth, and Moses acted on it the same day the story tells it.',
      advanced: 'The scene stands after the golden calf, when gold was also collected (Exodus 32). Readers have long compared the two. Here the gifts are free, the leaders are accountable, and there is a limit. The comparison is an inference from how Exodus is arranged, not something the text states.',
      pastoral: 'This passage is easily bent into an appeal. Teach the whole of it, including the order to stop. Someone in the room may have been hurt by pressure to give.',
    },
    meditate: { reference: 'Exodus 35:29', prompt: 'What are you glad to give, that nobody has asked you for?' },
    practise: 'Thank someone whose work usually goes unseen. Tell them what you noticed.',
    questions: [
      { id: 'en-why', prompt: 'Why did the craftsmen go to Moses?', options: ['They had run out of thread', 'The people were bringing much more than enough', 'They wanted to be paid'], answer: 1, why: 'They said the people brought much more than enough for the work.', reference: 'Exodus 36:5' },
      { id: 'en-spun', prompt: 'Who spun the blue, purple and scarlet?', options: ['The skilled women', 'The sons of Aaron', 'Traders from Egypt'], answer: 0, why: 'The women who were wise-hearted spun with their hands.', reference: 'Exodus 35:25' },
    ],
  },
  {
    id: 'priesthood', title: 'The priests', aim: 'Understand who served in the tabernacle, and what their clothing said about their work.',
    passages: ['Exodus 28:1-4', 'Exodus 28:29-30', 'Exodus 28:36-38', 'Exodus 29:4-7'],
    says: [
      { point: 'God chose Aaron and his sons to serve as priests. They did not appoint themselves.', reference: 'Exodus 28:1' },
      { point: 'The high priest carried the names of Israel’s tribes on his shoulders and over his heart.', reference: 'Exodus 28:12, 29' },
      { point: 'A gold plate on his forehead read “HOLY TO YAHWEH”.', reference: 'Exodus 28:36' },
      { point: 'Before serving they were washed, clothed and anointed.', reference: 'Exodus 29:4-7' },
      { point: 'Earlier, God had called the whole nation “a kingdom of priests, and a holy nation”.', reference: 'Exodus 19:6' },
    ],
    interpretation: [
      'Many Christian teachers see the names on the high priest’s heart as a picture of Christ’s care for his people. Hebrews speaks of Christ interceding, but does not mention the breastplate.',
      'Christians differ on ministry today. Some traditions ordain priests, while others stress that all believers share in priestly service (1 Peter 2:5, 9). Both appeal to Scripture.',
    ],
    explanation: {
      beginner: 'Priests helped the people come near to God. The high priest wore the names of Israel’s tribes over his heart, so he never went in alone. He carried everyone with him.',
      intermediate: 'Exodus holds two ideas together: a whole nation called to be priests (19:6), and one family set apart to serve within it (28:1). The garments were made “for glory and for beauty” (28:2), and they also carried weight: names, judgement and holiness.',
      advanced: 'Hebrews 5:1-4 draws a job description from Aaron: taken from among people, able to deal gently, called by God. It then applies the calling to Christ from Psalm 110:4, using Melchizedek and not Aaron, because Jesus came from Judah and not from Levi (Hebrews 7:11-14).',
      pastoral: 'Leaders carry names. Ask your team whose names they bear before God this week. Keep the point about service, and do not use Aaron’s office to place any modern leader beyond question.',
    },
    meditate: { reference: 'Exodus 28:29', prompt: 'Whose names do you carry on your heart before God?' },
    practise: 'Write down five names. Pray for one each day, and tell one of them that you did.',
    questions: [
      { id: 'p-heart', prompt: 'What did the high priest carry over his heart?', options: ['The names of the children of Israel', 'The stone tablets', 'A jar of manna'], answer: 0, why: 'Aaron was to bear the names in the breastplate on his heart when he went in.', reference: 'Exodus 28:29' },
      { id: 'p-nation', prompt: 'Who was called “a kingdom of priests” in Exodus 19:6?', options: ['Only Aaron’s sons', 'The elders of Israel', 'The whole nation of Israel'], answer: 2, why: 'God spoke these words to the children of Israel as a people.', reference: 'Exodus 19:6' },
    ],
  },
  {
    id: 'sacrifices', title: 'The offerings', aim: 'Learn the main kinds of offering in Leviticus 1-5, and what the prophets and Hebrews say about their limits.',
    passages: ['Leviticus 1:2-4', 'Leviticus 4:27-31', 'Leviticus 17:11', 'Psalms 51:16-17', 'Hebrews 10:1-4'],
    says: [
      { point: 'Burnt offering: offered without defect, with the worshipper’s hand on its head.', reference: 'Leviticus 1:3-4' },
      { point: 'Meal offering: fine flour, oil and frankincense.', reference: 'Leviticus 2:1' },
      { point: 'Peace offering: from the herd, male or female, without defect.', reference: 'Leviticus 3:1' },
      { point: 'Sin offering: for sins done unwittingly, “and he will be forgiven”.', reference: 'Leviticus 4:27-31' },
      { point: 'Trespass offering: someone who had wronged Yahweh’s holy things repaid what was owed and added a fifth.', reference: 'Leviticus 5:15-16' },
      { point: 'Life is in the blood, and God gave it on the altar to make atonement.', reference: 'Leviticus 17:11' },
    ],
    interpretation: [
      'What did laying a hand on the animal mean? Common answers include ownership, identifying with the offering, and passing guilt to it. Leviticus describes the act in chapter 1 without explaining it.',
      'How does Christ’s death atone? Christians have spoken of substitution, victory, ransom, sacrifice and moral example. Most churches hold several of these together, and weigh them differently.',
    ],
    explanation: {
      beginner: 'When people did wrong, they brought an offering. It cost them something, and it taught that sin does real harm. God gave this way so that people could be forgiven and come near.',
      intermediate: 'The offerings were not all about sin. Some expressed devotion, thanks or fellowship. In the case of Leviticus 5:15-16, a wrong involving Yahweh’s holy things, the person also repaid what was owed and added a fifth. Forgiveness did not replace putting things right.',
      advanced: 'Scripture itself guards against mechanical sacrifice. Psalm 51:16-17 and Micah 6:6-8 press for a broken spirit, justice and mercy. Hebrews 10:4 says the blood of bulls and goats cannot take away sins, and reads the yearly repetition as “a yearly reminder of sins” (10:3).',
      pastoral: 'Some hearers will find this disturbing, and some carry guilt that they have never spoken about. Move slowly from Leviticus 4 to its promise of forgiveness, and do not leave anyone thinking they must pay for what Christ has done.',
    },
    meditate: { reference: 'Psalms 51:17', prompt: 'What would it mean to bring God your real condition today, and not a performance?' },
    practise: 'Is there someone you have wronged? Take one step this week to put it right, not only to say sorry.',
    questions: [
      { id: 's-fifth', prompt: 'In Leviticus 5:15-16 someone sins regarding Yahweh’s holy things. What did he owe besides the ram?', options: ['A forty-day fast', 'Repayment for the holy thing, and a fifth more', 'A journey to Mount Sinai'], answer: 1, why: 'He made restitution for the wrong done regarding the holy thing, and added a fifth part to it.', reference: 'Leviticus 5:15-16' },
      { id: 's-blood', prompt: 'What does Hebrews say about the blood of bulls and goats?', options: ['It cannot take away sins', 'It was offered only once', 'It was never commanded'], answer: 0, why: 'Hebrews says it is impossible that it should take away sins.', reference: 'Hebrews 10:4' },
    ],
  },
  {
    id: 'atonement', title: 'The Day of Atonement', aim: 'Follow the events of Leviticus 16 in order, and see how Hebrews reads them.',
    passages: ['Leviticus 16:2-4', 'Leviticus 16:15-17', 'Leviticus 16:20-22', 'Leviticus 16:29-31', 'Hebrews 9:6-12'],
    says: [
      { point: 'Aaron could not come into the Most Holy Place whenever he wished.', reference: 'Leviticus 16:2' },
      { point: 'He washed, and wore plain linen for this work.', reference: 'Leviticus 16:4' },
      { point: 'He first made atonement for himself and his own house.', reference: 'Leviticus 16:6, 11' },
      { point: 'Lots were cast over two goats. One was offered, and its blood was brought within the veil.', reference: 'Leviticus 16:8-9, 15' },
      { point: 'He confessed the people’s sins over the living goat, and it carried them to a solitary land.', reference: 'Leviticus 16:21-22' },
      { point: 'It took place once a year, on the tenth day of the seventh month.', reference: 'Leviticus 16:29, 34' },
    ],
    interpretation: [
      'The word translated “scapegoat” is the Hebrew azazel. It has been understood as “the goat that goes away”, as a place, and as the name of a wilderness power. The meaning is still debated.',
      'Many Christians see both goats as showing two sides of Christ’s work: sin dealt with, and sin carried away. Hebrews compares Christ with the high priest and the blood, but does not mention the second goat.',
      'Jewish people still keep this day as Yom Kippur, with fasting, prayer and repentance.',
    ],
    explanation: {
      beginner: 'One day each year, the high priest went behind the veil for the whole nation. One goat was offered. The other was led far away, to show that the people’s sins were gone.',
      intermediate: 'Watch the direction of movement. The high priest goes in with blood, and the living goat goes out with sin. The chapter ends with rest: no work on that day, because atonement was being made for them (16:29-31).',
      advanced: 'Hebrews 9:7-12 works by contrast: once a year against once for all, the blood of animals against Christ’s own blood, a tent made with hands against one that is not. Hebrews 9:8 also reads the closed inner room as a sign that the way “wasn’t yet revealed”.',
      pastoral: 'Leviticus 16:21 is spoken confession with a visible ending. Consider giving people a quiet, unhurried way to confess and to hear that they are forgiven, following your own church’s practice.',
    },
    meditate: { reference: 'Leviticus 16:22', prompt: 'What have you confessed and still carry as though it had never been taken away?' },
    practise: 'Set aside one hour with no work and no phone. Confess honestly, read Hebrews 10:17, and then rest.',
    questions: [
      { id: 'a-first', prompt: 'For whom did Aaron make atonement first?', options: ['For the king', 'For himself and his house', 'For the nations'], answer: 1, why: 'The bull was for himself and for his house, before the goat for the people.', reference: 'Leviticus 16:6' },
      { id: 'a-goat', prompt: 'What happened to the second goat?', options: ['It was kept in the court', 'It was given to the priests', 'It was sent away into the wilderness'], answer: 2, why: 'It carried the iniquities to a solitary land and was released.', reference: 'Leviticus 16:21-22' },
    ],
  },
  {
    id: 'hebrews', title: 'Christ our high priest: Hebrews 8-10', aim: 'Trace the argument of Hebrews 8-10, and name what it asks believers to do.',
    passages: ['Hebrews 4:14-16', 'Hebrews 8:1-6', 'Hebrews 9:11-15', 'Hebrews 9:24-28', 'Hebrews 10:11-14', 'Hebrews 10:19-25'],
    says: [
      { point: 'We have a high priest who sat down at God’s right hand.', reference: 'Hebrews 8:1' },
      { point: 'He is the mediator of a better covenant.', reference: 'Hebrews 8:6' },
      { point: 'He entered once for all, through his own blood.', reference: 'Hebrews 9:12' },
      { point: 'He did not enter a holy place made with hands, but heaven itself.', reference: 'Hebrews 9:24' },
      { point: 'By one offering he has perfected forever those who are being sanctified.', reference: 'Hebrews 10:14' },
      { point: 'So draw near, hold fast, and stir one another to love and good works.', reference: 'Hebrews 10:22-24' },
    ],
    interpretation: [
      'Hebrews 8:13 says the first covenant is “becoming old”. Christians differ on what this means for God’s promises to Israel. Read it beside Romans 9-11, and do not use it to look down on Jewish people.',
      'Exodus places the incense altar outside the veil (Exodus 30:6), while Hebrews 9:3-4 lists it with the Most Holy Place. Some think Hebrews speaks of its purpose rather than its position. Others read the word as a censer.',
      'Churches differ on how the Lord’s Supper relates to Christ’s one offering. Catholic, Orthodox and many Protestant traditions all affirm that he died once for all, and explain the meal differently.',
    ],
    explanation: {
      beginner: 'The priests had to keep standing, because their work was never finished. Hebrews says that Jesus offered himself once and then sat down. The work is complete, so we can come to God with confidence.',
      intermediate: 'Follow three contrasts: many priests and one priest, many offerings and one offering, a copy and the reality. Then notice that the argument ends in action: “let’s draw near”, “let’s hold fast”, “Let’s consider how to provoke one another to love and good works” (10:22-24).',
      advanced: 'Hebrews builds from Scripture: Psalm 110 for the priest who sits, Jeremiah 31 for the new covenant (8:8-12), and Psalm 40 for the body prepared (10:5-7). Its wording of Psalm 40 follows the Greek Old Testament, where the Hebrew speaks of ears that are opened.',
      pastoral: 'Hebrews was written to tired believers tempted to stop meeting (10:25). Preach the finished work first and the exhortation second. Reversed, it becomes a burden.',
    },
    meditate: { reference: 'Hebrews 4:16', prompt: 'Where do you need mercy or help at the moment? Ask for it plainly.' },
    practise: 'Encourage one person who has stopped gathering. Listen before you invite.',
    questions: [
      { id: 'h-sat', prompt: 'What does Hebrews 10:12 say Christ did after offering one sacrifice?', options: ['He sat down on the right hand of God', 'He went back to the temple', 'He appointed new priests'], answer: 0, why: 'The other priests stood day by day. He sat down.', reference: 'Hebrews 10:11-12' },
      { id: 'h-times', prompt: 'How often did Christ offer himself, according to Hebrews 9?', options: ['Every year', 'Once', 'Every day'], answer: 1, why: 'Hebrews says he was offered once to bear the sins of many.', reference: 'Hebrews 9:28' },
      { id: 'h-meet', prompt: 'What does Hebrews 10:25 tell believers not to give up?', options: ['Bringing offerings', 'Fasting', 'Assembling together'], answer: 2, why: 'They were not to forsake assembling together, but to exhort one another.', reference: 'Hebrews 10:25' },
    ],
  },
];
