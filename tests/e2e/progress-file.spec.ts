/* eslint-disable no-restricted-properties -- The test seeds and clears the browser's storage, as
   a user's real data would be; the app itself still goes through PlatformServices. */
import { expect, test } from '@playwright/test';

/** The progress goes to a file and comes back from it, in a real browser (US-1103). */
test('exports the progress and imports it back after the data is gone', async ({ page }) => {
  const progress = {
    schemaVersion: 1,
    completedLessons: ['m1-l1'],
    exerciseStats: { 'find-note': { attempts: 12, correct: 9 } },
    score: { total: 90 },
    settings: {},
  };
  await page.addInitScript((saved) => {
    if (!window.sessionStorage.getItem('seeded')) {
      window.localStorage.setItem('seminima:progress', saved);
      window.sessionStorage.setItem('seeded', 'yes');
    }
  }, JSON.stringify(progress));
  await page.goto('/');
  const points = page.getByRole('region', { name: 'Seu estudo' }).getByText('90', { exact: true });
  await expect(points).toBeVisible();

  const section = page.getByRole('region', { name: 'Seu progresso' });
  const download = page.waitForEvent('download');
  await section.getByRole('button', { name: 'Exportar progresso' }).click();
  const file = await (await download).path();
  expect((await download).suggestedFilename()).toMatch(/^seminima-progresso-.+\.json$/);

  await page.evaluate(() => window.localStorage.clear());
  await page.reload();
  await expect(points).toBeHidden();

  const chooser = page.waitForEvent('filechooser');
  await section.getByRole('button', { name: 'Importar progresso' }).click();
  await (await chooser).setFiles(file);
  await section.getByRole('button', { name: 'Trocar' }).click();
  await expect(section.getByRole('status')).toHaveText('Progresso importado.');
  await expect(points).toBeVisible();

  // Saved, not only on screen.
  await page.reload();
  await expect(points).toBeVisible();
});
