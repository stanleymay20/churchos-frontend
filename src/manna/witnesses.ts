import type { Answer } from './questions';

// These are performed paraphrases, never additions to the verse reader.
// Each perspective belongs to a particular scene, even for the same person.
export const witnessNames = {
  joseph: 'Joseph', david: 'David', saul: 'King Saul', saulLater: 'King Saul · later',
  peterEarly: 'Peter · earlier', peter: 'Peter', paul: 'Paul'
};
export type Witness = keyof typeof witnessNames;
export function isWitness(key: string): key is Witness {
  return Object.prototype.hasOwnProperty.call(witnessNames, key);
}
export const moment: Record<Witness, string> = {
  joseph: 'After Jacob’s death · Gen 50', david: 'Outside the cave · 1 Sam 24',
  saul: 'After the song · 1 Sam 18', saulLater: 'Outside the cave · 1 Sam 24',
  peterEarly: 'Before the arrest · Mt 26', peter: 'After breakfast · Jn 21',
  paul: 'Writing to Timothy · 1 Tim 1'
};
export const otherMoment: Partial<Record<Witness, Witness>> = {
  peter: 'peterEarly', peterEarly: 'peter', saul: 'saulLater', saulLater: 'saul'
};
type Turn = {
  key: string; question: string; intent: RegExp; first: string; next: string;
  note: string; more: string; refs: string[];
};
const harm = { key: 'harm', question: 'What if someone hurts me?',
  intent: /\b(forgiv\w*|unforgiveness|revenge|vengeance|pay (them|him|her) back|grudges?|retaliat\w*|wronged|hurt[s]? (me|you|us)|hurt by|betray\w*|enemies|enemy)\b/ };
const fear = { key: 'fear', question: 'Were you ever afraid?',
  intent: /\b(fear\w*|afraid|terrified|scared|anxi\w*|worri\w*|worry|frighten\w*)\b/ };
const regret = { key: 'regret', question: 'Can I start again after failing?',
  intent: /\b(start again|second chance|guilt\w*|ashamed|shame|regret\w*|fail\w*|messed up|forgive me|my sins?|mercy|restor\w*|grace)\b/ };
const water: Turn = { ...fear,
  first: 'I got out of the boat. Then I saw how hard the wind was blowing. I was sinking, and all I could do was call out for help.',
  next: 'Jesus reached for me straight away. He asked me about my doubt with his hand already on me.',
  note: 'Matthew describes both Peter’s fear and the immediate rescue.',
  more: 'Read verses 30 and 31 in order. Peter cries out before the question about doubt. The story gives room to ask for help while still afraid.',
  refs: ['Matthew 14:28-31'] };
const song: Turn = {key: 'song', question: 'Why did that song upset you?', intent: /\b(song|sing\w*|praise\w*|jealous\w*|envy|thousands|spear|angry|anger)\b/,
  first: 'Did you hear the numbers they sang? Thousands for me. Tens of thousands for David. What’s left to give him but my kingdom?',
  next: 'He was playing the harp here in my house. I had a spear in my hand. Twice he slipped away from me.',
  note: 'Saul hears a celebration as a threat. David’s success does not justify Saul’s violence.',
  more: 'The narrator moves from the song to suspicion, an attack and fear. The claim that David wants the crown is Saul’s inference here.',
  refs: ['1 Samuel 18:6-12'] };
