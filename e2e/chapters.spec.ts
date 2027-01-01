import {books,url} from '../src/bible/catalog';
import {test, expect} from '@playwright/test';
test.use({actionTimeout:20000,viewport:{width:390,height:844},hasTouch:true,isMobile:true});
test('book picker, transitions, late psalm heading, verse practice and edition notes', async ({page})=>{
  const requests:string[]=[];
  page.on('request',r=>requests.push(r.url()));
  await page.goto('/bible');
  await page.getByRole('combobox',{name:'Book',exact:true}).selectOption('Psalms');
  await page.getByRole('combobox',{name:'Chapter',exact:true}).selectOption('119');
  await page.getByRole('combobox',{name:'Verse',exact:true}).selectOption('105');
  await page.getByRole('button',{name:'Open',exact:true}).click();
  await expect(page.locator('#verse-105')).toContainText('NUN');
  await expect(page.locator('[id^="verse-"]')).toHaveCount(176);
  await page.getByRole('button',{name:'Memorise'}).click();
  await page.getByRole('button',{name:'Hide the words'}).click();
  await expect(page.locator('#verse-105')).toContainText('Recite');
  await page.getByRole('button',{name:'Check the words'}).click();
  await expect(page.locator('#verse-105')).toContainText('lamp');
  expect(requests.some(r=>r.endsWith('reading-web-1.json'))).toBe(false);
  await page.goto('/bible/genesis/50');
  await page.getByRole('link',{name:'Exodus 1',exact:true}).click();
  await expect(page.locator('h1')).toHaveText('Exodus 1');
  await page.goto('/bible/acts/8/37');
  await expect(page.locator('#verse-37')).toContainText('Manuscript variant');
  await page.goto('/bible/romans/16/27');
  await page.locator('#verse-27').getByRole('link',{name:'Romans 14:26'}).click();
  await expect(page.locator('h1')).toHaveText('Romans 14:26');
  await page.goto('/bible/revelation/22/21');
  await expect(page.locator('#verse-21')).toContainText('Amen');
  await expect(page.locator('[id^="verse-"]')).toHaveCount(21);
  await expect(page.getByRole('navigation',{name:'Chapter navigation'}).getByRole('link')).toHaveCount(1);
  expect(await page.evaluate(()=>document.body.scrollWidth<=innerWidth)).toBe(true);
});
test('reader starts on a selected verse, advances with speech and cancels on leaving',async({page})=>{
  await page.addInitScript(()=>{
    const w=window as any;
    w.stops=0; w.SpeechSynthesisUtterance=class {constructor(public text:string){}};
    Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>[{lang:'en-GB',localService:true}],
      speak:(u:any)=>{w.utterance=u;u.onstart();},cancel:()=>w.stops++}});
  });
  await page.goto('/bible/john/3/16');
  await page.getByRole('button',{name:'Listen from 16'}).click();
  expect(await page.evaluate(()=>(window as any).utterance.text)).toContain('God so loved');
  await page.evaluate(()=>(window as any).utterance.onend());
  await expect(page.getByRole('button',{name:'Stop · 17'})).toBeVisible();
  await page.getByRole('link',{name:'All verses'}).click();
  await expect.poll(()=>page.evaluate(()=>(window as any).stops)).toBe(1);
});
test('four study levels, family choice, an answer correction and a return from camp to the paused shot',async({page})=>{
  // Keep the 3D clock fixed while asserting a route and elapsed-time round trip.
  // The separate visit tests cover advancing the simulation.
  await page.addInitScript(()=>{
    let engine:any;
    Object.defineProperty(window,'__manna',{configurable:true,get:()=>engine,set:v=>{engine=v;engine?.manual(true);}});
  });
  await page.goto('/bible/exodus/16');
  await page.getByRole('link',{name:'Study and apply'}).click();
  const button=(name:string)=>page.getByRole('button',{name,exact:true});
  await button('Share a meal').click();
  await expect(page.getByText(/both households/)).toBeVisible();
  await button('A jar of grain').click();
  await expect(page.getByText(/Look again/)).toBeVisible();
  await button('Quail').click();
  await expect(page.getByText(/Verse 13 puts/)).toBeVisible();
  await button('Understand').click();
  await expect(page.getByText('Two nights, one jar')).toBeVisible();
  await button('Deepen').click();
  await expect(page.getByText(/Read John 6:31-35/)).toBeVisible();
  await button('Research').click();
  await expect(page.getByText(/Read Hebrews 9:1-5/)).toBeVisible();
  await button('Discover').click();
  await page.getByRole('link',{name:'Watch this part'}).click();
  await button('Play from 0:15').click({timeout:150000});
  await expect(page.getByRole('slider')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('slider').fill('84.3');
  await page.getByRole('link',{name:'Visit camp'}).click();
  await button('Enter without sound').click({timeout:150000});
  const back=page.getByRole('link',{name:'Return to film'});
  await expect(back).toHaveAttribute('href','/episodes/manna/watch?t=84.3');
  await back.tap({timeout:90000});
  await expect(button('Play from 1:24')).toBeEnabled({timeout:150000});
});
test('a chapter presentation honours verse selection, clicker controls, pausing and escape',async({page})=>{
  await page.goto('/bible/psalms/119/105');
  await page.getByRole('button',{name:'Present',exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'Chapter presentation'});
  await expect(dialog.getByText('Psalms 119:105')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(dialog.getByText('Psalms 119:106')).toBeVisible();
  await dialog.getByRole('button',{name:'Auto',exact:true}).click();
  await dialog.getByRole('button',{name:'Pause'}).click();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('#verse-105')).toBeInViewport();
});
test('the 66 published book files agree with the entire Bible index, with all exceptions declared', async ({request})=>{
  const index=await (await request.get('/reading-web-1.json')).json();
  const ledger=await (await request.get('/chapters/coverage.json')).json();
  let addresses=0, chapters=0, headings=0;
  const blanks:string[]=[];
  for(const book of books) {
    const data=await (await request.get('/chapters/'+book.id+'.json')).json();
    expect(data.title).toBe(book.title);
    for(let i=0;i<book.counts.length;i++){
      const entry=ledger.register[chapters++];
      const {heading,verses}=data.chapters[i];
      expect(entry.route).toBe(url(book,i+1));
      expect(verses.length).toBe(book.counts[i]);
      headings+=Object.keys(heading).length;
      for(let j=0;j<verses.length;j++) {
        const key=(i+1)+':'+(j+1);
        if(verses[j]!==index[book.title][key]) throw Error('Disagreement at '+book.title+' '+key);
        if(!verses[j]) blanks.push(book.title+' '+key);
        addresses++;
      }
    }
  }
  expect(blanks).toEqual(['Luke 17:36','Acts 8:37','Acts 15:34','Acts 24:7','Romans 16:25']);
  expect([chapters,addresses,headings]).toEqual([1189,31103,138]);
});
