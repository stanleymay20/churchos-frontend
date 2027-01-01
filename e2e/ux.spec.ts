import { expect, test } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { books, total } from '../src/bible/catalog';
import { contextAnswer, passages, questions, quiz, spoken } from '../src/bible/encounter';

test.use({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
test('all published chapter files support each activity and every address has playable text',async({request})=>{
  const ledger=await (await request.get('/chapters/coverage.json')).json();
  let i=0,addresses=0,primary=0,notes=0;
  for(const book of books){
    expect(questions[book.id]).toBeTruthy();
    const data=await (await request.get('/chapters/'+book.id+'.json')).json();
    for(let c=1;c<=book.counts.length;c++){
      const entries=passages(book,c,data.chapters), row=ledger.register[i++];
      expect(row.sharedModes).toEqual(['read','listen','memory','present','watch','explore','ask','study','apply']);
      expect(row.lastAddress).toBe(total(book,c));
      expect(entries).toHaveLength(row.lastAddress);
      for(const p of entries) {
        const {word,clue,choices}=quiz(p,entries);
        const result=contextAnswer({book,c,n:p.n,entries},'Read this verse');
        if(!p.text.trim() || !word || !choices.includes(word) || !clue.includes('_____') ||
          result?.[0]?.reference!==p.ref || result[0].text!==spoken(p)) throw Error('Activity mismatch at '+p.ref);
        addresses++;if(p.note) notes++;else primary++;
      }
    }
  }
  expect([i,addresses,primary,notes]).toEqual([1189,31105,31098,7]);
  expect(ledger.register.filter((x:any)=>x.film).map((x:any)=>x.route)).toEqual(['/bible/exodus/16']);
});
test('from a letter through study, application and questions with the same verse',async({page})=>{
  await page.goto('/bible/romans/12/2');
  const dialog=page.getByRole('dialog');
  await page.getByRole('button',{name:'Study',exact:true}).click();
  await expect(dialog).toContainText('Romans 12:2');
  await dialog.getByText('Reveal the word').click();
  await expect(dialog).toContainText('renewing');
  for(const name of ['Understand','Deepen','Research']) await dialog.getByText(name,{exact:true}).click();
  await dialog.getByRole('button',{name:/apply/i}).click();
  await dialog.getByText('Discuss',{exact:true}).click();
  await expect(dialog).toContainText('Invite someone');
  await dialog.getByRole('button',{name:/ask/i}).click();
  await dialog.getByText('Show context',{exact:true}).click();
  await expect(dialog.getByRole('link')).toHaveCount(3);
  await expect(dialog).toContainText('Romans 12:3');
  await dialog.getByRole('textbox').fill('Find renewing');
  await dialog.getByRole('textbox').press('Enter');
  await expect(dialog.getByRole('link')).toHaveText('Romans 12:2');
  await dialog.getByText('End talk').click();
  await expect(page.locator('#verse-2')).toBeInViewport();
});
test('chapter to terrace, pause, orbit, study, return to the same verse',async({page})=>{
  await page.goto('/bible/genesis/1');
  const dialog=page.getByRole('dialog');
  await page.getByRole('button',{name:'Watch',exact:true}).click();
  await expect(dialog.locator('canvas')).toBeVisible();
  await dialog.getByText('Play',{exact:true}).click();
  await dialog.getByText('Pause',{exact:true}).click();
  await dialog.getByRole('button',{name:'Next verse'}).click();
  await dialog.getByRole('button',{name:/explore/i}).click();
  await expect(dialog).toContainText('Genesis 1:2');
  await dialog.getByRole('button',{name:'Move closer'}).click();
  await dialog.getByRole('button',{name:/study/i}).click();
  await expect(dialog).toContainText('Genesis 1:2');
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/genesis\/1\/2$/);
  await expect(page.locator('canvas')).toHaveCount(0);
});
test('numbering and manuscript notes stay labelled across activities',async({page})=>{
  const dialog=page.getByRole('dialog');
  await page.goto('/bible/acts/8/37?mode=study');
  await expect(dialog).toContainText('Manuscript variant');
  await page.goto('/bible/romans/16/27');
  await page.getByRole('button',{name:'Present',exact:true}).click();
  await expect(dialog).toContainText('Alternate numbering · Romans 14:26');
  await expect(dialog.getByRole('button',{name:'Next verse'})).toBeDisabled();
  await page.goto('/bible/revelation/22/21?mode=watch');
  await expect(dialog).toContainText('Amen');
  await expect(dialog.getByRole('button',{name:'Next verse'})).toBeDisabled();
  await dialog.getByRole('button',{name:'Exit reading'}).click();
  await expect(page.locator('#verse-21')).toBeInViewport();
});
test('emulated VR and AR launch and exit from a Psalm',async({page})=>{
  const emulator=path.join(path.dirname(require.resolve('iwer/package.json')), 'build/iwer.min.js');
  await page.addInitScript({content:fs.readFileSync(emulator,'utf8')+`;window.__xr=new IWER.XRDevice(IWER.metaQuest3);window.__xr.installRuntime({forceInstall:true});`});
  await page.goto('/bible/psalms/119/105?mode=explore');
  const dialog=page.getByRole('dialog');
  for(const name of ['Enter VR','AR / MR']){
    await dialog.getByRole('button',{name}).click();
    await expect.poll(()=>page.evaluate(()=>!!(window as any).__xr.activeSession)).toBe(true);
    await page.waitForTimeout(500);
    await page.evaluate(()=>(window as any).__xr.activeSession.end());
    await expect(dialog.getByRole('button',{name})).toBeEnabled();
    await expect(dialog).toContainText('Psalms 119:105');
  }
});
test('a long caption is keyboard accessible and advances through the verse before leaving',async({page})=>{
  await page.goto('/bible/esther/8/9?mode=watch');
  const dialog=page.getByRole('dialog'), body=dialog.getByRole('region',{name:'Passage text'});
  await expect(dialog.getByText(/Scroll for full verse/)).toBeVisible();
  await body.focus();await expect(body).toBeFocused();
  await dialog.getByText('Play',{exact:true}).click();
  await expect.poll(()=>body.evaluate(node=>node.scrollTop),{timeout:30000}).toBeGreaterThan(0);
  await dialog.getByText('Pause',{exact:true}).click();
  await expect(dialog).toContainText('Esther 8:9');
});