const profiles: Record<Witness, Turn[]> = {
  joseph: [
    { ...harm, first: 'My brothers sold me. Years later, when our father died, they thought I’d finally make them pay. I wept. Then I told them I’d see to it that their children had food.',
      next: 'They meant to hurt me. I could say that to their faces. I could also see the people who were alive because there was grain here in Egypt.',
      note: 'Joseph names the harm and refuses revenge. His choice to provide for his family does not require you to trust an unsafe person.',
      more: 'Genesis gives Joseph’s understanding of his own suffering. It does not explain why a particular person hurt you or require immediate reconciliation.',
      refs: ['Genesis 50:15-21','Genesis 45:1-8'] },
    { key: 'tears', question: 'Did they know you understood them?', intent: /\b(interpreter|understood|understand them|hear them|cry|cried|weep|wept|tears)\b/,
      first: 'They thought I needed an interpreter. I heard them remembering how I’d pleaded with them. I had to turn away and weep.',
      next: 'One brother said they’d seen my distress and wouldn’t listen. All those years later, there they were, talking about it right in front of me.',
      note: 'Genesis records that Joseph understood them and wept. It leaves the full reason for his tears unstated.',
      more: 'This earlier meeting in Genesis 42 comes before Joseph reveals his identity in chapter 45. The two scenes record different moments of weeping.',
      refs: ['Genesis 42:21-24','Genesis 45:1-8'] },
    { ...fear, question: 'Why were your brothers afraid?',
      first: 'When I told them who I was, they couldn’t answer me. I asked them to come closer. Can you imagine finding the brother you sold standing there in charge of the grain?',
      next: 'Even after all those years, once our father was gone they wondered whether I still held it against them. I spoke to them about how I’d care for their little ones.',
      note: 'These verses describe the brothers’ fear. Joseph’s own private fears are less clear.',
      more: 'Both the reunion and the death of Jacob raise the question of what Joseph will do with his power. He offers concrete provision.',
      refs: ['Genesis 45:1-8','Genesis 50:15-21'] }
  ],
  david: [
    { ...harm, first: 'Saul came into the very cave where we were hiding. My men thought this was my chance. I cut off a corner of his robe. Even that troubled me.',
      next: 'I took the piece of cloth outside and showed him. I wanted him to see that I could have killed him and had let him live.',
      note: 'David refuses to kill Saul and openly challenges him. He does not have to pretend he is safe.',
      more: 'After this exchange Saul goes home while David and his men return to the stronghold. Mercy and distance coexist here.',
      refs: ['1 Samuel 24:4-13','1 Samuel 24:22'] },
    { key: 'cave', question: 'Why did you stop your men?', intent: /\b(cave|robe|garment|corner|anointed|your men|kill saul|spare saul)\b/,
      first: 'They saw the king alone and thought God had handed him over. I saw the man the Lord had anointed. I wouldn’t let them strike him.',
      next: 'I called out to Saul once he’d left the cave. I put my case before him and left the judgment between us to God.',
      note: 'The men and David disagree about the opportunity. An opportunity alone does not establish a command.',
      more: 'David calls attention to the wrong done to him. His decision cannot be used to silence someone reporting a leader’s misconduct.',
      refs: ['1 Samuel 24:4-13'] }
  ],
  saul: [
    { ...harm, first: 'Do you know what it’s like to come home from battle and hear the crowd sing louder for another man? From that day I kept my eye on David.',
      next: 'The women gave him ten times the number they gave me. I was already wondering how long I’d keep the throne.',
      note: 'Saul takes offence at a song. David has done him no wrong here. Saul’s suspicion and violence are a warning.',
      more: 'Compare the singers’ words with Saul’s conclusion. He supplies the threat to his throne himself.',
      refs: ['1 Samuel 18:6-12'] },
    song,
    { ...fear, first: 'Yes, I was afraid of David. The Lord was with him. I knew what it was to have that and lose it.',
      next: 'I’d watched him escape my spear twice. And still I was the one afraid of him.',
      note: 'The narrator explicitly identifies Saul’s fear. This is the aggressor’s perspective.',
      more: 'Saul’s fear follows his own attempt to harm David. It does not make David responsible for the attack.',
      refs: ['1 Samuel 18:6-12'] }
  ],
  saulLater: [
    { ...harm, intent: /\b(cave|spared|spare you|hurt[s]? (me|you|us)|revenge|forgiv\w*|enemies|enemy|betray\w*)\b/, first: 'I heard David’s voice outside the cave. I wept. I’d hunted him, and when he had me within reach, he let me go.',
      next: 'Tell me, who finds his enemy and sends him away unharmed? I had to admit that David had treated me better than I’d treated him.',
      note: 'Saul acknowledges David’s goodness and his own wrongdoing here. One admission cannot prove lasting change.',
      more: 'Notice where each man goes afterward. David returns to the stronghold even after Saul’s tears.',
      refs: ['1 Samuel 24:16-22'] },
    { ...fear, question: 'What did you ask David to promise?', intent: /\b(promise|children|descendants|family|oath|afraid|fear\w*|kingdom)\b/,
      first: 'I told him I knew he would be king. I asked him to swear that my children would live and my family name would survive.',
      next: 'There I stood asking the man I’d hunted to protect my own house. David gave me his word.',
      note: 'Saul asks for the protection of his descendants. His private motives are not fully explained.',
      more: 'David swears the oath. The two men then part ways. This scene does not resolve every later conflict.',
      refs: ['1 Samuel 24:16-22'] }
  ],
  peterEarly: [
    { ...harm, first: 'I asked Jesus where the counting stops. Seven times sounded like a lot to me. His answer took the count far beyond seven.',
      next: 'I’d asked him about my own brother sinning against me again. Think how quickly I’d have to start keeping a list.',
      note: 'Peter asks for a number. Jesus challenges the limit Peter proposes.',
      more: 'The question concerns repeated forgiveness. The passage does not say that an injured person must stay in danger.',
      refs: ['Matthew 18:21-22'] },
    water,
    { key: 'loyal', question: 'Would you ever leave Jesus?', intent: /\b(loyal\w*|leave jesus|abandon|stand by|fall away|die with)\b/,
      first: 'Leave him? Even if every other man here falls away, I’ll stay with him.',
      next: 'He’s just warned me about this very night. I told him I’d go as far as death with him.',
      note: 'Peter is confident at this moment. His confidence is a claim, not proof of what he will do.',
      more: 'Read the warning alongside Peter’s reply. The other disciples make similar promises.',
      refs: ['Matthew 26:31-35'] }
  ],
  peter: [
    { ...harm, first: 'I used to ask how many times I had to forgive my brother. Then I was the one who’d said three times that I didn’t know Jesus.',
      next: 'After breakfast he asked if I loved him. The third time hurt. And there he was, trusting me to care for his sheep.',
      note: 'Peter’s earlier question and later failure illuminate one another. The connection is a dramatic reading.',
      more: 'John records a repeated question and a commission. Luke records the denials. Linking the two sets of three is an interpretation.',
      refs: ['Matthew 18:21-22','Luke 22:54-62','John 21:9-19'] },
    { ...regret, first: 'I’d promised I would die with him. A servant girl saw me by the fire, and I said I didn’t even know him. I wish you could have seen him turn and look at me.',
      next: 'I went out and wept. Later, by the lake, Jesus gave me people to care for. That’s where I began again.',
      note: 'Peter’s failure is real. So is the responsibility entrusted to him later. His story offers hope without promising a particular outcome.',
      more: 'The account never gives a complete diagnosis of Peter’s motives. The call to care for others follows an honest and painful conversation.',
      refs: ['Matthew 26:31-35','Luke 22:54-62','John 21:9-19'] },
    water,
    { key: 'denial', question: 'Why did you deny knowing Jesus?', intent: /\b(deny|denied|denial|rooster|cock crow|courtyard|disown\w*|three times)\b/,
      first: 'I wish I had a good answer. First the girl by the fire recognised me. Then someone else. By the time the rooster crowed I’d denied knowing him three times.',
      next: 'He turned and looked at me. Then I remembered exactly what he’d told me that night. I went outside and wept.',
      note: 'Luke records the denials, the look and the tears. Fear is plausible, but the account gives no single motive.',
      more: 'In Matthew, Peter had spoken with great confidence. Luke lets the contradiction stand without supplying Peter’s private thoughts.',
      refs: ['Luke 22:54-62','Matthew 26:31-35'] }
  ],
  paul: [
    { ...harm, first: 'I was once the man people had reason to fear. When I write about leaving vengeance to God, I think about what it means to feed an enemy who’s hungry.',
      next: 'Peace takes two people. I asked the Romans to do what lay within their power. What the other person does is beyond your control.',
      note: 'Paul opposes revenge. Romans qualifies the call to live peaceably. The connection to Paul’s past is a dramatic interpretation.',
      more: 'Romans describes a concrete good done for an enemy. It gives no instruction to put yourself back in danger.',
      refs: ['Romans 12:17-21','1 Timothy 1:12-16'] },
    { ...regret, first: 'I used to hunt people down for following Jesus. When I tell Timothy about mercy, I can start with what happened to me.',
      next: 'Who would have chosen a persecutor to serve? That’s why I tell my story. Someone else might see how patient Christ was with me and dare to trust him.',
      note: 'The letter presents Paul’s past as an example of mercy and patience.',
      more: 'Acts describes a change that others could see. The man who sought authority to arrest disciples begins to proclaim Jesus.',
      refs: ['1 Timothy 1:12-16','Acts 9:1-6','Acts 9:17-20'] },
    { ...fear, first: 'I could tell you about the shipwrecks and the nights without sleep. But do you know what weighs on me every day? How the churches are doing.',
      next: 'One danger passes and then another comes. The concern for those people goes with me wherever I go.',
      note: 'Paul describes daily concern alongside physical hardship. He does not treat distress as proof of unbelief.',
      more: 'The list moves from bodily dangers to care for communities. It does not explain why a particular visitor is suffering.',
      refs: ['2 Corinthians 11:24-28'] }
  ]
};
export const witnessPrompts = (who: Witness) => profiles[who].map(t => t.question);
export const perspective = (who: Witness, q: string, previous?: string, follow = false): Answer | undefined => {
  const turns = profiles[who];
  const entry = follow ? turns.find(t => previous === 'voice/' + t.key)
    : turns.find(t => t.question.toLowerCase().replace(/\?$/, '') === q)
      || turns.find(t => t.intent.test(q));
  if (!entry) return;
  return { topic: 'voice/' + entry.key, title: entry.question,
    line: follow ? entry.next : entry.first, note: follow ? entry.more : entry.note,
    refs: entry.refs, deeper: follow, follow: turns[(turns.indexOf(entry)+1) % turns.length].question };
};
