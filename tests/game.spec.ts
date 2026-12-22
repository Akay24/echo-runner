import { test, expect } from '@playwright/test';
test('Echo Runner loads, jumps, zero errors', async ({ page }) => {
  const errs: string[] = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => (window as unknown as { __ECHO_RUNNER__?: { state: string } }).__ECHO_RUNNER__?.state === 'MENU', { timeout: 12_000 });
  const box = await page.locator('canvas').boundingBox();
  await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height * 0.58);
  await page.waitForFunction(() => (window as unknown as { __ECHO_RUNNER__?: { state: string } }).__ECHO_RUNNER__?.state === 'PLAYING');
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
  expect(errs).toEqual([]);
});
