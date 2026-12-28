import { expect, test } from '@playwright/test';

test.use({ baseURL: 'http://localhost:3000', channel: 'chrome' });

test('a new note shows up and is still there after a reload', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));

  const title = `Note ${Date.now()}`;
  const editor = page.getByRole('dialog', { name: 'New note' });
  const note = page.getByRole('listitem').filter({ hasText: title });

  await page.goto('/');
  // The server of next-ssr sends the button before it reacts to a click.
  await expect(async () => {
    await page.getByRole('button', { name: 'New note' }).click({ timeout: 1000 });
    await expect(editor).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 10_000 });

  await editor.getByLabel('Title').fill(title);
  await editor.getByRole('button', { name: 'Save' }).click();
  await expect(editor).toBeHidden();
  await expect(note).toBeVisible();

  await page.reload();
  await expect(note).toBeVisible();

  expect(errors).toEqual([]);
});
