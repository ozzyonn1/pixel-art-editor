import { test } from '@playwright/test';

/**
 * Measures how the 64x64 canvas keeps up with a long drag.
 * Opt-in only: run with `PERF=1 npm run e2e -- e2e/perf.spec.ts --project=desktop`.
 * Numbers depend on the machine, so this test records them instead of asserting.
 */
test.skip(!process.env.PERF, 'performance measurement is opt-in (set PERF=1)');

test('64x64 drag: frame intervals during a long stroke', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('combobox', { name: 'Grid size' }).selectOption('64');
  const box = await page.getByRole('application').boundingBox();
  if (!box) throw new Error('canvas not visible');

  // Count frames between the start and end of the stroke.
  await page.evaluate(() => {
    const w = window as unknown as { __frames: number[]; __run: boolean };
    w.__frames = [];
    w.__run = true;
    const tick = (t: number) => {
      if (!w.__run) return;
      w.__frames.push(t);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  const steps = 600;
  const startedAt = Date.now();
  await page.mouse.move(box.x + 2, box.y + 2);
  await page.mouse.down();
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const x = box.x + 2 + (box.width - 4) * (0.5 + 0.5 * Math.sin(t * Math.PI * 12));
    const y = box.y + 2 + (box.height - 4) * t;
    await page.mouse.move(x, y);
  }
  await page.mouse.up();
  const elapsedMs = Date.now() - startedAt;

  const intervals = await page.evaluate(() => {
    const w = window as unknown as { __frames: number[]; __run: boolean };
    w.__run = false;
    return w.__frames.slice(1).map((t, i) => t - w.__frames[i]);
  });
  const sorted = [...intervals].sort((a, b) => a - b);
  const p95 = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
  const dropped = intervals.filter((ms) => ms > 33).length;
  console.log(
    JSON.stringify({
      browser: test.info().project.name,
      pointerMoves: steps,
      strokeMs: elapsedMs,
      frames: intervals.length,
      medianFrameMs: Number((sorted[Math.floor(sorted.length / 2)] ?? 0).toFixed(1)),
      p95FrameMs: Number(p95.toFixed(1)),
      framesOver33ms: dropped,
    }),
  );
});
