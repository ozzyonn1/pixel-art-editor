import { expect, test } from '@playwright/test';

const canvas = (page: import('@playwright/test').Page) => page.getByRole('application');

test('draws with the keyboard and undoes with Ctrl+Z', async ({ page }) => {
  await page.goto('/');
  await canvas(page).focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');

  const undo = page.getByRole('button', { name: 'Undo' });
  await expect(undo).toBeEnabled();
  await page.keyboard.press('Control+z');
  await expect(undo).toBeDisabled();
  await page.keyboard.press('Control+Shift+z');
  await expect(undo).toBeEnabled();
});

test('a share link reproduces the same artwork', async ({ page, context }) => {
  await page.goto('/');
  await canvas(page).focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');

  // The hash is updated on the next animation frame.
  await expect.poll(() => new URL(page.url()).hash).toMatch(/^#v2\./);
  const shared = new URL(page.url()).hash;

  const reopened = await context.newPage();
  await reopened.goto(`/${shared}`);
  await expect(reopened.getByRole('combobox', { name: 'Grid size' })).toHaveValue('32');
  await expect.poll(() => new URL(reopened.url()).hash).toBe(shared);
});

test('the help panel lists the keyboard shortcuts', async ({ page }) => {
  await page.goto('/');
  const help = page.locator('#help-heading');
  await expect(help.getByText('Ctrl+Shift+Z / Ctrl+Y')).toBeVisible();
});
