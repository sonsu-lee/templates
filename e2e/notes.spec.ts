import { expect, test } from '@playwright/test';

test.use({ baseURL: 'http://localhost:3000' });

test('a new note shows up and is still there after a reload', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));

  // The app refuses a title that it already has.
  const title = `Note ${crypto.randomUUID()}`;
  const editor = page.getByRole('dialog', { name: 'New note' });
  const note = page.getByRole('listitem').filter({ hasText: title });

  await page.goto('/');
  await page.getByRole('button', { name: 'New note' }).click();
  await expect(editor).toBeVisible();

  await editor.getByLabel('Title').fill(title);
  await editor.getByRole('button', { name: 'Save' }).click();
  await expect(editor).toBeHidden();
  await expect(note).toBeVisible();

  await page.reload();
  await expect(note).toBeVisible();

  expect(errors).toEqual([]);
});
