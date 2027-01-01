export const beats = [
  {from:1,to:2,title:'In the beginning',prompt:'What is present before the first recorded command?',
   observation:'The opening names God as creator. The description then turns to darkness, the deep, the waters and God’s Spirit.',
   compare:3,question:'What is the first change the narrator describes after this opening?',
   art:'The ripples and the viewpoint above the water are artistic choices. The scene does not give God or the Spirit a physical form.',
   action:'Describe something that feels unfinished. If you wish, bring it to God in prayer.'},
  {from:3,to:5,title:'Light and darkness',prompt:'Does light come before the sun in the story?',
   observation:'Light appears on the first day. The account introduces the lights in the sky in verses 14–19. It does not explain the physical mechanism.',
   compare:16,question:'What is named on day one, and what roles are given to the lights on day four?',
   art:'A glow without a visible sun represents the first light. Its colour and direction are imagined.',
   action:'Step outside at dawn or dusk. What changes do you notice? Share one observation with someone.'},
  {from:6,to:8,title:'An expanse',prompt:'What does the expanse separate?',
   observation:'The account places waters above and below the expanse and records God naming the expanse sky.',
   compare:20,question:'Where do the birds fly later in the chapter?',
   art:'Clouds suggest space and depth. They are an illustration, not a conclusion about the waters above.',
   action:'Take a moment to notice the sky. What question would you like to explore with your family?'},
  {from:9,to:13,title:'Land and seed',prompt:'What grows on the third day?',
   observation:'The waters gather and dry land appears. The account then draws attention to vegetation, seed and fruit.',
   compare:29,question:'How do the seeds and trees reappear when food is given?',
   art:'The coastline, trees, species and colours are imagined. The change between verses does not specify how long growth took.',
   action:'Look for a seed in a meal today. Trace the people and places involved in bringing that food to you.'},
  {from:14,to:19,title:'Lights in the sky',prompt:'What are the lights for?',
   observation:'The text connects the lights with marking time, giving light and separating day from night. It also mentions the stars.',
   compare:5,question:'Which words from the first day return here?',
   art:'The sky is an imagined composition. Orbital distances, the moon’s phase and the timing of the days are not calculated here.',
   action:'Choose one part of your daily rhythm to set aside for quiet reflection.'},
  {from:20,to:23,title:'Sea and sky',prompt:'Who receives a blessing here?',
   observation:'God blesses the creatures of the waters and the birds. The blessing concerns their increase in the sea and on the earth.',
   compare:28,question:'What is shared with the blessing in verse 28? What is different?',
   art:'The swimming and flying creatures are examples. Their species, numbers and movements are imagined.',
   action:'Notice a bird or a body of water nearby. What small act would help you care for that place?'},
  {from:24,to:26,title:'Life on land',prompt:'What changes when the account turns to humanity?',
   observation:'After the description of land animals, verse 26 introduces the image and likeness of God and a responsibility in relation to other living things.',
   compare:27,question:'How does the next verse develop the statement in verse 26?',
   art:'The grazing animals are artistic examples. The human figures enter at verse 27.',
   action:'Talk about what responsible authority might look like when another creature depends on you.'},
  {from:27,to:31,title:'In God’s image',prompt:'Who bears God’s image?',
   observation:'Verse 27 speaks of male and female in the image of God. The narrative continues with blessing, responsibility and provision, then considers everything together.',
   compare:12,question:'Compare the assessment in verse 12 with the conclusion in verse 31. What changes in scope and wording?',
   art:'The two distant figures, their clothing and their appearance are imagined. The text gives no portrait of God.',
   action:'Think of a person you often overlook. What would it mean to treat that person with dignity today?'}
] as const;
export function beat(n:number){
  const found=beats.find(b=>n>=b.from && n<=b.to);
  if(!found) throw new RangeError('Genesis 1 has 31 verses');
  return found;
}
export function creationAnswer(raw:string,n:number) {
  const clean=(s:string)=>s.toLowerCase().replace(/[^a-z0-9 ]/g,'').trim();
  const q=clean(raw);
  if(!q) return;
  if(/how long (was|were|is|are)|24 hours|age of the earth/.test(q)) return {
    message:'The chapter counts days and mentions evening and morning. Christians differ on how to interpret their duration. This illustration does not settle that question.',numbers:[5,8,31]};
  if(/seventh day|day seven|when did god rest/.test(q)) return {
    message:'The sixth day ends in Genesis 1:31. The account of the seventh day follows in Genesis 2:1–3.',numbers:[31]};
  const topic=beats.find(b=>clean(b.prompt)===q) ||
    (/light before|before the sun|light without|light.*first day/.test(q)?beats[1]:
    /image of god|gods image/.test(q)?beats[7]:
    /what does (this|it)|explain this|why is this important/.test(q)?beat(n):undefined);
  if(topic) return {message:topic.observation,numbers:Array.from({length:topic.to-topic.from+1},(_,i)=>topic.from+i)};
}
