/** ScrollEvidence: what each object in a scene rests on, kept apart from what we made up.
 *  Add an entry here and any scene can show it. Nothing goes in without a source that was opened and read. */
export type Kind = 'scripture' | 'direct' | 'comparative' | 'inference' | 'artistic' | 'theological' | 'disputed';
export const KIND: Record<Kind, string> = {
  scripture: 'Scripture says', direct: 'Found by archaeologists', comparative: 'Compared with finds elsewhere', inference: 'Reasoned, not proved',
  artistic: 'Our own choice', theological: 'Christian understanding', disputed: 'Unknown or debated',
};
export interface Source { title: string; by: string; year: number; link: string; museum?: string; period: string; place: string; dating?: string }
export interface Point { kind: Kind; text: string; references?: string[]; source?: string }
export interface Evidence { id: string; name: string; made: string; points: Point[]; strength: 'strong' | 'moderate' | 'weak'; licence: string; review: 'not reviewed by a specialist' | 'reviewed' }

export const sources: Record<string, Source> = {
  skulls: { title: 'Early evidence of an archaeological dyed textile using scale-insects: The Cave of Skulls, Israel', by: 'N. Sukenik and others, Journal of Archaeological Science: Reports 57, 104673', year: 2024, link: 'https://doi.org/10.1016/j.jasrep.2024.104673', period: 'Middle Bronze Age, 1954-1767 BCE', place: 'Judean Desert', dating: 'Radiocarbon, on the textile itself' },
  purple: { title: 'Early evidence of royal purple dyed textile from Timna Valley (Israel)', by: 'N. Sukenik and others, PLOS ONE 16(1), e0245897', year: 2021, link: 'https://doi.org/10.1371/journal.pone.0245897', period: 'Early Iron Age, about 1000 BCE', place: 'Timna Valley', dating: 'Radiocarbon' },
  madder: { title: 'Early evidence (late 2nd millennium BCE) of plant-based dyeing of textiles from Timna, Israel', by: 'N. Sukenik and others, PLOS ONE 12(6), e0179014', year: 2017, link: 'https://doi.org/10.1371/journal.pone.0179014', period: '13th to 10th centuries BCE', place: 'Timna Valley', dating: 'Radiocarbon' },
  yarn: { title: 'The Unwound Yarn: Birth and Development of Textile Tools Between Levant and Egypt', by: 'C. Spinazzi-Lucchesi, Edizioni Ca’ Foscari', year: 2018, link: 'https://edizionicafoscari.unive.it/media/pdf/books/978-88-6969-251-2/978-88-6969-251-2-ch-07_20dXpUw.pdf', period: 'Neolithic to first millennium BCE', place: 'Egypt and the Levant' },
  mereruka: { title: 'Gold Technology in Ancient Egypt', by: 'T. G. H. James, Gold Bulletin 5', year: 1972, link: 'https://doi.org/10.1007/BF03215160', period: 'Old Kingdom, about 2300 BCE', place: 'Tomb of Mereruka, Saqqara, Egypt' },
  meketre: { title: 'Model of a weaving workshop from the tomb of Meketre', by: 'Egyptian Museum, Cairo', year: 1920, link: 'https://mk-tomb-models.net/FILES/194.html', museum: 'JE 46723', period: 'Middle Kingdom, about 2000 BCE', place: 'Thebes, Egypt' },
};
const OWN = 'Made for ChurchOS. No museum picture or model was copied.';
export const evidence: Evidence[] = [
  { id: 'scarlet', name: 'Scarlet thread', made: 'Wool, dyed in the fibre or as yarn, then twisted.', strength: 'moderate', licence: OWN, review: 'not reviewed by a specialist', points: [
    { kind: 'scripture', text: 'Skilled women spun blue, purple, scarlet and fine linen with their hands.', references: ['Exodus 35:25'] },
    { kind: 'comparative', text: 'A scrap of cloth from a cave in the Judean Desert has wool dyed red with a scale insect that lives on oak trees. It is centuries older than any date proposed for the exodus, and has no link to the tabernacle.', source: 'skulls' },
    { kind: 'comparative', text: 'At Timna, south of the Dead Sea, red wool was dyed with a plant, madder. Red did not always mean insects.', source: 'madder' },
    { kind: 'inference', text: 'That the scarlet of Exodus was wool, dyed with the insect, is likely. The text does not describe the dye.' },
    { kind: 'artistic', text: 'The exact shade, the size of the bundle, and the woman who spins it.' }] },
  { id: 'blue', name: 'Blue and purple thread', made: 'Wool, dyed before weaving.', strength: 'moderate', licence: OWN, review: 'not reviewed by a specialist', points: [
    { kind: 'scripture', text: 'Blue and purple are named among the gifts.', references: ['Exodus 35:23', 'Exodus 35:25'] },
    { kind: 'comparative', text: 'Wool dyed with sea snails was found at Timna. It dates to about 1000 BCE, later than this story.', source: 'purple' },
    { kind: 'comparative', text: 'Blue wool from Timna was coloured with a plant dye, probably woad.', source: 'madder' },
    { kind: 'disputed', text: 'Which dye and which shade the Hebrew words for blue and purple mean here is still discussed.' },
    { kind: 'artistic', text: 'The shades you see.' }] },
  { id: 'spindle', name: 'Spindle', made: 'A wooden stick with a round weight, the whorl, that keeps it turning.', strength: 'moderate', licence: OWN, review: 'not reviewed by a specialist', points: [
    { kind: 'scripture', text: 'The women spun with their hands. No tool is named.', references: ['Exodus 35:25-26'] },
    { kind: 'comparative', text: 'In an Egyptian tomb model, women stand to spin, with the fibre in the left hand and the spindle in the right. Adah works the same way.', source: 'meketre' },
    { kind: 'comparative', text: 'In Egypt the whorl sat at the top of the spindle. For Canaan the evidence is not clear.', source: 'yarn' },
    { kind: 'inference', text: 'We put the whorl at the top, because these people had just come out of Egypt.' },
    { kind: 'artistic', text: 'The size and shape of this one.' }] },
  { id: 'loom', name: 'Loom', made: 'Two posts and two beams, with the threads stretched between.', strength: 'moderate', licence: OWN, review: 'not reviewed by a specialist', points: [
    { kind: 'scripture', text: 'Weavers are named. Their loom is not described.', references: ['Exodus 35:35'] },
    { kind: 'comparative', text: 'Upright looms with two beams are painted in Egyptian tombs of the 18th Dynasty, and may have come from the Levant.', source: 'yarn' },
    { kind: 'comparative', text: 'Older Egyptian models show looms pegged flat on the ground. Those looms do not support this one.', source: 'meketre' },
    { kind: 'disputed', text: 'Which loom a camp in the wilderness would have used is not known.' },
    { kind: 'artistic', text: 'The pattern on the cloth. Exodus speaks of cherubim, and we have not tried to draw them here.', references: ['Exodus 36:8'] }] },
  { id: 'gate', name: 'The gate of the court', made: 'A linen screen worked in blue, purple and scarlet, on four pillars.', strength: 'strong', licence: OWN, review: 'not reviewed by a specialist', points: [
    { kind: 'scripture', text: 'Twenty cubits wide, on the east side, in blue, purple, scarlet and fine twined linen, with four pillars in four sockets.', references: ['Exodus 27:13-16'] },
    { kind: 'direct', text: 'Nothing from the tabernacle itself has ever been identified.' },
    { kind: 'inference', text: 'We take a cubit as 45 cm. Ancient cubits varied.' },
    { kind: 'artistic', text: 'The diamonds and stripes. The text gives the colours, not the design. Nor does it say whose thread was used.' },
    { kind: 'theological', text: 'Many Christians read the way in through the court beside Hebrews 10, where believers draw near through Jesus. Exodus does not say this of the gate.', references: ['Hebrews 10:19-22'] }] },
  { id: 'board', name: 'Acacia wood', made: 'Sawn and smoothed.', strength: 'strong', licence: OWN, review: 'not reviewed by a specialist', points: [
    { kind: 'scripture', text: 'Named for the ark, the table and the boards.', references: ['Exodus 25:10', 'Exodus 25:23', 'Exodus 26:15'] },
    { kind: 'inference', text: 'Acacia trees grow in Sinai today, so the wood could have been found there.' },
    { kind: 'artistic', text: 'This offcut.' }] },
  { id: 'goat', name: 'Goat hair cloth', made: 'Spun hair, woven in strips and sewn edge to edge.', strength: 'moderate', licence: OWN, review: 'not reviewed by a specialist', points: [
    { kind: 'scripture', text: 'Skilled women spun it, and eleven curtains of it covered the tabernacle.', references: ['Exodus 35:26', 'Exodus 26:7'] },
    { kind: 'comparative', text: 'A small part of the textiles from the Timna copper camps was goat hair.', source: 'madder' },
    { kind: 'inference', text: 'The dark tents of the camp follow tents that desert families still weave.' }] },
  { id: 'hammer', name: 'Hammer stone', made: 'A smooth hard stone, held in the hand.', strength: 'moderate', licence: OWN, review: 'not reviewed by a specialist', points: [
    { kind: 'scripture', text: 'Bezalel worked in gold, silver and bronze. No tool is described.', references: ['Exodus 35:32'] },
    { kind: 'comparative', text: 'A tomb carving at Saqqara in Egypt shows metal beaten into sheet with stones held in the hand. It is about a thousand years older than the dates usually proposed for the exodus.', source: 'mereruka' },
    { kind: 'disputed', text: 'We have not found a handled metalworker’s hammer from Egypt or Sinai in this period, so the smith here has none. A specialist should check this.' }] },
  { id: 'manna', name: 'What lay on the ground', made: 'The text does not say what it was made of. The people asked the same.', strength: 'strong', licence: OWN, review: 'not reviewed by a specialist', points: [
    { kind: 'scripture', text: 'Small and round, like frost on the ground. Like coriander seed, white, with a taste like wafers with honey.', references: ['Exodus 16:14', 'Exodus 16:31'] },
    { kind: 'scripture', text: 'Moses called it the bread that Yahweh had given them to eat.', references: ['Exodus 16:15'] },
    { kind: 'disputed', text: 'Some scholars have compared it with sweet drops left by insects on tamarisk bushes in Sinai. Others answer that such drops do not fit the account: the season, the amount, the sixth day.' },
    { kind: 'artistic', text: 'Its exact size, and how thickly it lies.' }] },
  { id: 'omer', name: 'The omer', made: 'A measure for dry things. Ours is a clay cup.', strength: 'moderate', licence: OWN, review: 'not reviewed by a specialist', points: [
    { kind: 'scripture', text: 'One for each person. It is one tenth of an ephah.', references: ['Exodus 16:16', 'Exodus 16:36'] },
    { kind: 'inference', text: 'Often reckoned at about two litres. Estimates differ.' },
    { kind: 'artistic', text: 'The shape of our cup, which holds a little over two litres, and the four bowls.' }] },
];
export const forThing = (id: string | undefined): Evidence | null => evidence.find(e => e.id === id) || null;
