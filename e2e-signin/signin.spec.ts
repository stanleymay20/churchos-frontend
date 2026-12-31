import { APIRequestContext, expect, Page, test } from '@playwright/test';

/** Real Firebase web SDK, real FastAPI server, real PostgreSQL. Only Google's service is
 *  replaced, by Google's own local emulator. All people here are made up. */
const AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1', API = 'http://127.0.0.1:8000/api/v1';
const PASSWORD = 'synthetic-only', run = Date.now().toString(36);
const mail = (n: string) => `${n}-${run}@example.org`;
const owner = { Authorization: 'Bearer owner' };

const create = async (request: APIRequestContext, name: string, localId = `${name}-${run}`, email = mail(name)) => {
  const r = await request.post(`${AUTH}/projects/demo-churchos/accounts`, { headers: owner, data: { localId, email, password: PASSWORD, emailVerified: true, displayName: name } });
  if (!r.ok() && !(await r.text()).includes('DUPLICATE')) throw new Error(await r.text());
};
const token = async (request: APIRequestContext, email: string) =>
  (await (await request.post(`${AUTH}/accounts:signInWithPassword?key=demo`, { data: { email, password: PASSWORD, returnSecureToken: true } })).json()).idToken as string;
const as = (t: string) => ({ headers: { Authorization: `Bearer ${t}` } });
const signIn = async (page: Page, email: string, password = PASSWORD) => {
  await page.getByRole('link', { name: 'Sign in' }).first().click();
  await page.getByLabel('Email').fill(email); await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
};

test('sign in, permissions, private prayers and shared computers', async ({ page, request }) => {
  await create(request, 'admin', 'admin', 'admin@example.org');
  for (const n of ['amy', 'ben']) await create(request, n);
  const admin = await token(request, 'admin@example.org');
  const ids: Record<string, number> = {};
  for (const n of ['amy', 'ben']) ids[n] = (await (await request.get(`${API}/me`, as(await token(request, mail(n))))).json()).id;

  await page.goto('/');
  await signIn(page, mail('amy'), 'wrong-password');
  await expect(page.getByRole('alert')).toContainText('did not match');
  await page.goto('/'); await signIn(page, mail('amy'));
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Prayer' })).toHaveCount(0); // a new member sees no ministry tools
  await page.goto('/prayer-portal'); await expect(page.getByText('No access')).toBeVisible();

  for (const n of ['amy', 'ben']) expect((await request.put(`${API}/users/${ids[n]}/role`, { ...as(admin), data: { role: 'Deacon' } })).status()).toBe(200);
  expect((await request.put(`${API}/users/${ids.ben}/role`, { ...as(await token(request, mail('amy'))), data: { role: 'Elder' } })).status()).toBe(403);

  await page.reload();
  await page.getByLabel('Write a prayer or request').fill(`Private words ${run}`);
  await page.getByRole('button', { name: 'Save prayer' }).click();
  await expect(page.getByText(`Private words ${run}`)).toBeVisible();
  await page.reload(); await expect(page.getByText(`Private words ${run}`)).toBeVisible(); // really in the database

  // Same browser, no reload, next person. Hold the server's answer back so anything cached would show.
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByText('Sign in to continue')).toBeVisible();
  await signIn(page, mail('ben'));
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
  let release = () => undefined as void; const held = new Promise<void>(r => { release = r; });
  await page.route('**/api/v1/prayer-logs', async r => { await held; await r.continue(); });
  await page.getByRole('link', { name: 'Prayer' }).first().click();
  await expect(page.getByRole('heading', { name: 'Prayers', exact: true })).toBeVisible();
  await expect(page.getByText(`Private words ${run}`)).toHaveCount(0);
  release(); await page.waitForTimeout(1000);
  await expect(page.getByText(`Private words ${run}`)).toHaveCount(0);

  // A disabled account loses access at once, even with a token that has not expired
  const ben = await token(request, mail('ben')); expect((await request.get(`${API}/me`, as(ben))).status()).toBe(200);
  await request.post(`${AUTH}/projects/demo-churchos/accounts:update`, { headers: owner, data: { localId: `ben-${run}`, disableUser: true } });
  expect((await request.get(`${API}/me`, as(ben))).status()).toBe(401);
});
