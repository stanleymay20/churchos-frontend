import { expect,test } from '@playwright/test';
import { books,url } from '../src/bible/catalog';
import cues from '../src/creation/cues.json';
import { beats } from '../src/creation/chapter';

test.use({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
test('the production register follows canonical order from Genesis 1 through Revelation 22',async({request})=>{
  const {register}=await (await request.get('/chapters/coverage.json')).json();
  const routes=books.flatMap(b=>b.counts.map((_,i)=>url(b,i+1)));
  expect(register.map((entry:any)=>entry.route)).toEqual(routes);
  expect(register.map((entry:any)=>entry.sequence)).toEqual(routes.map((_,i)=>i+1));
  expect(register[0]).toMatchObject({adaptation:'creation-draft',last:31,film:false});
  expect(register[1].adaptation).toBe('next');
  expect(register[1188]).toMatchObject({route:'/bible/revelation/22',last:21});
});
test('home opens Creation, walks the sequence and continues to Genesis 2',async({page})=>{
  const errors:string[]=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.goto('/');
  await page.getByRole('link',{name:/Watch Creation/}).click();
  const dialog=page.getByRole('dialog');
  await expect(dialog.locator('canvas')).toBeVisible();
  for(const beat of beats){
    await dialog.getByRole('combobox').selectOption(String(beat.from));
    await expect(dialog.getByRole('heading')).toHaveText('Genesis 1:'+beat.from);
  }
  await dialog.getByRole('slider').fill('31');
  await expect(dialog).toContainText('very good');
  await dialog.getByRole('link',{name:/seventh day/}).click();
  await expect(page.locator('h1')).toHaveText('Genesis 2:1');
  expect(errors).toEqual([]);
});
test('narration advances from the recording, pauses and seeks away from the beginning', async({page})=>{
  await page.addInitScript(()=>{
    const w=window as any, Native=w.Audio;
    w.Audio=class extends Native {constructor(src:string){super(src);w.track=this;}};
  });
  await page.goto('/bible/genesis/1/1?mode=watch');
  const dialog=page.getByRole('dialog');
  const play=dialog.getByText('Play',{exact:true}),pause=dialog.getByText('Pause',{exact:true});
  await expect(dialog.locator('canvas')).toBeVisible();
  await play.click();
  await expect(dialog.getByRole('heading')).toHaveText('Genesis 1:2');
  await pause.click();
  const position=()=>page.evaluate(()=>{const a=(window as any).track;return [a.paused,a.currentTime];});
  const stopped=await position();
  expect(stopped[0]).toBe(true);
  await page.waitForTimeout(300);
  expect(await position()).toEqual(stopped);
  await dialog.getByRole('slider').fill('27');
  await play.click();
  await expect.poll(async()=>Number((await position())[1])).toBeGreaterThan(cues.starts[26]);
  await pause.click();
  await dialog.getByText('Silent',{exact:true}).click();
  await expect(pause).toBeVisible();
  expect((await position())[0]).toBe(true);
  await pause.click();
  await dialog.getByRole('button',{name:'Exit reading'}).click();
  await expect(page).toHaveURL(/genesis\/1\/27$/);
});
test('the passage guide answers from Genesis and the family response remains a discussion',async({page})=>{
  await page.goto('/bible/genesis/1/3?mode=ask');
  const dialog=page.getByRole('dialog');
  await dialog.getByText('Does light come before the sun in the story?').click();
  await expect(dialog).toContainText('Genesis study guide');
  await expect(dialog.getByRole('link')).toHaveCount(3);
  await dialog.getByText('End talk').click();
  await page.getByRole('button',{name:'Apply',exact:true}).click();
  await dialog.getByText('Ask what they enjoy').click();
  await expect(dialog).toContainText('They love growing herbs');
  await dialog.getByText('Close',{exact:true}).click();
  await expect(page.locator('#verse-3')).toBeInViewport();
});
