import { expect, test } from '@playwright/test';

test('the editor fits a 360px-wide screen without horizontal scrolling', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone-360', 'runs only in the 360px project');
  await page.goto('/');
  await expect(page.getByRole('application')).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
