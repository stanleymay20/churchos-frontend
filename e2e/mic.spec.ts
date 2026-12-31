import { test, expect } from '@playwright/test';

test.use({ viewport: {width:390,height:844}, hasTouch:true, isMobile:true });
test('voice permission, interruption, correction, answer, follow-up, privacy and fallback', async ({page}) => {
  const requests: string[] = [];
  page.on('request', r => requests.push(r.url() + (r.postData() || '')));
  await page.addInitScript(() => {
    let game: any;
    Object.defineProperty(window,'__manna',{configurable:true,get:()=>game,set:v=>{game=v;game?.manual(true);}});
    const w = window as any;
    w.started=0; w.aborted=0; w.stopped=0; w.spoken=[]; w.hushed=0;
    w.SpeechRecognition = undefined;
    w.webkitSpeechRecognition = class {
      start(){w.mic=this; w.started++; (this as any).onstart();}
      abort(){w.aborted++;}
      stop(){w.stopped++;}
    };
    Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
      getVoices:()=>[{lang:'en-GB',localService:true}],
      speak:(u:any)=>{w.spoken.push(u.text);u.onstart?.();}, cancel:()=>w.hushed++
    }});
    w.SpeechSynthesisUtterance=class {constructor(public text:string){}};
    w.deliver=(text:string,finished=true)=>w.mic.onresult({results:[{0:{transcript:text},isFinal:finished}]});
  });
  const result = await page.goto('/episodes/manna');
  expect(result?.headers()['permissions-policy']).toContain('microphone=(self)');
  const button = (name:string)=>page.getByRole('button',{name,exact:true});
  const field = page.getByRole('textbox',{name:'Your question'});
  await button('Enter without sound').tap({timeout:180000});
  await button('Ask a character').tap();
  const start = async () => { await button('Use microphone').tap(); await button('Start listening').tap(); };
  await button('Use microphone').tap();
  await expect(page.getByText(/browser may send audio/)).toBeVisible();
  expect(await page.evaluate(()=>(window as any).started)).toBe(0);
  await button('Start listening').tap();
  await page.evaluate(()=>(window as any).deliver('Why is forgiveness',false));
  await expect(page.getByText('Why is forgiveness',{exact:true})).toBeVisible();
  await button('Stop listening').tap();
  expect(await page.evaluate(()=>(window as any).stopped)).toBe(1);
  await page.evaluate(()=>(window as any).deliver('Why is forgiveness art 985601?'));
  await expect(field).toHaveValue('Why is forgiveness art 985601?');
  await expect(page.getByText(/Ephesians grounds/)).toHaveCount(0);
  await field.fill('Why is forgiveness hard for me?');
  await page.getByLabel('Speak the reply aloud').check();
  await button('Ask').tap();
  await expect(page.getByText(/Ephesians grounds/)).toBeVisible();
  const spoken = await page.evaluate(()=>(window as any).spoken);
  expect(spoken[0]).toContain('Ephesians 4:31-32');
  await button('Stop voice').tap();
  expect(await page.evaluate(()=>(window as any).hushed)).toBe(1);
  await button('Why?').tap();
  await expect(page.getByText(/Paul asks people/)).toBeVisible();
  await page.getByLabel('Character',{exact:true}).selectOption('joseph');
  await start();
  await page.evaluate(()=>(window as any).deliver('How did you forgive your brothers?'));
  await button('Ask').tap();
  await expect(page.getByText(/My brothers sold me/)).toBeVisible();
  expect(await page.evaluate(()=>(window as any).spoken[1])).toMatch(/^My brothers sold me/);
  await expect(page.locator('canvas[data-portrait=ready]')).toBeVisible();
  await button('Stop voice').tap();
  await button('Why?').tap();
  await expect(page.getByText(/They meant to hurt me/)).toBeVisible();
  await button('Ask King Saul').tap();
  await expect(page.getByText(/crowd sing louder/)).toBeVisible();
  await button('Meet Saul later').tap();
  await expect(page.getByText(/heard David’s voice/)).toBeVisible();
  await button('Ask Peter').tap();
  await expect(page.getByText(/I used to ask/)).toBeVisible();
  await button('Meet Peter earlier').tap();
  await expect(page.getByText(/where the counting stops/)).toBeVisible();
  await field.fill('preserve this');
  await start(); await button('Cancel').tap();
  await page.evaluate(()=>(window as any).deliver('a late reply'));
  await expect(field).toHaveValue('preserve this');
  await start(); await page.evaluate(()=>(window as any).mic.onerror({error:'not-allowed'}));
  await expect(page.getByText(/permission was denied/)).toBeVisible();
  await expect(field).toHaveValue('preserve this');
  await start();await page.evaluate(()=>(window as any).deliver('Read John chapter three verse sixteen.'));
  await button('Ask').tap();
  await expect(page.getByText(/God so loved the world/)).toBeVisible();
  await start();
  const before = await page.evaluate(()=>(window as any).aborted);
  await button('End talk').tap();
  await expect.poll(()=>page.evaluate(()=>(window as any).aborted)).toBeGreaterThan(before);
  await page.evaluate(()=>{(window as any).deliver('stale');(window as any).webkitSpeechRecognition=undefined;});
  await button('Ask a character').tap();
  await button('Use microphone').tap();
  await expect(page.getByText(/mic on your keyboard/)).toBeVisible();
  await expect(field).toHaveValue('');
  expect(requests.some(r=>r.includes('985601') || r.includes('forgiveness') || r.includes('preserve'))).toBe(false);
});
